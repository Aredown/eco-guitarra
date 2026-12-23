// Los audífonos (sobre todo Bluetooth) suenan tarde y no siempre lo avisan: la persona toca a tiempo con lo que oye, pero aquí llega corrido.
// Compara lo que se oyó con lo que tocaba y busca un corrimiento parejo. No sabe de pantallas ni de audio, así se puede probar solo.
/** pasos: [{T, ps: [alturas]}]; ev: [{p, t}]; entre lo y hi segundos. Devuelve el corrimiento, 0 si ya está bien, o null si no hay con qué saberlo */
export function atraso(pasos, ev, lo = -.15, hi = .45, minimo = 6) {
  // las cuerdas de un mismo rasgueo cuentan como un solo golpe
  const D = [], toca = new Set(); let k = -1, u = -9; [...ev].sort((a, b) => a.t - b.t).forEach(e => { if (e.t - u > .09) { k++; u = e.t; } for (const s of pasos) { const d = e.t - s.T; if (d < lo - .07 || d > hi + .07 || !s.ps.includes(e.p)) continue; D.push([d, k]); toca.add(k); } }); if (toca.size < minimo) return null;
  const cuenta = l => { const u = new Set(); for (const [d, k] of D) if (Math.abs(d - l) < .06) u.add(k); return u.size; }; let mx = 0; const V = []; for (let l = lo; l <= hi + 1e-9; l += .01) { const n = cuenta(l); V.push([l, n]); mx = Math.max(mx, n); }
  if (mx < minimo || mx < toca.size * .6) return null; const ahora = Math.max(...V.filter(([l]) => Math.abs(l) < .05).map(([, n]) => n)); if (ahora >= mx * .7) return 0;
  // si hay varios casi iguales (rasgueos parejos), el más chico
  const l = V.filter(([, n]) => n >= mx * .85).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0][0], c = V.filter(([q, n]) => Math.abs(q - l) < .07 && n >= mx * .85).map(([q]) => q), m = (c[0] + c.at(-1)) / 2, z = D.filter(([d]) => Math.abs(d - m) < .07).map(([d]) => d).sort((a, b) => a - b); return z[z.length >> 1];
}
