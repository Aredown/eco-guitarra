// Dificultad de una pieza a partir de lo que piden las notas. Los pesos se ajustan con las piezas de grado conocido (catalogo.mjs).
/** golpes por segundo en los pasajes rápidos: promedio de cada cuatro golpes seguidos, para que un puntillo suelto no cuente como carrera */
export function rapidez(ts, bpm) { const k = Math.min(4, ts.length - 1), v = ts.slice(k).map((t, i) => k / Math.max(.05, (t - ts[i]) * 60 / bpm)).sort((a, b) => a - b); return v[v.length * .85 | 0] || 1; }
/** lo que cuesta tocarla (en dúos, la parte de la guitarra 1) */
export function rasgos(c) {
  const l = c.N.filter(n => !c.duo || n.k === 0), q = 60 / c.bpm, ts = [...new Set(l.filter(n => !n.gr).map(n => +n.t.toFixed(3)))].sort((a, b) => a - b), rap = 1 / rapidez(ts, c.bpm);
  const pasos = []; for (const n of l) { const u = pasos.at(-1); if (u && n.t - u[0].t < .02) u.push(n); else pasos.push([n]); }
  let cam = 0, sal = 0, up = 0, cej = 0, est = 0; for (const p of pasos) {
    const pos = p.find(n => n.pos && n.f)?.pos; if (pos) { if (up && Math.abs(pos - up) > 1) { cam++; sal += Math.abs(pos - up); } up = pos; }
    const f = p.filter(n => n.f); if (f.some((n, i) => n.g === 1 && f.some((m, j) => j !== i && m.g === 1 && m.f === n.f))) cej++; if (f.length > 1 && Math.max(...f.map(n => n.f)) - Math.min(...f.map(n => n.f)) > 2) est++;
  }
  const P = pasos.length, alt = new Set(l.map(n => (n.p * 7) % 12));   // cuántos sonidos distintos usa: más alteraciones, más difícil
  return { nps: 1 / Math.max(.07, rap), poli: l.length / P, cam: cam / P, sal: sal / P, cej: cej / P, est: est / P, alto: l.filter(n => n.f > 4).length / l.length, max: Math.max(...l.map(n => n.f)), pis: l.filter(n => n.f).length / l.length, tonos: alt.size, largo: Math.log2(c.seg / 60 + .3), n: l.length };
}
const X = r => [1, Math.log2(r.nps), r.poli - 1, Math.sqrt(r.cam), Math.sqrt(r.cej), Math.sqrt(r.est), r.alto, r.max / 12, r.pis, r.tonos / 12, r.largo];
/** regresión con freno (ridge): rasgos -> grado 1 a 10 */
export function modelo(l, freno = 2) {
  const A = l.map(c => X(c.ra)), y = l.map(c => c.op.g), k = A[0].length, H = Array.from({ length: k }, (_, i) => Array.from({ length: k + 1 }, (_, j) => j === k ? A.reduce((s, a, n) => s + a[i] * y[n], 0) : A.reduce((s, a) => s + a[i] * a[j], 0) + (i === j && i ? freno : 0)));
  for (let i = 0; i < k; i++) { let p = i; for (let j = i + 1; j < k; j++) if (Math.abs(H[j][i]) > Math.abs(H[p][i])) p = j; [H[i], H[p]] = [H[p], H[i]]; for (let j = 0; j < k; j++) if (j !== i) { const f = H[j][i] / H[i][i]; for (let m = i; m <= k; m++) H[j][m] -= f * H[i][m]; } }
  const w = H.map((h, i) => h[k] / h[i]); const f = r => Math.max(.5, Math.min(10, X(r).reduce((s, x, i) => s + x * w[i], 0)));
  if (process.env.VER) { const e = l.map(c => f(c.ra) - c.op.g); console.log('modelo', w.map(x => x.toFixed(2)).join(' '), 'error medio', (e.reduce((s, x) => s + Math.abs(x), 0) / e.length).toFixed(2)); } return f;
}
