// El maestro: lleva el tiempo, hace sonar lo que toca, escucha y decide qué sigue.
import { Juez } from './juez.js'; import { frases } from './cancion.js'; import { atraso } from './atraso.js';
/** cuánto puede correrse lo que se oye: de -0.15 a 0.45 s */
const ADJ = [-.15, .45], CORTE = Symbol('corte'), espera = ms => new Promise(r => setTimeout(r, ms));
export class Maestro {
  constructor(son, mic, ui) { Object.assign(this, { son, mic, ui }); this.pos = 0; this.on = false; this.vel = 1; this.modo = 'learn'; this.gen = 0; this.est = new Map(); this.rep = null; this.i = null; this.fase = null; this.not = []; this.guia = true; this.gvol = .6; this.met = false; this.auto = false; this.adj = 0; mic.oye.add(m => { if (m.q === 'n') for (const e of m.n) this.nota(e); }); }
  carga(c, k) { this.para(); this.c = c; this.k = k; this.fs = frases(c, k.pasos, c.bpm); this.not = this.fs.map(() => null); this.est.clear(); this.rep = null; this.pos = 0; this.i = this.sig(0); this.f = 0; }
  sig(t) { const P = this.k.pasos; let a = 0, b = P.length; while (a < b) { const m = (a + b) >> 1; if (P[m].t < t - .02) a = m + 1; else b = m; } return a < P.length ? a : null; }
  get rate() { return this.c.bpm / 60 * this.vel * (this.lento || 1); }
  /** posición que la persona está oyendo ahora */
  ve() { if (!this.reloj) return this.pos; const { t0, p0, r, tope } = this.reloj; return Math.min(tope, p0 + (this.son.t - this.son.sale - t0) * r); }
  para() { this.gen++; this.brinca = false; this.on = false; clearInterval(this.tic); if (this.reloj) { this.pos = Math.max(0, this.ve()); this.reloj = null; } this.son.calla(); this.juez = null; this.fase = null; this.lento = 1; this.suelta?.(); this.ui.cambia(); }
  viva(g) { if (g !== this.gen || this.brinca) throw CORTE; }
  /** espera entre etapas: no la corta «Saltar» */
  async pausa(g, ms) { await espera(ms); if (g !== this.gen) throw CORTE; this.brinca = false; }
  salta() { this.brinca = true; this.suelta?.(); }
  async toca(f) { this.para(); const g = this.gen; this.on = true; this.ui.cambia(); try { await f(g); } catch (e) { if (e !== CORTE) { console.error(e); this.ui.error(e); } } if (g === this.gen) { this.on = false; this.reloj = null; this.fase = null; this.ui.cambia(); } }
  // ---------- hacer sonar un tramo con el reloj corriendo
  /** qué: función (desde, hasta) -> [{t, d, p, v, s}] */
  async corre(g, a, b, { mia = .85, acomp = .6, cuenta = 0, met = this.met, alPaso, cola = .35 } = {}) {
    const S = this.son, r = this.rate, sig = this.c.sig, pul = sig[1] === 8 && sig[0] % 3 === 0 ? 1.5 : 4 / sig[1], t0 = S.t + .12 + cuenta * pul / r, N = []; this.reloj = { t0, p0: a, r, tope: b };
    if (mia > 0) for (const p of this.k.pasos) if (p.t >= a - .02 && p.t < b - .02) p.n.forEach((n, j) => { const k = p.dir < 0 ? p.n.length - 1 - j : j; N.push([p.t, Math.min(n.d ?? p.d, 6), n.p, mia * (p.ac ? .5 : p.n.length > 2 ? .8 : 1), n.s, p.ac ? k * .014 : k * .004]); });
    if (acomp > 0) for (const n of this.k.acomp) if (n.t >= a - .02 && n.t < b - .02) N.push([n.t, Math.min(n.d, 6), n.p, acomp, n.s != null ? n.s + 10 : -1, 0]); N.sort((x, y) => x[0] - y[0]);
    const K = []; for (let i = -cuenta; i < 0; i++) K.push([a + i * pul, i === -cuenta]); if (met) for (let i = 0; i + 1 < this.c.B.length; i++) for (let t = this.c.B[i]; t < this.c.B[i + 1] - .05; t += pul) if (t >= a - .02 && t < b - .02) K.push([t, t === this.c.B[i]]); if (cuenta) this.ui.cuenta(cuenta, pul / r, t0);
    let i = 0, j = 0; const mete = () => { const h = S.t + .22; for (; i < N.length; i++) { const [t, d, p, v, s, e] = N[i], w = t0 + (t - a) / r + e; if (w > h) break; S.nota(p, w, d / r, v, s); this.sono(this.juez, p, w); } for (; j < K.length; j++) { const w = t0 + (K[j][0] - a) / r; if (w > h) break; S.clic(w, K[j][1]); } this.ui.pulso?.(); };
    clearInterval(this.tic); mete(); this.tic = setInterval(mete, 40); const fin = t0 + (b - a) / r + cola; while (S.t < fin) { this.viva(g); const v = this.ve(), n = this.sig(v - .12); if (n !== this.i) { this.i = n; alPaso?.(n); } await espera(24); } clearInterval(this.tic); this.viva(g); this.pos = b; this.reloj = null;
  }
  tramo() { const p = this.pos >= this.c.fin - .05 ? 0 : this.pos; return this.rep || [p, this.c.fin]; }
  // ---------- Escuchar
  escuchar() { return this.toca(async g => { do { const [a, b] = this.rep || this.tramo(); await this.corre(g, this.rep ? a : a, b, { mia: .9, acomp: .7 }); } while (this.rep); this.pos = 0; this.i = this.sig(0); }); }
  // ---------- Espérame: no avanza hasta que toque bien
  async espero(g, a, b) {
    const P = this.k.pasos.filter(p => p.t >= a - .02 && p.t < b - .02), J = this.juez = new Juez(), S = this.son; let mal = 0; this.tapa = 0; this.reloj = null; for (const p of P) this.est.delete(p.i); this.oidas = null;
    this.son.calla(.03); /* que lo último que sonó no tape la primera nota de la persona */
    for (let k = 0; k < P.length; k++) {
      const p = P[k], sg = P[k + 1]; this.i = p.i; J.espera(p); this.oidas = new Set(); this.pos = Math.max(this.pos, Math.min(this.pos, p.t)); let err = 0, desde = S.t, ayuda = 0, av = 0; this.late = true; this.ultimo ??= S.t;
      await new Promise((ok, no) => { const cola = this.cola || []; this.cola = []; let iv; const fin = f => { clearInterval(iv); this.oyeE = null; this.suelta = null; f(); }; this.suelta = () => fin(() => no(CORTE));
        this.oyeE = e => { this.ultimo = S.t; if (e.t < (this.tapa || 0)) return; const r = J.oye(e); if (!r) return; if (r.oida || r.listo) { this.oidas = new Set(J.oidas.keys()); this.ui.destello(e.p, true, p.n.find(n => n.p === e.p)); } if (r.listo) { this.tapa = p.ac ? e.t + .26 : p.n.length > 1 ? e.t + .1 : 0; /* lo que falta del mismo golpe no cuenta para el que sigue */ return fin(ok); } if (r.mal) { err++; this.ui.destello(r.mal, false); this.ui.equivoco(r.mal, p); } };
        iv = setInterval(() => { const q = S.t - desde; if (this.mic.vol > .0012) this.ultimo = S.t; if (!ayuda && q > 4.5 || ayuda && S.t - ayuda > 7) { ayuda = S.t; p.n.forEach((n, j) => { S.nota(n.p, S.t + .02 + j * .02, 1.4, .55, n.s); this.sono(J, n.p, S.t + .02); }); this.ui.pista(p); } if (S.t - this.ultimo > 13 && !av) { av = 1; this.ui.sordo(); } }, 60);
        for (const e of cola) if (this.oyeE) this.oyeE(e);
      });
      this.viva(g); this.late = false; this.est.set(p.i, err ? 'mal' : 'ok'); if (err || ayuda) mal++; this.ui.avanza?.();
      // suena lo que no le toca a la persona y la tablatura camina hasta la nota que sigue
      const t1 = sg ? sg.t : b, r = this.rate, T0 = S.t; if (this.guia) for (const n of this.k.acomp) if (n.t >= p.t - .02 && n.t < t1 - .02) { const w = T0 + (n.t - p.t) / r; S.nota(n.p, w, Math.min(n.d, 6) / r, this.gvol, n.s != null ? n.s + 10 : -1); this.sono(J, n.p, w); }
      const d0 = p.t, camina = async () => { this.cola = []; const lim = sg ? (t1 - d0) / r : Math.min(.7, (t1 - d0) / r); this.oyeE = sg ? e => { if (e.t >= (this.tapa || 0) && sg.n.some(n => n.p === e.p) && S.t - T0 > .05) this.cola.push(e); } : null; while (S.t - T0 < lim) { this.viva(g); this.pos = Math.min(t1, d0 + (S.t - T0) * r); if (this.cola.length) { const ob = (t1 - this.pos) / Math.max(.05, .12); let u = S.t; while (this.pos < t1) { this.viva(g); await espera(16); this.pos = Math.min(t1, this.pos + ob * (S.t - u)); u = S.t; } break; } await espera(16); } this.pos = t1; }; await camina();
    }
    this.oyeE = null; this.juez = null; this.oidas = null; return { mal, total: P.length, pct: P.length ? Math.round(100 * (1 - mal / P.length)) : 100 };
  }
  // ---------- A tempo: suena la música y califica
  async conMusica(g, a, b, cuenta) {
    let vu = this.mic.vuelta + this.adj; const ev = [], P = this.k.pasos.filter(p => p.t >= a - .02 && p.t < b - .02), J = this.juez = new Juez(), S = this.son, r = this.rate, sig = this.c.sig, pul = sig[1] === 8 && sig[0] % 3 === 0 ? 1.5 : 4 / sig[1]; for (const p of P) this.est.delete(p.i);
    const t0 = S.t + .12 + cuenta * pul / r, V = Math.min(.2, Math.max(.13, .22 / Math.max(.6, r / 2))), pone = () => J.tempo(P.map(p => ({ ...p, T: t0 + (p.t - a) / r + vu })), V); pone();
    // si todo llega corrido parejo son los audífonos, no la persona: se corrige y se vuelve a calificar lo que ya tocó
    let visto = 0; const corrige = () => { if (ev.length < 5 || ev.length === visto) return; visto = ev.length; const d = atraso(J.tp.map(s => ({ T: s.T, ps: [...s.q.keys()] })), ev, ADJ[0] - this.adj, ADJ[1] - this.adj); if (!d || Math.abs(d) < .07) return; this.adj += d; vu += d; pone(); J.rec = []; for (const e of ev) { J.cierra(e.t); J.oyeT(e); } J.cierra(S.t); for (const s of J.tp) { if (s.ok) this.est.set(s.p.i, 'ok'); else if (s.st) this.est.set(s.p.i, 'mal'); else this.est.delete(s.p.i); } this.ui.adj?.(this.adj); };
    this.oyeE = e => { if (e.x >= .3) { ev.push(e); corrige(); } const q = J.oyeT(e); if (!q) return; if (q.ok) { this.est.set(q.paso.i, 'ok'); } if (q.mal) this.ui.destello(q.mal, false); else this.ui.destello(e.p, true, q.paso?.n.find(n => n.p === e.p)); }; const rev = setInterval(() => { for (const p of J.cierra(S.t)) this.est.set(p.i, 'mal'); this.ui.marca?.(J.nota); }, 60);
    try { await this.corre(g, a, b, { mia: this.guia ? this.gvol * .55 : 0, acomp: this.guia ? this.gvol : 0, cuenta, met: this.met || !this.guia, cola: .3 + vu + J.v + (this.rep || this.adj > .1 ? 0 : .3) }); } finally { clearInterval(rev); this.oyeE = null; }
    for (const p of J.cierra(1e9)) this.est.set(p.i, 'mal'); const n = J.nota, c = J.corre; if (n.bien >= 6 && Math.abs(c) < .15) { this.adj = Math.max(ADJ[0], Math.min(ADJ[1], this.adj + c * .6)); this.ui.adj?.(this.adj); } this.juez = null; const pct = n.total ? Math.round(100 * n.bien / (n.total + Math.max(0, n.extra - n.total * .1) * .4)) : 0; return { ...n, pct };
  }
  nota(e) { this.oyeE?.(e); }
  /** la app hizo sonar p: solo importa si el micrófono alcanza a oír las bocinas (con audífonos no, y ahí toda nota es de la persona) */
  sono(J, p, w) { if (this.mic.retraso != null && !this.mic.audifonos) J?.sonoApp(p, w + this.mic.vuelta); }
  async calibra(g) { if (this.mic.audifonos || this.mic.eco !== null) return; this.ui.calibra(true); this.mic.prueba(true); const S = this.son; let fin = 0, listo = false; try { for (let v = 0; v < 3 && this.mic.retraso == null; v++) { const m = this.k.mueve; fin = S.t + 2.1; [40, 52, 59, 64, 67, 71, 76].forEach((p, i) => S.nota(p + m, S.t + .1 + i * .17, .5, .8)); for (let k = 0; k < 70 && this.mic.retraso == null; k++) { await espera(25); this.viva(g); } } while (S.t < fin) { await espera(40); this.viva(g); } listo = true; } finally { this.mic.prueba(false); if (!listo && !this.mic.eco) this.mic.eco = null; this.ui.calibra(false); } this.viva(g); }
  cuenta4() { const [n, d] = this.c.sig; return d === 8 && n % 3 === 0 ? Math.max(2, n / 3) : n < 3 ? n * 2 : n; }
  esperame() { return this.toca(async g => { await this.calibra(g); do { const [a, b] = this.tramo(); this.pos = a; const r = await this.espero(g, a, b); if (!this.rep) { this.ui.final(r, 'wait'); this.pos = 0; this.i = this.sig(0); return; } this.pos = a; } while (this.rep); }); }
  atempo() { return this.toca(async g => { await this.calibra(g); do { const [a, b] = this.tramo(); this.pos = a; const r = await this.conMusica(g, a, b, this.cuenta4()); if (!this.rep) { this.ui.final(r, 'tempo', a < .1); this.pos = 0; this.i = this.sig(0); return; } this.ui.vuelta(r); if (this.auto && r.pct >= 90) this.ui.sube(); this.pos = a; } while (this.rep); }); }
  // ---------- Aprender: escucha, te toca, con la música; y luego se une con la frase anterior
  aprender(desde = this.f) {
    return this.toca(async g => {
      const F = this.fs, ui = this.ui; if (this.rep) desde = Math.max(0, F.findIndex(([a, b]) => b > this.rep[0] + .05));
      for (let k = desde; k < F.length; k++) {
        this.f = k; const [a, b] = F[k]; this.fr = [a, b]; let lento = 1, r;
        const paso = async (que, f, etapa) => { this.fase = { que, k, n: F.length, etapa }; this.lento = lento; ui.fase(this.fase); this.brinca = false; try { const x = await f(); this.viva(g); return x; } catch (e) { if (e !== CORTE || !this.brinca || g !== this.gen) throw e; this.brinca = false; clearInterval(this.tic); this.oyeE = null; this.reloj = null; this.juez = null; this.late = false; this.son.calla(); return { pct: 100, salto: 1 }; } };
        const oir = () => paso('listen', async () => { this.pos = a; await this.corre(g, a, b, { mia: .95, acomp: this.guia ? this.gvol * .6 : 0 }); await this.pausa(g, 150); }, 0);
        await oir(); if (k === desde) await this.calibra(g);
        for (let v = 0; ; v++) { r = await paso('wait', async () => { this.pos = a; return this.espero(g, a, b); }, 1); if (r.pct >= 80 || v >= 2) break; ui.animo('otra'); lento = Math.max(.5, lento * .8); await this.pausa(g, 900); await oir(); }
        if (r.pct >= 80 && !r.salto) { ui.animo('bien'); await this.pausa(g, 700); }
        for (let v = 0; ; v++) { r = await paso('tempo', async () => { this.pos = a; return this.conMusica(g, a, b, this.cuenta4()); }, 2); if (r.pct >= 75 || v >= 2) break; ui.animo('casi', r.pct); lento = Math.max(.5, lento * .85); await this.pausa(g, 1100); }
        if (!r.salto) { this.not[k] = Math.max(this.not[k] || 0, r.pct); ui.animo('pct', r.pct); await this.pausa(g, 900); } lento = 1;
        if (k > 0 && !r.salto) { const a0 = F[k - 1][0]; this.fr = [a0, b]; r = await paso('tempo', async () => { this.pos = a0; return this.conMusica(g, a0, b, this.cuenta4()); }, 3); if (!r.salto) { ui.animo('pct', r.pct); await this.pausa(g, 900); } }
        ui.guardaFrase(k + 1); if (this.rep && b >= this.rep[1] - .05) k = Math.max(0, F.findIndex(([x, y]) => y > this.rep[0] + .05)) - 1;
      }
      this.fr = null; this.f = 0; ui.guardaFrase(0); const v = this.not.filter(x => x != null); ui.final({ pct: v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : 0, frases: F.length }, 'learn', v.length === F.length); this.pos = 0; this.i = this.sig(0);
    });
  }
}
