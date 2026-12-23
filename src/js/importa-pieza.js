// Lo común a todo lo que se importa: repeticiones, cambios de tempo, tesitura, cuerdas y dedos, melodía y el formato en que se guarda.
// pieza: { tit, aut, orden?, comp: [{ d, sig, tp: [[t, bpm]], ac: [[t, nombre]], ini, fin, alt, dir }], pis: [{ nombre, nivel, n: [{ c, t, d, p, s, f, g, gr, lig }], afin, capo, ac: [[c, t, nombre]] }] }
// c = compás escrito, t = negras desde que empieza ese compás, p = altura que suena, s = cuerda desde la grave, lig = sigue de una nota ligada, nivel = qué tanto parece guitarra
import { digita, ESTANDAR } from './digitacion.js'; import { lee } from './acordes.js';
/** error con un mensaje que la persona sí entiende */
export const claro = m => Object.assign(Error(m), { claro: true });
const Q = 48, DROP = [38, 45, 50, 55, 59, 64], MAX = 83, EPS = 1e-4;
/** negras: ninguna canción de verdad pasa de aquí */
export const LARGO = 12000;

/** en qué orden se tocan los compases: repeticiones, casillas (alt: bit 0 = primera vez) y saltos (dir: 'dc' 'ds' 'segno' 'coda' 'acoda' 'fine') */
export function orden(C) {
  const o = [], N = C.length, hechos = new Set(), donde = d => C.findIndex(c => c.dir?.includes(d)); let i = 0, a = 0, v = 1, tras = false;
  const veces = a => { let m = 1; for (let j = a; j < N && (j === a || !C[j].ini); j++) { if (C[j].alt) m = Math.max(m, 32 - Math.clz32(C[j].alt)); if (C[j].fin) { m = Math.max(m, C[j].fin); if (!C[j + 1]?.alt) break; } else if (C[j].alt && !C[j + 1]?.alt) break; } return m; };
  while (i < N && o.length < 6000) {
    const c = C[i], dir = c.dir || []; if (c.ini && a !== i) { a = i; v = tras ? veces(i) : 1; }
    if (c.alt && !(c.alt >> (v - 1) & 1) && C.slice(a, N).some(x => x.alt >> (v - 1) & 1)) { i++; continue; }
    o.push(i); if (tras && dir.includes('fine')) break;
    if (tras && dir.includes('acoda') && donde('coda') > i) { i = donde('coda'); a = i; v = 1; tras = false; continue; }
    if (c.fin && v < veces(a)) { v++; i = a; continue; }
    const j = dir.includes('dc') ? 0 : dir.includes('ds') ? donde('segno') : -1; if (j >= 0 && !hechos.has(i)) { hechos.add(i); tras = true; a = i = j; v = veces(j); continue; }
    if ((c.fin || c.alt && !c.ini) && !C[i + 1]?.alt) { a = i + 1; v = tras ? veces(a) : 1; } i++;
  } return o;
}

/** pone todo en fila, en "negras" del tempo base. Devuelve { bpm, sig, B: [inicio de cada compás], n: [{t, d, p, s, f, g, gr}], ac: [[t, nombre]] } */
export function tira(P, pi) {
  const C = P.comp, or = [...P.orden || orden(C)], por = C.map(() => []), ta = []; for (const x of pi.n) if (Number.isFinite(x.t + x.d) && (x.p = Math.round(x.p)) >= 0 && x.p < 140 && (x.t < C[x.c]?.d - EPS || x.c === C.length - 1)) por[x.c]?.push(x); /* lo que se sale de un compás mal escrito no se toca */ let b = 120; for (const c of C) { ta.push(b); if (c.tp?.length) b = c.tp.at(-1)[1]; }
  // compases del principio y del final en los que esta parte no toca nada
  const suena = i => por[i].some(x => !x.lig); while (or.length && !suena(or[0])) or.shift(); while (or.length && !por[or.at(-1)].length) or.pop();
  const tramos = i => { const c = C[i], l = [[0, ta[i]]]; for (const [t, q] of [...c.tp || []].sort((x, y) => x[0] - y[0])) if (q > 5 && q < 999 && t < c.d - EPS) t < EPS ? l[0][1] = q : l.push([t, q]); return l; };
  const peso = new Map(), sigs = new Map(); for (const i of or) { const l = tramos(i); l.forEach(([t, q], k) => peso.set(q, (peso.get(q) || 0) + (l[k + 1]?.[0] ?? C[i].d) - t)); const k = C[i].sig.join('/'); sigs.set(k, (sigs.get(k) || 0) + C[i].d); }
  const mas = m => [...m].sort((x, y) => y[1] - x[1])[0]?.[0], base = mas(peso) || 120, B = [0], n = [], ac = [], abiertas = new Map();
  for (const i of or) {
    const l = tramos(i), T = B.at(-1), va = t => { let v = 0; for (let k = 0; k < l.length; k++) { const z = l[k + 1]?.[0] ?? 1e9, a = l[k][0]; if (t <= a && k) break; v += (Math.min(t, z) - a) * base / l[k][1]; if (t < z) break; } return T + v; };
    for (const x of por[i].sort((x, y) => x.t - y.t || x.lig - y.lig)) {
      const t = va(x.t), f = va(x.t + x.d), k = x.p + '|' + (x.s ?? ''), u = abiertas.get(k); if (x.lig && u && Math.abs(u.t + u.d - t) < .3) { u.d = f - u.t; continue; }
      if (t < -EPS) continue; const y = { t, d: Math.max(.04, f - t), p: x.p, s: x.s, f: x.f, g: x.g, gr: x.gr }; n.push(y); abiertas.set(k, y);
    }
    for (const [t, q] of C[i].ac || []) ac.push([va(t), q]); for (const [c, t, q] of pi.ac || []) if (c === i) ac.push([va(t), q]); B.push(va(C[i].d));
  }
  if (!(B.at(-1) < LARGO)) throw Error('demasiado larga: archivo dañado');
  return { bpm: Math.max(20, Math.min(400, Math.round(base))), sig: (mas(sigs) || '4/4').split('/').map(Number), B, n: n.sort((x, y) => x.t - y.t || y.p - x.p), ac: ac.sort((x, y) => x[0] - y[0]) };
}

/** sube o baja por octavas hasta que quepa en la guitarra: primero todo junto y luego lo que siga fuera. Devuelve la afinación que conviene */
function acomoda(n, gui) {
  const MIN = gui && n.some(x => x.p === 38) ? 38 : 40;
  let me = 0, mc = 1e9; for (let k = -5; k <= 5; k++) { let c = Math.abs(k) * n.length * (gui ? .36 : .12); for (const x of n) { const p = x.p + 12 * k; c += p < MIN ? 1 + (MIN - p) * .02 : p > MAX ? 1 + (p - MAX) * .02 : p > 76 ? .15 : 0; } if (c < mc) { mc = c; me = k; } }
  for (const x of n) { const p = x.p; x.p += 12 * me; while (x.p < MIN) x.p += 12; while (x.p > MAX) x.p -= 12; if (x.p !== p) x.s = x.g = null; } return MIN < 40 && n.some(x => x.p < 40) ? DROP : ESTANDAR;
}
/** la voz de arriba: la más aguda de cada golpe, sin las que quedan debajo de una nota que sigue sonando */
export function melodia(N) {
  let top = -1, fin = 0; const by = new Map(); for (const n of N) if (!n.gr) { const k = Math.round(n.t * 24); if (!by.has(k) || by.get(k).p < n.p) by.set(k, n); }
  for (const n of [...by.values()].sort((a, b) => a.t - b.t)) { if (n.t < fin - .05 && n.p < top - 2) continue; n.m = 1; top = n.p; fin = n.t + n.d; }
}
const LAT = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
/** nombre de acorde de cualquier editor -> los que conoce la app ("Cadd9/G" -> "C", "Sol7" -> "G7"), o null */
export function acorde(s) {
  s = String(s || '').trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/^(do|re|mi|fa|sol|la|si)(?=$|[#bm\d\s/(+°ø-]|maj|sus|dim|aug|add)/i, m => LAT[m.toLowerCase()]); const m = /^([A-G])(#|b)?(.*)$/.exec(s); if (!m) return null; let r = m[1] + (m[2] || ''); r = { Cb: 'B', Fb: 'E', 'E#': 'F', 'B#': 'C' }[r] || r;
  const q = m[3].replace(/\/[A-G][#b]?$/, '').replace(/[()\s]/g, ''), men = /^(m(?!aj)|min|-)/.test(q), re = q.replace(/^(min|m(?!aj)|-)/, ''), may = /^(maj|M|Δ|ma)/.test(re), set = /^(maj|M|Δ|ma)?(7|9|11|13)/.test(re); if (/^N\.?C/i.test(s)) return null;
  const t = /dim|°|ø|^m?7?b5|o7?$/.test(q) || men && /b5/.test(q) ? 'dim' : men ? set && !may ? 'm7' : 'm' : /^5$/.test(re) ? '5' : /sus/.test(re) && !/sus2/.test(re) ? 'sus4' : may && set ? 'maj7' : set ? '7' : ''; return lee(r + t) ? r + t : null;
}
/** acordes por compás ("C|G|Am F"), o null si el archivo trae tan pocos que no acompañan toda la pieza */
function acordes(ac, B, sig) {
  const l = []; for (const [t, q] of ac) { const n = acorde(q); if (n && l.at(-1)?.[1] !== n) l.push([t, n]); } if (!l.length || new Set(l.map(x => x[1])).size < 2 || l.length < B.length / 10 || l[0][0] > B[Math.min(B.length - 1, 1 + (B.length >> 2))]) return null;
  const pul = sig[1] === 8 && sig[0] % 3 === 0 ? sig[0] / 3 : sig[0]; return B.slice(0, -1).map((a, i) => { const L = B[i + 1] - a; let o = Array.from({ length: pul }, (_, k) => { const t = a + (k + .5) * L / pul; let n = '-'; for (const x of l) if (x[0] <= t) n = x[1]; else break; return n; }); for (let d = 1; d < pul; d++) if (pul % d === 0 && o.every((x, k) => x === o[k - k % (pul / d)])) { o = o.filter((_, k) => k % (pul / d) === 0); break; } return o.join(' '); }).join('|');
}

/** cuerda, traste y dedo de cada nota. Respeta los del archivo si la afinación es estándar o drop D (aunque esté toda más abajo o con cejilla) */
export function pon(n, pi) {
  const A = pi.afin?.length === 6 ? pi.afin.map((p, i) => p - ESTANDAR[i]) : null, igual = A && A.slice(1).every(x => x === A[1]) && (A[0] === A[1] || A[0] === A[1] - 2); let af, fuera;
  if (igual && n.every(x => x.s >= 0 && x.s < 6 && x.f >= 0 && x.f < 32)) {
    af = A[0] === A[1] ? ESTANDAR : DROP; for (const x of n) { if (x.f > 19) x.f -= 12; x.p = af[x.s] + x.f; const s = [x.s, x.f, x.g]; x.ya = s; }
    // los dedos que falten se calculan; cuerda y traste se quedan como venían
    fuera = new Set(digita(n, af)); for (const x of n) { const [s, f, g] = x.ya; if (fuera.has(x) || x.s !== s || x.f !== f) { x.s = s; x.f = f; x.g = g ?? 0; } if (!x.f) x.g = 0; } return { n, afin: af, baja: A[1], capo: pi.capo };
  }
  const tu = pi.afin; for (const x of n) if (!(x.s >= 0)) x.s = x.g = null; else { const k = tu ? tu.length - 6 : 0, s = x.s - Math.max(0, k); if (!tu || k < 0 || s < 0 || tu[x.s] !== ESTANDAR[s] || pi.capo) x.s = x.g = null; else x.s = s; }
  af = acomoda(n, pi.nivel > 0); for (const x of n) if (x.s != null && (x.p < af[x.s] || x.p > af[x.s] + 19)) x.s = null; fuera = new Set(digita(n, af)); return { n: n.filter(x => !fuera.has(x) && x.s != null), afin: af, baja: 0 };
}

/** pieza + parte elegida -> canción de la app, o null si no quedó nada */
export function arma(P, pi, { es, en = es } = {}) {
  const r = tira(P, pi); if (!r.n.length) return null; const { n, afin, baja, capo } = pon(r.n, pi); if (!n.length) return null; melodia(n);
  // a rejilla fina (48 por negra), sin choques: una cuerda, una nota a la vez
  const q = t => Math.round(t * Q); for (const x of n) { x.i = q(x.t); x.z = Math.max(x.i + 2, q(x.t + x.d)); } n.sort((a, b) => a.i - b.i || a.p - b.p); const ult = [], N = []; for (const x of n) { const u = ult[x.s]; if (u && u.i === x.i) { if (x.m) Object.assign(u, { m: 1, p: x.p, f: x.f, g: x.g }); u.z = Math.max(u.z, x.z); continue; } if (u && u.z > x.i) u.z = Math.max(u.i + 2, x.i); N.push(ult[x.s] = x); }
  const s = []; let u = 0; for (const x of N) { s.push(x.i - u, x.z - x.i, ((x.s * 20 + x.f) * 5 + (x.g || 0)) * 4 + (x.gr ? 2 : 0) + (x.m ? 1 : 0)); u = x.i; }
  const b = [], B = r.B.map(q); for (let i = 1; i < B.length; i++) { const l = B[i] - B[i - 1]; if (l < 1) continue; if (b.at(-2) === l) b[b.length - 1]++; else b.push(l, 1); }
  const ac = acordes(r.ac, r.B, r.sig), au = (P.aut || '').trim(); return { id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36), mia: 1, es, en, by: [au, au], bpm: r.bpm, sig: r.sig, ...(afin === DROP && { afin: 'dropD' }), ...(capo && { capo }), ...(baja && { baja }), ...(ac && { ac }), b, n: s };
}
