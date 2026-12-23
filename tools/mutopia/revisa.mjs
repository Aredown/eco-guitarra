// Revisa clasicas.json: voces disparejas o corridas, huecos, compases raros, notas imposibles, duración, repetidas, octava, tempo, licencias,
// orden por nivel y que los tres caminos de la app (melodía, completa, acordes) funcionen. Sale con error si encuentra algo grave.
// uso: node revisa.mjs [clasicas.json]
import fs from 'node:fs'; import { abre, camino, frases, AFIN } from '../../src/js/cancion.js'; import { rapidez } from './dificultad.mjs';
const f = process.argv[2] || new URL('../../canciones/clasicas.json', import.meta.url), C = JSON.parse(fs.readFileSync(f)), malas = [], avisos = [];
// revisadas a mano contra la partitura: aviso esperado y por qué está bien
const BIEN = JSON.parse(fs.readFileSync(new URL('./revisadas.json', import.meta.url)));
const fin = l => Math.max(0, ...l.map(n => n.t + n.d)), num = x => +x.toFixed(1);
for (const s of C) {
  const di = (tipo, txt, grave = 1) => { const ok = BIEN[s.es]?.[tipo]; (ok ? avisos : grave ? malas : avisos).push(`${s.es}: ${txt}${ok ? '  [revisada: ' + ok + ']' : ''}`); };
  let K; try { abre(s); K = ['mel', 'todo', 'aco'].map(x => camino(s, x)); } catch (e) { di('camino', 'la app no la puede abrir: ' + e.message); continue; }
  K.forEach((k, i) => { const w = ['melodía', 'completa', 'acordes'][i]; if (!k.pasos.length) di('camino', `sin notas en ${w}`); else if (k.pasos.some(p => !p.n.length || !isFinite(p.t) || !(p.d > 0) || p.n.some(n => !(n.s >= 0 && n.s < 6 && n.f >= 0 && n.f <= 19)))) di('camino', `nota inválida en ${w}`); else if (!frases(s, k.pasos, s.bpm).length) di('camino', `sin frases en ${w}`); });
  const N = s.N, B = s.B, L = s.sig[0] * 4 / s.sig[1], m = N.filter(n => n.m), g = N.filter(n => !n.m), u = fin(N), seg = u * 60 / s.bpm, af = AFIN[s.afin || 'std'];
  // 1. voces de distinto largo
  if (g.length && m.length) { const a = fin(m), b = fin(g); if (Math.min(a, b) < u - Math.max(8, 2.1 * L) && Math.min(a, b) < u * .93) di('voces', `una voz acaba antes (${num(a)} y ${num(b)} de ${num(u)})`); }
  // 2. voces corridas: chocan (segundas menores) tanto como si se pusieran al azar
  { const S = [1, 2, 3, 5, 6, 7, 9, 10, 11].map(k => k * L), W = 8 * L; let peor = 0, dn = 0, tr = 0, to = 0;
    const choque = (x, y, dt, a, b) => { let c = 0, t = 0; for (const n of x) { if (n.t < a || n.t >= b || n.gr) continue; for (const o of y) { const z = Math.min(n.t + n.d, o.t + o.d + dt) - Math.max(n.t, o.t + dt); if (z > .1 && !o.gr) { t += z; const i = Math.abs(n.p - o.p) % 12; if (i === 1 || i === 11 || i === 6) c += z; } } } return [c, t]; };
    if (g.length > 20 && m.length > 20) for (let a = 0; a < u - W / 2; a += W) { const [c, t] = choque(m, g, 0, a, a + W); if (t < W * .4) continue; let q = 0, k = 0; for (const x of S) for (const z of [x, -x]) { const [c2, t2] = choque(m, g, z, a, a + W); if (t2 > t * .4) { q += c2 / t2; k++; } } tr++; if (k) { q /= k; to += q; dn += c / t; if (c / t > .16 && c / t > q * .9) peor++; } }
    s.des = tr ? dn / tr : 0; s.azar = tr ? to / tr : 0; if (tr && peor > Math.max(1, tr * .34)) di('corridas', `las voces parecen corridas en ${peor} de ${tr} trozos (choques ${(100 * s.des).toFixed(0)} %, al azar ${(100 * s.azar).toFixed(0)} %)`); }
  // 3. huecos y sobrante
  { let h = 0, en = 0, p = 0; for (const n of N) { if (n.t - p > h) { h = n.t - p; en = p; } p = Math.max(p, n.t + n.d); } if (h > Math.max(4, 1.3 * L)) di('hueco', `hueco de ${num(h)} negras en ${num(en)}`); if (s.fin - u > L * 1.2) di('hueco', `sobran ${num(s.fin - u)} negras al final`); }
  // 4. compases que no miden lo que dice su compás (la anacrusa y las casillas se compensan con el siguiente)
  { const cm = s.cm || [[0, ...s.sig]], l = B.slice(1).map((x, i) => x - B[i]), mi = i => { let q = cm[0]; for (const c of cm) if (c[0] <= i) q = c; return q[1] * 4 / q[2]; }; let raros = 0; for (let i = 1; i < l.length - 1; i++) { if (Math.abs(l[i] - mi(i)) < .03) continue; if (l[i] < mi(i) && Math.abs(l[i] + l[i + 1] - mi(i)) < .03) { i++; continue; } raros++; } if (raros > Math.max(2, l.length * .06)) di('compases', `${raros} de ${l.length} compases no miden ${s.sig.join('/')}`); }
  // 5. notas que no se pueden tocar
  { const mx = Math.max(...N.map(n => n.f)); if (mx > 17) di('trastes', `llega al traste ${mx}`, mx > 19); let mal = 0, ab = 0, dob = 0; for (const G of s.duo ? [m, g] : [N]) { const P = new Map(); for (const n of G) { const k = n.t.toFixed(3); (P.get(k) || P.set(k, []).get(k)).push(n); } for (const p of P.values()) { if (new Set(p.map(n => n.p)).size < p.length) dob++; else if (new Set(p.map(n => n.s)).size < p.length) mal++; const x = p.filter(n => n.f).map(n => n.f); if (x.length > 1 && Math.max(...x) - Math.min(...x) > (Math.min(...x) >= 7 ? 5 : 4)) ab++; } } if (mal) di('manos', `${mal} golpes con dos notas en la misma cuerda`); if (ab) di('manos', `${ab} golpes con la mano demasiado abierta`); if (dob) di('dobles', `${dob} notas dobles`); }
  // 6. tamaño y tempo
  if (seg > 420) di('dura', `dura ${Math.round(seg)} s`); if (seg < 12) di('dura', `dura solo ${Math.round(seg)} s`); if (N.length < 40) di('pocas', `solo ${N.length} notas`);
  { const l = N.filter(n => !n.gr && (!s.duo || n.m)), ts = [...new Set(l.map(n => +n.t.toFixed(3)))].sort((a, b) => a - b), dt = ts.slice(1).map((t, i) => (t - ts[i]) * 60 / s.bpm).sort((a, b) => a - b), v = rapidez(ts, s.bpm), med = 1 / (dt[dt.length >> 1] || 1); if (v > [0, 6.6, 9.1, 11][s.lv]) di('tempo', `demasiado rápida: ${v.toFixed(1)} notas por segundo`); if (med < .7) di('tempo', `demasiado lenta: ${med.toFixed(1)} notas por segundo`); if (s.bpm < 28 || s.bpm > 200) di('tempo', `tempo ${s.bpm}`); }
  // 7. octava
  for (const [w, l] of s.duo ? [['guitarra 1', m], ['guitarra 2', g]] : [['', N]]) if (l.length) { const lo = Math.min(...l.map(n => n.p)), hi = Math.max(...l.map(n => n.p)); if (lo < af[0]) di('octava', `${w} baja de la sexta cuerda (${lo})`); if (lo >= (s.duo ? 60 : 52)) di('octava', `${w} nunca baja de ${lo}: ¿una octava arriba?`); if (hi > 83) di('octava', `${w} sube hasta ${hi}`); if (hi < (w === 'guitarra 2' ? 50 : 60)) di('octava', `${w} no pasa de ${hi}: ¿una octava abajo?`); }
  if (N.some(n => n.p !== af[n.s] + n.f)) di('octava', 'altura y traste no coinciden');
  // 8. licencia y créditos
  if (!/^(CC0|CC BY( [1-4]\.\d)?|CC BY-SA [1-4]\.\d)$/.test(s.cr[1])) di('licencia', 'licencia no permitida: ' + s.cr[1]); if (!s.cr[0] || !s.cr[2]) di('licencia', 'faltan créditos');
}
// 9. repetidas: mismo título, mismo id o casi las mismas notas (aunque estén en otro tono)
const ids = new Map(); for (const k of ['id', 'es', 'en']) for (const s of C) { const q = k + ':' + (k === 'id' ? s[k] : s[k] + s.by[0]); if (ids.has(q)) malas.push(`${k} repetido: ${s[k]}`); ids.set(q, 1); }
{ const H = C.map(s => { const l = (s.N || []).filter(n => n.m && !n.gr).map(n => n.p), v = new Set(); for (let i = 0; i + 8 < l.length; i++) v.add(l.slice(i + 1, i + 8).map((p, k) => p - l[i + k]).join()); return v; });
  for (let i = 0; i < C.length; i++) for (let j = 0; j < i; j++) { let q = 0; for (const x of H[i]) if (H[j].has(x)) q++; const r = q / Math.min(H[i].size, H[j].size); if (r > .5) (BIEN[C[i].es]?.repetida || BIEN[C[j].es]?.repetida ? avisos : malas).push(`${C[j].es} y ${C[i].es} comparten ${(r * 100).toFixed(0)} % de la melodía`); } }
// 10. orden y cantidad
for (let i = 1; i < C.length; i++) if (C[i].lv < C[i - 1].lv || (C[i].lv === C[i - 1].lv && C[i].dif < C[i - 1].dif)) malas.push(`${C[i].es}: fuera de orden`); if (C.length !== 200) malas.push(`son ${C.length} piezas, no 200`);
if (avisos.length) console.log(`Avisos (${avisos.length}):\n  ` + avisos.join('\n  ')); console.log(malas.length ? `\nPROBLEMAS (${malas.length}):\n  ` + malas.join('\n  ') : '\nTodo bien.');
const lv = [1, 2, 3].map(k => C.filter(s => s.lv === k).length), li = {}; for (const s of C) li[s.cr[1]] = (li[s.cr[1]] || 0) + 1; console.log(`\n${C.length} piezas · fáciles ${lv[0]}, intermedias ${lv[1]}, difíciles ${lv[2]} · ${Object.entries(li).map(x => x.join(': ')).join(', ')}`); process.exitCode = malas.length ? 1 : 0;
