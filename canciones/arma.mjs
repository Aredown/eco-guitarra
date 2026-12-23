// Taller para escribir canciones a mano: melodías por nombre de nota, riffs en tablatura y progresiones de acordes.
import { digita } from '../src/js/digitacion.js'; import { forma } from '../src/js/acordes.js';
const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, alt = x => { const m = /^([A-G])([#b]?)(\d)$/.exec(x); return S[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1); };
export const T = { es: 'Tradicional', en: 'Traditional' }, L = [];
export const mel = (id, es, en, by, bpm, sig, txt, ac, x = {}) => {
  const L1 = sig[0] * 4 / sig[1], N = [], b = []; let t = 0; for (const co of txt.trim().split('|')) { let u = t; for (const k of co.trim().split(/\s+/)) { const [n, d = 1] = k.split(':'); if (n !== 'r') N.push({ t: u, d: +d, p: alt(n) + (x.sube || 0), m: 1 }); u += +d; } const l = u - t; if (Math.abs(l - L1) > .01 && b.length && t && co !== txt.trim().split('|').at(-1)) throw Error(`${id}: compás de ${l} en ${t}: ${co}`); b.push(L1); t += L1; }
  const { sube, ...y } = x; digita(N); sale(id, es, en, by, bpm, sig, N, b, ac, { lv: 0, ...y });
};
export const prog = (id, es, en, bpm, sig, ac, x = {}) => {   // la app acompaña con bajo y arpegio suave
  const L1 = sig[0] * 4 / sig[1], cs = ac.split('|'), N = []; cs.forEach((c, i) => { const l = c.trim().split(/\s+/), d = L1 / l.length; l.forEach((a, k) => { const f = forma(a), o = f.p.map((p, s) => ({ p, s, f: f.f[s], g: f.g[s] })).filter(z => z.p), t0 = i * L1 + k * d, pas = sig[1] === 8 ? .5 : .5; const pat = sig[1] === 8 ? [0, 2, 3, 4, 3, 2] : L1 === 3 ? [0, 2, 3, 4, 3, 2] : [0, 2, 3, 2, 4, 2, 3, 2]; for (let j = 0; j * pas < d - .01; j++) { const q = o[Math.min(pat[j % pat.length], o.length - 1)]; N.push({ t: t0 + j * pas, d: j ? pas * 2 : d, ...q, m: 1 }); } }); });
  sale(id, es, en, { es: 'Práctica de acordes', en: 'Chord practice' }, bpm, sig, N, cs.map(() => L1), ac, { lv: 0, pr: 1, ...x });
};
export function sale(id, es, en, by, bpm, sig, N, b, ac, x) { N.sort((a, q) => a.t - q.t || a.p - q.p); let u = 0; const n = []; for (const k of N) { const t = Math.round(k.t * 48); n.push(t - u, Math.round(k.d * 48), ((k.s * 20 + k.f) * 5 + k.g) * 4 + k.m); u = t; } const r = []; for (const l of b) { const z = Math.round(l * 48); if (r.at(-2) === z) r[r.length - 1]++; else r.push(z, 1); } L.push({ id, es, en, by: [by.es, by.en], bpm, sig, b: r, n, ...(ac ? { ac } : {}), ...x }); }
/** riff en tablatura: "6.3" = 6ª cuerda, traste 3; "6.0+5.2" = juntas; "(3)" al final = dedo; ":.5" = dura media negra; "r" = silencio */
export const tab = (id, es, en, by, bpm, sig, txt, ac, x = {}) => {
  const L1 = sig[0] * 4 / sig[1], N = [], b = []; let t = 0; const A = [40, 45, 50, 55, 59, 64];
  for (const co of txt.trim().split('|')) { let u = t; for (const k of co.trim().split(/\s+/)) { const [n, d = 1] = k.split(':'); if (n !== 'r') for (const z of n.split('+')) { const m = /^([1-6])\.(\d+)(?:\((\d)\))?$/.exec(z); if (!m) throw Error(`${id}: ${z}`); const s = 6 - m[1], f = +m[2]; N.push({ t: u, d: +d, p: A[s] + f, s, f, g: m[3] ? +m[3] : f ? Math.min(4, Math.max(1, f - ((x.pos || 1) - 1))) : 0, m: 1 }); } u += +d; } if (Math.abs(u - t - L1) > .01) throw Error(`${id}: compás de ${u - t} en ${t}: ${co}`); b.push(L1); t += L1; }
  const { pos, ...y } = x; sale(id, es, en, by, bpm, sig, N, b, ac, { lv: 1, ...y });
};
