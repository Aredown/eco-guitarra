// Escoge trozos de las canciones de la app para que las toque una guitarra de prueba. uso: node pruebas/oido-guion.mjs SALIDA.json [cuántos por condición] [semilla]
import fs from 'node:fs'; import { camino, abre } from '../src/js/cancion.js'; import { forma } from '../src/js/acordes.js';
const [O, K = 8, S = 1] = process.argv.slice(2); let z = +S * 7919 + 1; const r = () => (z = (z * 48271) % 2147483647) / 2147483647, uno = l => l[Math.floor(r() * l.length)], R = new URL('..', import.meta.url).pathname, lee = f => JSON.parse(fs.readFileSync(R + 'canciones/' + f));
const pro = lee('propias.json'), cla = lee('clasicas.json'), facil = cla.filter(c => c.lv < 3), DUR = 11, out = [];
// cond: [nombre, camino, separación típica entre golpes en segundos, ruido, bocinas]
const C = [
  ['notas, lento, limpio', 'mel', .55, 0, 0], ['notas, rápido, limpio', 'mel', .2, 0, 0], ['notas, muy rápido, limpio', 'mel', .13, 0, 0], ['notas, lento, con ruido', 'mel', .55, 1, 0], ['notas, rápido, con ruido', 'mel', .22, 1, 0], ['notas, con bocinas', 'mel', .4, 0, 1], ['notas, con bocinas y ruido', 'mel', .4, 1, 1],
  ['completa, lento, limpio', 'todo', .5, 0, 0], ['completa, rápido, limpio', 'todo', .22, 0, 0], ['completa, con ruido', 'todo', .4, 1, 0], ['completa, con bocinas', 'todo', .4, 0, 1],
  ['acordes, limpio', 'aco', .6, 0, 0], ['acordes, con ruido', 'aco', .6, 1, 0], ['acordes, con bocinas', 'aco', .6, 0, 1],
  ['nadie toca, suena la app (notas)', 'mel', .4, 0, 2], ['nadie toca, suena la app (completa)', 'todo', .4, 0, 2], ['nadie toca, suena la app (acordes)', 'aco', .6, 0, 2],
];
for (const [cond, cual, ioi, ruido, boc] of C) for (let i = 0; i < +K; i++) {
  const c = uno(cual === 'mel' ? r() < .5 ? pro.filter(x => !x.pr) : cla : cual === 'todo' ? cla : r() < .5 ? pro : facil), k = camino(c, cual, { afin: uno(['std', 'std', 'std', 'medio', 'dropD']), cejilla: uno([0, 0, 0, 2, 3]), rasg: uno([0, 1]), facil: r() < .5 }), P = k.pasos.filter(p => !p.gr && !p.n.every(n => n.gr)); if (P.length < 8) { i--; continue; }
  let a = Math.floor(r() * Math.max(1, P.length - 30)); const d = []; for (let j = a + 1; j < Math.min(P.length, a + 40); j++) d.push(P[j].t - P[j - 1].t); d.sort((x, y) => x - y); const seg = ioi / (d[Math.floor(d.length * .35)] || 1), T0 = boc ? 6 : 1.2, FIN = T0 + DUR - 1.2, pasos = [], app = [];
  for (let j = a; j < P.length; j++) { const T = T0 + (P[j].t - P[a].t) * seg; if (T > FIN) break; const p = P[j], ns = p.n.filter(n => !n.gr || p.n.length === 1), q = { T: +T.toFixed(4), d: +Math.min(3, p.d * seg).toFixed(3), ac: p.ac || null, dir: p.dir || 0, n: ns.map(n => ({ p: n.p, s: n.s, d: +Math.min(3, (n.d ?? p.d) * seg).toFixed(3) })) };
    if (boc < 2 && pasos.length > 2 && r() < .1 && !pasos.at(-1).mal) { // se equivoca a propósito
      if (p.ac) { let f, v = 0; do f = forma(uno(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'F', 'E7', 'A7', 'D7']), false); while (++v < 40 && (f.n === p.ac || f.p.filter((x, s) => x && ns.some(n => n.p === x + k.mueve)).length > 2)); q.mal = f.p.map((x, s) => ({ p: x && x + k.mueve, s })).filter(x => x.p); }
      else if (ns.length === 1) { const v = [-5, -3, -2, -1, 1, 2, 3, 5].filter(x => ns[0].p + x > 38 && ns[0].p + x < 86 && !P.slice(Math.max(0, j - 2), j + 3).some(y => y.n.some(n => n.p === ns[0].p + x))); if (v.length) q.mal = [{ p: ns[0].p + uno(v), s: ns[0].s }]; } }
    pasos.push(q); }
  if (pasos.length < 4) { i--; continue; } if (boc) { for (let v = 0; v < 2; v++) [40, 52, 59, 64, 67, 71, 76].forEach((p, m) => app.push([.5 + v * 2.2 + m * .17, 5 - m % 6, p + k.mueve, .5])); /* la app se calibra antes de empezar */ for (const q of pasos) q.n.forEach((n, m) => app.push([+(q.T + (q.ac ? m * .014 : 0)).toFixed(4), n.s, n.p, q.d])); for (const n of k.acomp) { const T = T0 + (n.t - P[a].t) * seg; if (T > T0 - .7 && T < FIN) app.push([+T.toFixed(4), n.s ?? 0, n.p, Math.min(3, n.d * seg)]); } }
  out.push({ cond, cual, ruido, boc, cancion: c.es, sem: Math.floor(r() * 1e9), dur: pasos.at(-1).T + 1.4, pasos, app });
}
fs.writeFileSync(O, JSON.stringify(out)); console.log(out.length, 'tomas,', out.reduce((s, x) => s + x.pasos.length, 0), 'golpes');
