// ¿El oído del navegador hace la misma cuenta que el de entrenamiento? uso: node pruebas/paridad.mjs PRUEBA.json [RED.bin] (la crea tools/oido/exporta.py)
import fs from 'node:fs'; import { Rasgos, HOP, C } from '../src/oido/rasgos.js'; import { Red } from '../src/oido/red.js';
const f = process.argv[2], J = JSON.parse(fs.readFileSync(f)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), y = new Float32Array(ab(fs.readFileSync(f + '.f32'))), r = new Float32Array(ab(fs.readFileSync(f + '_ref.f32'))), bin = ab(fs.readFileSync(process.argv[3] || new URL('../src/datos/oido.bin', import.meta.url)));
for (const lento of [false, true]) { const N = new Red(bin, lento), R = new Rasgos(N.norma);
let dx = 0, mx = 0, dp = 0, mp = 0, n = 0; const t0 = performance.now();
J.X.forEach((X, t) => { const F = R.paso(y.subarray(t * HOP, t * HOP + HOP), J.ref ? r.subarray(t * HOP, t * HOP + HOP) : null); for (let i = 0; i < C; i++) { const e = Math.abs(F[i] - X[i] / 212.5); dx += e; mx = Math.max(mx, e); n++; } const q = N.paso(Float32Array.from(X, v => v / 212.5)); for (let i = 0; i < 53; i++) { const e = Math.abs(q[i] - J.p[t][i]); dp += e; mp = Math.max(mp, e); } });
const ms = (performance.now() - t0) / J.X.length; console.log(`${N.rapida ? 'con WebAssembly' : 'solo JavaScript'} · rasgos: dif media ${(dx / n).toFixed(5)}, máxima ${mx.toFixed(4)} · red: dif media ${(dp / J.X.length / 53).toFixed(6)}, máxima ${mp.toFixed(4)} · ${ms.toFixed(2)} ms por cuadro de 16 ms`);
if (dx / n > .004 || mp > .03) { console.log('MAL'); process.exit(1); } }
console.log('BIEN');
