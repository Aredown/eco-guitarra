// Encuentra el pulso en notas tocadas a mano: tempo, dónde cae cada golpe en la rejilla y compás. Sigue a quien toca aunque acelere o se detenga.
const med = l => [...l].sort((a, b) => a - b)[l.length >> 1], sum = l => l.reduce((a, b) => a + b, 0);
/** qué tan raro es que un golpe caiga en cada veinticuatroavo de tiempo: 0 entero, 12 mitad, 6/18 cuartos, 8/16 tresillo... */
const D = 24, RARO = Float32Array.from({ length: D }, (_, i) => i === 0 ? 0 : i === 12 ? .5 : i % 6 === 0 ? 1.1 : i % 8 === 0 ? 1.9 : i % 4 === 0 ? 3 : i % 3 === 0 ? 3.2 : 6);
/** tempo más probable (segundos por tiempo), por autocorrelación de los golpes y con preferencia suave por tempos normales */
function pulso(G) {
  const H = 100, t0 = G[0].t, N = Math.ceil((G.at(-1).t - t0) * H) + 60, O = new Float32Array(N); for (const g of G) { const c = (g.t - t0) * H; for (let i = Math.max(0, Math.floor(c - 7)); i < Math.min(N, c + 8); i++) O[i] += g.w * Math.exp(-((i - c) ** 2) / 8); }
  const mx = Math.min(N - 1, 640), ac = new Float32Array(mx + 1); for (let k = 0; k <= mx; k++) { let s = 0; for (let i = k; i < N; i++) s += O[i] * O[i - k]; ac[k] = s / (N - k * .5); } const A = k => { const i = Math.floor(k), f = k - i; return i + 1 > mx ? 0 : ac[i] * (1 - f) + ac[i + 1] * f; };
  let P = 60, mj = -1; for (let q = 27; q < 160; q += .25) { const v = (A(q) + .7 * A(q * 2) + .35 * A(q * 3) + .5 * A(q * 4) + .45 * A(q / 2)) * Math.exp(-.5 * (Math.log2(6000 / q / 96) / .62) ** 2); if (v > mj) { mj = v; P = q; } } return P / H;
}
/** el camino más probable: en qué punto de la rejilla cae cada golpe mientras el tempo respira. Devuelve posiciones en tiempos */
function sigue(G, P) {
  const E = 17, C = 8, tau = Float64Array.from({ length: E }, (_, i) => P * 1.045 ** (i - C)), S = E * D; let c = new Float64Array(S); const de = []; for (let e = 0; e < E; e++) for (let f = 0; f < D; f++) c[e * D + f] = RARO[f] + ((e - C) / 6) ** 2;
  for (let i = 1; i < G.length; i++) {
    const dt = G[i].t - G[i - 1].t, sg = .02 + .035 * Math.min(dt, 1.2), n = new Float64Array(S).fill(1e9), a = new Int32Array(S), T = Math.min(8, Math.max(.3, dt / P)), peso = .0445 ** 2 / (2 * .06 ** 2 * T); let mi = 1e9;
    for (let e = 0; e < E; e++) for (let d = Math.max(1, Math.ceil((dt - 3 * sg) / tau[e] * D)); d <= Math.max(1, Math.floor((dt + 3 * sg) / tau[e] * D)); d++) {
      const er = (dt - d * tau[e] / D) / sg, k = .5 * er * er + .12 * d / D + ((e - C) / 14) ** 2; for (let f = 0; f < D; f++) { const g = ((f - d) % D + D) % D; let m = 1e9, j = 0; for (let q = Math.max(0, e - 5); q <= Math.min(E - 1, e + 5); q++) { const v = c[q * D + g] + peso * (q - e) ** 2; if (v < m) { m = v; j = q; } } const v = m + k + RARO[f] * Math.min(1.3, G[i].w), s = e * D + f; if (v < n[s]) { n[s] = v; a[s] = d * 32 + j; } }
    } for (const v of n) if (v < mi) mi = v; for (let s = 0; s < S; s++) n[s] -= mi; c = n; de.push(a);
  }
  let s = 0; for (let k = 0; k < S; k++) if (c[k] < c[s]) s = k; const pos = [0], fase = []; for (let i = de.length - 1; i >= 0; i--) { const v = de[i][s], d = Math.floor(v / 32), f = s % D; fase.unshift(d); s = (v % 32) * D + (((f - d) % D) + D) % D; } let u = s % D; pos[0] = u; for (const d of fase) pos.push(u += d); return pos.map(x => x / D);
}
/** l: [{t (segundos), p, x (fuerza 0..1)}]. Devuelve { bpm, sig, B: [inicio de cada compás en negras], lleva(t) -> negras, pone(t) -> negras ya en la rejilla } */
export function ritmo(l) {
  l = [...l].sort((a, b) => a.t - b.t); const G = []; for (const n of l) { const u = G.at(-1); if (u && n.t - u.z < .045 && n.t - u.a < .12) { u.n.push(n); u.z = n.t; } else G.push({ a: n.t, z: n.t, n: [n] }); }
  const grave = med(l.map(n => n.p)) - 5; for (const g of G) { g.t = med(g.n.map(n => n.t)); g.w = Math.min(2.2, sum(g.n.map(n => .5 + .5 * n.x)) ** .6) + (g.n.some(n => n.p <= grave) ? .35 : 0); }
  G.forEach((g, i) => { g.top = Math.max(...g.n.map(n => n.p)); g.bajo = g.n.some(n => n.p <= grave); }); G.forEach((g, i) => { g.ac = g.w + (g.bajo ? .6 : 0) + (g.top > (G[i - 1]?.top ?? 0) + 2 && g.top > (G[i + 1]?.top ?? 0) + 2 ? .5 : 0); });
  // acento medio en cada fase de un ciclo de m pasos: golpes fuertes, bajos, picos de la melodía y cambios de armonía
  const fuerza = y => { const N = Math.floor(y.at(-1)) + 1, S = Array(N).fill(0), cr = S.map(() => Array(12).fill(0)); G.forEach((g, i) => { if (y[i] % 1 < .01) S[Math.floor(y[i])] += g.ac; for (const n of g.n) cr[Math.floor(y[i])][n.p % 12] += n.p <= grave + 5 ? 1.5 : 1; }); const cam = S.map((s, j) => { if (!j) return 0; let a = 0, u = 0, w = 0; for (let k = 0; k < 12; k++) { a += cr[j][k] * cr[j - 1][k]; u += cr[j][k] ** 2; w += cr[j - 1][k] ** 2; } return u && w ? 1 - a / Math.sqrt(u * w) : 0; }); return { S, F: S.map((s, j) => s + .8 * cam[j]) }; };
  const fases = (F, m) => { const pr = sum(F) / F.length || 1; return Array.from({ length: m }, (_, f) => { const l = F.filter((_, j) => j % m === f); return sum(l) / (l.length || 1) / pr - 1; }); }, clave = (F, m) => Math.max(...fases(F, m));
  // corcheas que van de tres en tres: pulso con puntillo (6/8, 9/8), k negras por pulso
  let x = sigue(G, pulso(G)), k = 1; { const { S } = fuerza(x.map(v => v * 2)), f = fases(S, 3), t = Math.max(...f); if (S.length > 23 && S.filter(v => v).length > .7 * S.length && t > .13 && t > 1.3 * Math.max(clave(S, 2), clave(S, 4))) { const q = f.indexOf(t); k = 1.5; x = x.map(v => (v * 2 - q) / 3 + (q ? 1 : 0)); } }
  // 4/4 (o 6/8), salvo que los acentos de 3 en 3 pulsos sean claros
  const nt = x.at(-1) - x[0], { F } = fuerza(x), a3 = fases(F, 3), a4 = fases(F, k > 1 ? 2 : 4), t3 = Math.max(...a3), m = F.length > 11 && t3 > .13 && t3 > 1.2 * Math.max(...a4, clave(F, 2)) ? 3 : a4.length, a = m === 3 ? a3 : a4; let f = 0; for (let j = 1; j < m; j++) if (a[j] - .12 > a[f] - (f ? .12 : 0)) f = j;
  const p0 = Math.floor(x[0] + .01), fin = x.at(-1) + .3, B = [p0]; while (f <= p0) f += m; if (f - p0 < m) B.push(f); while (B.at(-1) < fin) B.push(B.at(-1) + m);
  const donde = t => { let a = 0, z = G.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (G[m].a <= t + 1e-6) a = m; else z = m - 1; } return a; }, seg = nt > 0 ? (G.at(-1).t - G[0].t) / nt : .6, q = v => (v - p0) * k;
  return { bpm: 60 / seg * k, sig: k > 1 ? [3 * m, 8] : [m, 4], B: B.map(q), pone: t => q(x[donde(t)]), lleva: t => { const i = donde(t), j = i + 1; return q(j < G.length ? x[i] + (t - G[i].t) / (G[j].t - G[i].t) * (x[j] - x[i]) : x[i] + (t - G[i].t) / seg); } };
}
