// De la canción guardada a lo que toca la persona: camino (melodía, completa, acordes), afinación, cejilla y frases.
import { digita, ESTANDAR } from './digitacion.js'; import { detecta, forma, rasgueo } from './acordes.js';
const Q = 48; export const AFIN = { std: [40, 45, 50, 55, 59, 64], dropD: [38, 45, 50, 55, 59, 64], medio: [39, 44, 49, 54, 58, 63], tono: [38, 43, 48, 53, 57, 62], dropCs: [37, 44, 49, 54, 58, 63] };
/** cómo hay que leer cada afinación: forma (std o dropD) y cuántos semitonos baja todo */
export const FORMA = { std: ['std', 0], dropD: ['dropD', 0], medio: ['std', -1], tono: ['std', -2], dropCs: ['dropD', -1] };
export function abre(c) {
  if (c.lista) return c; const af = AFIN[c.afin === 'dropD' ? 'dropD' : 'std'], N = []; let t = 0;
  for (let i = 0; i < c.n.length; i += 3) { t += c.n[i]; const x = c.n[i + 2], y = Math.floor(x / 4), g = y % 5, f = Math.floor(y / 5) % 20, s = Math.floor(y / 100); N.push({ t: t / Q, d: c.n[i + 1] / Q, p: af[s] + f, s, f, g, m: x & 1, gr: x >> 1 & 1 }); }
  const b = [0]; for (let i = 0; i < c.b.length; i += 2) for (let k = 0; k < c.b[i + 1]; k++) b.push(b.at(-1) + c.b[i] / Q);
  const fin = Math.max(b.at(-1), ...N.map(n => n.t + .01)); while (b.at(-1) < fin - .02) b.push(b.at(-1) + (c.sig[0] * 4 / c.sig[1])); return Object.assign(c, { lista: 1, N, B: b, fin: b.at(-1), ac: c.ac ? leeAc(c.ac, b) : null });
}
/** acordes escritos por compás: "C|G|C G|Am" */
function leeAc(s, b) { const o = []; s.split('|').forEach((x, i) => { if (i + 1 >= b.length) return; const l = x.trim().split(/\s+/).filter(Boolean), d = (b[i + 1] - b[i]) / l.length; l.forEach((n, k) => { if (n !== '-') o.push({ t: b[i] + k * d, d, n }); }); }); return o; }
const agrupa = l => { const o = []; for (const n of [...l].sort((a, b) => a.t - b.t || a.p - b.p)) { const u = o.at(-1); if (u && n.t - u.t < .03) { if (!u.n.some(x => x.p === n.p)) u.n.push(n); u.d = Math.max(u.d, n.d); } else o.push({ t: n.t, d: n.d, n: [n] }); } return o; };
/** camino: 'mel' | 'todo' | 'aco'. Devuelve {pasos:[{t,d,n:[{p,s,f,g}],ac,dir}], acomp:[notas], acordes} con las alturas ya transpuestas */
export function camino(c, cual, { afin = 'std', cejilla = 0, facil = true, rasg = 0 } = {}) {
  abre(c); const [fo, baja] = FORMA[afin] || FORMA.std, mueve = baja + cejilla, suya = c.afin === 'dropD' ? 'dropD' : 'std', A = AFIN[fo]; let pasos, acomp, acordes = null;
  const re = l => { const x = l.map(n => ({ t: n.t, d: n.d, p: n.p, m: n.m, gr: n.gr })); const fuera = digita(x, A); return x.filter(n => !fuera.includes(n) && n.s != null); };
  const cl = `${cual}|${fo}`, K = c.cache ||= {};
  if (cual === 'aco') {
    const k = `aco|${fo}|${facil}|${rasg}`; if (!K[k]) {
      const ac = (c.ac || detecta(c.N, cortes(c), true)), ju = []; for (const a of ac) { const u = ju.at(-1); if (u && u.n === a.n && Math.abs(u.t + u.d - a.t) < .01) u.d += a.d; else ju.push({ ...a }); }
      const P = []; for (let i = 0; i + 1 < c.B.length; i++) { const L = c.B[i + 1] - c.B[i]; for (const [dt, dir] of rasgueo(c.sig, L, rasg)) { const t = c.B[i] + dt, a = ju.find(z => t >= z.t - .01 && t < z.t + z.d - .01); if (!a || dt >= L - .01) continue; const f = forma(a.n, facil, A); if (!f) continue; P.push({ t, d: .9, dir, ac: a.n, n: f.p.map((p, s) => ({ p, s, f: f.f[s], g: f.g[s] })).filter(z => z.p && !(dir < 0 && z.s < 2)) }); } }
      P.forEach((p, i) => { p.d = Math.min(2, (P[i + 1]?.t ?? c.fin) - p.t); }); K[k] = { pasos: P, acordes: ju };
    } ({ pasos, acordes } = K[k]); const top = c.N.filter(n => n.m); acomp = top.length ? top : c.N;
  } else {
    const es = n => cual === 'mel' ? n.m : c.duo ? !n.m : true, k = cl; if (!K[k]) { const l = c.N.filter(es); K[k] = agrupa(fo === suya && !(cual === 'mel' && !c.duo && l.length < c.N.length) && l.every(n => n.s != null) ? l : re(l)); }
    pasos = K[k]; acomp = c.duo || cual === 'mel' ? c.N.filter(n => !es(n)) : [];
  }
  const sube = n => ({ ...n, p: n.p + mueve }); return { pasos: pasos.map((p, i) => ({ ...p, i, n: p.n.map(sube) })), acomp: acomp.map(sube), acordes, mueve, cual, afin: A.map(x => x + mueve) };
}
function cortes(c) { const o = [], L = c.sig[0] * 4 / c.sig[1], med = c.sig[0] % 2 === 0 && L >= 3.9 && c.sig[1] === 4; for (let i = 0; i + 1 < c.B.length; i++) { o.push(c.B[i]); if (med && c.B[i + 1] - c.B[i] > 3.5) o.push(c.B[i] + 2); } o.push(c.fin); return o; }
/** corta en frases de compases completos, según cuánto hay que recordar */
export function frases(c, pasos, bpm) {
  const B = c.B, o = []; let a = 0, n = 0, i = 0; const cuenta = (x, y) => pasos.filter(p => p.t >= x - .02 && p.t < y - .02).reduce((s, p) => s + (p.ac ? .7 : 1 + .25 * (p.n.length - 1)), 0);
  for (i = 0; i + 1 < B.length; i++) { const k = cuenta(B[i], B[i + 1]), seg = (B[i + 1] - a) * 60 / bpm, sig = i + 2 < B.length ? cuenta(B[i + 1], B[i + 2]) : 0; n += k; if (n && (n >= 7 || seg >= 9 || n + sig > 14 && n >= 4) && i + 2 < B.length) { o.push([a, B[i + 1]]); a = B[i + 1]; n = 0; } }
  if (n < 3 && o.length) o.at(-1)[1] = c.fin; else if (n) o.push([a, c.fin]); return o.filter(([x, y]) => cuenta(x, y) > 0);
}
