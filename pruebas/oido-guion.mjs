// Escoge trozos de las canciones de la app para que las toque una guitarra de prueba. uso: node pruebas/oido-guion.mjs SALIDA.json [cuántos por condición] [semilla] [principiante]
// "principiante": primeras lecciones, lentas, con lo que pasa de verdad en una casa (toque flojo, guitarra desafinada, nivel bajo, bocina fuerte)
import fs from 'node:fs'; import { camino, abre } from '../src/js/cancion.js'; import { forma } from '../src/js/acordes.js';
const [O, K = 8, S = 1, MODO] = process.argv.slice(2); let z = +S * 7919 + 1; const r = () => (z = (z * 48271) % 2147483647) / 2147483647, uno = l => l[Math.floor(r() * l.length)], R = new URL('..', import.meta.url).pathname, lee = f => JSON.parse(fs.readFileSync(R + 'canciones/' + f));
const pro = lee('propias.json').concat(fs.existsSync(R + 'canciones/estilos.json') ? lee('estilos.json') : []), cla = lee('clasicas.json'), facil = cla.filter(c => c.lv < 3), DUR = 11, out = [];
// cond: [nombre, camino, separación típica entre golpes en segundos, ruido, bocinas]
const C = MODO === 'principiante' ? [
  ['bien tocado', {}], ['nivel -35 dB', { niv: -35 }], ['nivel -45 dB', { niv: -45 }], ['nivel -55 dB', { niv: -55 }], ['saturado', { sat: 1 }],
  ['desafinada pareja 20-35 cents', { cents: [20, 35] }], ['desafinada pareja 35-60 cents', { cents: [35, 60] }], ['cada cuerda ±25 cents', { cu: 25 }], ['cada cuerda ±45 cents', { cu: 45 }],
  ['notas apagadas', { mano: 'apagada' }], ['notas con zumbido', { mano: 'zumbido' }], ['toque flojo de yema', { mano: 'flojo' }], ['roza otra cuerda', { mano: 'roce' }], ['principiante, todo junto', { mano: 'todo', cu: 15, niv: -38, ruido: 1 }],
  ['filtro de llamada', { tel: 'ns' }], ['Bluetooth 8 kHz', { tel: 'bt' }], ['44.1 kHz', { sr: 44100 }],
  ['la app tocó antes, fuerte', { eco: 14, antes: 1 }], ['la app tocó antes, muy fuerte', { eco: 24, antes: 1 }], ['compu: guía de fondo, a tempo', { eco: 0, ret: [.06, .35], guia: 1 }], ['compu: bocinas más fuertes, a tempo', { eco: 10, ret: [.06, .35], guia: 1, ruido: 1 }], ['compu: guía y filtro del sistema', { eco: 4, ret: [.06, .35], guia: 1, tel: 'ns' }], ['compu: la app tocó antes', { eco: 16, ret: [.2, .35], antes: 1, ruido: 1 }], ['compu: guía fuerte, nadie toca', { nada: 1, eco: 10, ret: [.06, .35], guia: 1 }],
  ['cuarto en silencio', { nada: 1 }], ['ruido y voces, nadie toca', { nada: 1, ruido: 1 }], ['la app tocó antes, nadie toca', { nada: 1, eco: 14, antes: 1 }],
].map(([n, d]) => [n, 'mel', d.antes ? .8 : [.5, .75, 1][Math.floor(r() * 3)], d.ruido || 0, d.eco !== undefined ? 1 : 0, d]) : [
  ['notas, lento, limpio', 'mel', .55, 0, 0], ['notas, rápido, limpio', 'mel', .2, 0, 0], ['notas, muy rápido, limpio', 'mel', .13, 0, 0], ['notas, lento, con ruido', 'mel', .55, 1, 0], ['notas, rápido, con ruido', 'mel', .22, 1, 0], ['notas, con bocinas', 'mel', .4, 0, 1], ['notas, con bocinas y ruido', 'mel', .4, 1, 1],
  ['completa, lento, limpio', 'todo', .5, 0, 0], ['completa, rápido, limpio', 'todo', .22, 0, 0], ['completa, con ruido', 'todo', .4, 1, 0], ['completa, con bocinas', 'todo', .4, 0, 1],
  ['acordes, limpio', 'aco', .6, 0, 0], ['acordes, con ruido', 'aco', .6, 1, 0], ['acordes, con bocinas', 'aco', .6, 0, 1],
  ['nadie toca, suena la app (notas)', 'mel', .4, 0, 2], ['nadie toca, suena la app (completa)', 'todo', .4, 0, 2], ['nadie toca, suena la app (acordes)', 'aco', .6, 0, 2],
];
for (const [cond, cual, ioi, ruido, boc, dem] of C) for (let i = 0; i < +K; i++) {
  const c = uno(dem ? pro.filter(x => !x.pr) : cual === 'mel' ? r() < .5 ? pro.filter(x => !x.pr) : cla : cual === 'todo' ? cla : r() < .5 ? pro : facil), k = camino(c, cual, { afin: uno(['std', 'std', 'std', 'medio', 'dropD']), cejilla: uno([0, 0, 0, 2, 3]), rasg: uno([0, 1]), facil: r() < .5 }), P = k.pasos.filter(p => !p.gr && !p.n.every(n => n.gr)); if (P.length < 8) { i--; continue; }
  let a = Math.floor(r() * Math.max(1, P.length - 30)); const d = []; for (let j = a + 1; j < Math.min(P.length, a + 40); j++) d.push(P[j].t - P[j - 1].t); d.sort((x, y) => x - y); const seg = ioi / (d[Math.floor(d.length * .35)] || 1), T0 = dem?.antes ? 11 : boc ? 6 : 1.2, FIN = T0 + DUR - 1.2, pasos = [], app = [];
  for (let j = a; j < P.length; j++) { const T = T0 + (P[j].t - P[a].t) * seg; if (T > FIN) break; const p = P[j], ns = p.n.filter(n => !n.gr || p.n.length === 1), q = { T: +T.toFixed(4), d: +Math.min(3, p.d * seg).toFixed(3), ac: p.ac || null, dir: p.dir || 0, n: ns.map(n => ({ p: n.p, s: n.s, d: +Math.min(3, (n.d ?? p.d) * seg).toFixed(3) })) };
    if (boc < 2 && pasos.length > 2 && r() < .1 && !pasos.at(-1).mal) { // se equivoca a propósito
      if (p.ac) { let f, v = 0; do f = forma(uno(['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'F', 'E7', 'A7', 'D7']), false); while (++v < 40 && (f.n === p.ac || f.p.filter((x, s) => x && ns.some(n => n.p === x + k.mueve)).length > 2)); q.mal = f.p.map((x, s) => ({ p: x && x + k.mueve, s })).filter(x => x.p); }
      else if (ns.length === 1) { const v = [-5, -3, -2, -1, 1, 2, 3, 5].filter(x => ns[0].p + x > 38 && ns[0].p + x < 86 && !P.slice(Math.max(0, j - 2), j + 3).some(y => y.n.some(n => n.p === ns[0].p + x))); if (v.length) q.mal = [{ p: ns[0].p + uno(v), s: ns[0].s }]; } }
    pasos.push(q); }
  if (pasos.length < 4) { i--; continue; } if (boc) { for (let v = 0; v < 2; v++) [40, 52, 59, 64, 67, 71, 76].forEach((p, m) => app.push([.5 + v * 2.2 + m * .17, 5 - m % 6, p + k.mueve, .5])); /* la app se calibra antes de empezar */ if (dem?.antes) { for (const q of pasos) if (q.T - 5.6 < T0 - .9) q.n.forEach(n => app.push([+(q.T - 5.6).toFixed(4), n.s, n.p, q.d])); } else for (const q of pasos) q.n.forEach((n, m) => app.push([+(q.T + (q.ac ? m * .014 : 0)).toFixed(4), n.s, n.p, q.d])); if (!dem) for (const n of k.acomp) { const T = T0 + (n.t - P[a].t) * seg; if (T > T0 - .7 && T < FIN) app.push([+T.toFixed(4), n.s ?? 0, n.p, Math.min(3, n.d * seg)]); } }
  out.push({ cond, dem, cual, ruido, boc: dem?.nada ? 2 : boc, cancion: c.es, sem: Math.floor(r() * 1e9), dur: pasos.at(-1).T + 1.4, pasos, app });
}
fs.writeFileSync(O, JSON.stringify(out)); console.log(out.length, 'tomas,', out.reduce((s, x) => s + x.pasos.length, 0), 'golpes');
