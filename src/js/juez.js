// Decide si lo que se oyó es lo que tocaba. No sabe de pantallas ni de audio, así se puede probar solo (pruebas/).
// Lo esperado se acepta con poca seguridad; para marcar un error pide mucha y descarta lo que tiene otra explicación.
export const U = { bien: .16, espera: .14, cerca: .35, nuevo: .3, mal: .75, junta: .75, acorde: .6, eco: .4, dB: 80, bulla: .08 };
const ARMON = [12, 19, 24, 28, 31, 34, 36];
/** cuántas notas de un golpe hacen falta: una sola, ésa; dos, las dos; tres o más, el 60 % */
export const hacenFalta = (n, ac) => ac ? Math.max(2, Math.ceil(n * .5)) : n <= 2 ? n : Math.ceil(n * U.acorde);
export class Juez {
  constructor() { this.rec = []; this.app = []; this.k = 0; this.desv = null; this.raro = []; }
  /** desv: cents que está corrida cada cuerda (0 = 6.ª), según el afinador. Una cuerda que no se pudo afinar igual sirve para aprender: se espera lo que de verdad va a sonar.
      Devuelve Map(nota que se oye -> nota escrita) */
  suenan(ns) {
    const m = new Map(ns.map(n => [n.p, n.p])); if (this.desv) for (const n of ns) { const d = (this.desv[n.s] || 0) / 100; if (Math.abs(d) < .3) continue; const l = [Math.round(n.p + d - .3), Math.round(n.p + d + .3)]; if (!l.includes(n.p) && m.get(n.p) === n.p && !ns.some(z => z !== n && z.p === n.p)) m.delete(n.p); for (const q of l) if (!m.has(q)) m.set(q, n.p); }
    return m;
  }
  /** la app hizo sonar p en el segundo t (reloj del audio, ya sumada la vuelta) */
  sonoApp(p, t) { this.app.push([p, t]); if (this.app.length > 200) this.app.splice(0, 100); }
  /** ¿hay otra explicación para una nota que no se esperaba? */
  excusa(p, t, esp) {
    for (const q of esp) { if (q === p) return 'esp'; if (ARMON.includes(p - q) || q - p === 12 || q - p === 19 || q - p === 24) return 'arm'; }
    for (const [q, u] of this.rec) if (t - u < 3 && (q === p && t - u < .12 || t - u < 1.2 && ARMON.includes(p - q) || t - u < .15 && Math.abs(p - q) === 12 || t - u < .1 && Math.abs(p - q) < 3)) return 'suena';      // el golpe de una nota a veces enciende también la de al lado
    for (const [q, u] of this.app) if (Math.abs(t - u) < .16 && (q === p || ARMON.includes(p - q))) return 'app'; return null;
  }
  /** ¿la app acaba de sonar justo esa nota (o, con null, cualquiera)? Entonces oírla no prueba que la tocó la persona */
  eco(p, t) { for (let i = this.app.length - 1; i >= 0; i--) { const d = t - this.app[i][1]; if (d > -.07 && d < .13 && (p === null || this.app[i][0] === p)) return true; } return false; }
  /** la app acaba de sonar esa nota por las bocinas y se oyó: ¿la tocó también la persona? r = dB que sobresale del eco calculado */
  esEco(e) { return this.eco(e.p, e.t) && (e.r === undefined || e.r !== null && e.x + e.r / U.dB < U.eco); }
  anota(p, t) { this.rec.push([p, t]); if (this.rec.length > 60) this.rec.shift(); }
  /** gente hablando o tele: salen sonidos sueltos que no vienen al caso. Entre más hubo en el último rato, más clara se pide la nota */
  bulla(t) { while (this.raro.length && t - this.raro[0] > 2) this.raro.shift(); return Math.min(.3, U.bulla * Math.max(0, this.raro.length - 1)); }
  // ---------- Espérame: un paso a la vez
  espera(paso) { this.paso = paso; this.oidas = new Map(); this.al = this.suenan(paso.n); }
  /** devuelve {listo} | {oida: p} | {mal: p} | null */
  oye(e, sig) {
    const P = this.paso; if (!P) return null; const esp = P.n.map(n => n.p), oir = [...this.al.keys()], { p, x, t } = e; let q = null;
    if (this.al.has(p)) { if (this.esEco(e)) return null; if (x >= (this.eco(null, t) ? U.cerca : U.espera + (esp.length > 1 ? 0 : this.bulla(t)))) q = this.al.get(p); }
    else if (x >= .2 && !(t - this.raro.at(-1) < .12) && !this.excusa(p, t, oir)) this.raro.push(t);
    if (q !== null && this.oidas.has(q)) { this.anota(p, t); if (P.n.length > 1 && t - this.oidas.get(q) > U.junta) this.oidas.set(q, t); return null; }
    if (q !== null) {
      this.anota(p, t); this.oidas.set(q, t); for (const [z, u] of this.oidas) if (t - u > (P.ac ? .6 : U.junta * 1.6)) this.oidas.delete(z);
      if (this.oidas.size >= hacenFalta(esp.length, P.ac)) { if (x >= .5) this.raro = []; return { listo: 1, oidas: new Set(this.oidas.keys()) }; } return { oida: q };
    }
    if (P.ac) return x >= U.mal ? (this.anota(p, t), null) : null;
    if (x >= U.mal && !this.excusa(p, t, oir)) { const r = this.rec.at(-1); this.anota(p, t); if (r && r[0] === p && t - r[1] < .25) return null; return { mal: p }; } return null;
  }
  // ---------- A tempo: cada nota en su momento
  /** pasos con T = segundo en que deben sonar (reloj del audio). En lo lento, donde no hay otra nota cerca, se perdona más el ritmo */
  tempo(pasos, vent = .16) { this.tp = pasos.map((p, i) => ({ p, T: p.T, q: new Map(p.n.map(n => [n.p, null])), al: this.suenan(p.n), i, st: null })); for (const [i, s] of this.tp.entries()) { const d = Math.min(i ? s.T - this.tp[i - 1].T : 9, i + 1 < this.tp.length ? this.tp[i + 1].T - s.T : 9); s.v = Math.max(vent, Math.min(.28, d * .4)); } this.v = Math.max(vent, ...this.tp.map(s => s.v)); this.extra = 0; this.difs = []; this.ini = 0; }
  oyeT(e) {
    const { p, x, t } = e; let m = null, d = 9; for (let i = Math.max(0, this.ini - 16); i < this.tp.length; i++) { const s = this.tp[i]; if (s.T - t > this.v + .02) break; if (s.st === 'ok' || !s.al.has(p) || s.q.get(s.al.get(p)) !== null) continue; const k = Math.abs(t - s.T); if (k <= s.v && k < d) { m = s; d = k; } }
    if (m && this.esEco(e)) return null;
    if (m && x >= U.bien) { m.q.set(m.al.get(p), t); this.difs.push(t - m.T); if (this.difs.length > 24) this.difs.shift(); this.anota(p, t); const o = [...m.q.values()].filter(v => v !== null).length; if (!m.ok && o >= hacenFalta(m.q.size, m.p.ac)) { m.ok = true; if (m.st) m.st = 'ok'; return { paso: m.p, ok: 1 }; } return { paso: m.p }; }
    if (x >= U.mal + .1) { const esp = []; for (const s of this.tp) if (Math.abs(s.T - t) < .5) esp.push(...s.al.keys()); if (!this.excusa(p, t, esp)) { this.extra++; this.anota(p, t); return { mal: p }; } this.anota(p, t); } return null;
  }
  /** cierra los pasos que ya pasaron; devuelve los que quedaron mal. Si el teléfono va atrasado y la nota llega después, oyeT la vuelve a abrir: cuenta cuándo se tocó, no cuándo llegó */
  cierra(t) { const o = []; while (this.ini < this.tp.length && this.tp[this.ini].T + this.tp[this.ini].v + .12 < t) { const s = this.tp[this.ini++]; s.st = s.ok ? 'ok' : 'mal'; if (!s.ok) o.push(s.p); } return o; }
  get nota() { const h = this.tp.filter(s => s.st || s.ok), b = h.filter(s => s.ok).length; return { bien: b, total: h.length, extra: this.extra }; }
  /** corrimiento parejo de quien toca (o de la latencia del aparato) */
  get corre() { if (this.difs.length < 6) return 0; const s = [...this.difs].sort((a, b) => a - b); return s[s.length >> 1]; }
}
