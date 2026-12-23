// Lee los volcados de extraer.py y arma candidatos: notas en negras, compases, tempo, dedos y ficha de la partitura.
// Las repeticiones se tocan aquí, a la vez en todas las voces, aunque la partitura solo las escriba en una.
import fs from 'node:fs';
const tok = l => { const o = []; let i = 0; const p = () => { const r = []; i++; while (i < l.length) { const c = l[i]; if (c === ')') { i++; return r; } if (c === ' ') i++; else if (c === '(') r.push(p()); else if (c === '"') { let j = i + 1, s = ''; while (l[j] !== '"') { if (l[j] === '\\') j++; s += l[j++]; } r.push(s); i = j + 1; } else { let j = i; while (j < l.length && !' ()'.includes(l[j])) j++; const w = l.slice(i, j); r.push(isNaN(w) ? w : +w); i = j; } } return r; }; return p(); };
/** partituras tal como están escritas (sin tocar repeticiones). N: notas {m, g} = momento y adorno; L: barras; M: compases; X: textos; R: repeticiones */
export function vol(f) {
  const S = []; let c = null;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!l.startsWith('(')) continue; let x; try { x = tok(l); } catch { continue; }
    if (x[0] === 'SCORE') S.push(c = { N: [], B: [], M: [], L: [], T: [], X: [], I: [], R: [], P: {} });
    else if (x[0] === 'N') c.N.push({ m: x[1], g: x[2], t: x[1] + x[2], gr: x[2] < 0, d: x[3], p: Math.round(x[4]), st: x[5][1], stn: x[5][0], v: x[5][3], vn: x[5][2], ct: x[5][4], h: Object.fromEntries(x[6]) });
    else if (x[0] === 'F' || x[0] === 'S') { for (let i = c.N.length - 1; i >= 0 && i > c.N.length - 12; i--) { const n = c.N[i]; if (n.v === x[4][3] && Math.abs(n.t - x[1] - x[2]) < 1e-6) { n.h[x[0]] ??= x[3]; break; } } }
    else if (x[0] === 'I') c.I.push([x[1], x[2][3]]);
    else if (x[0] === 'B') c.B.push([x[1], x[2]]); else if (x[0] === 'M') c.M.push([x[1], x[2], x[3]]); else if (x[0] === 'L') { if (c.L.at(-1) !== x[1]) c.L.push(x[1]); }
    else if (x[0] === 'T') c.T.push([x[1], x[2]]); else if (x[0] === 'X') c.X.push([x[1], x[2]]); else if (x[0] === 'P') c.P[x[1]] = x[2];
    else if (x[0] === 'RI' || x[0] === 'RA' || x[0] === 'RF') c.R.push(x);
  }
  for (const s of S) s.rep = repite(s.R);
  return S.filter(s => s.N.length);
}
const antes = (a, b) => a[0] - b[0] || a[1] - b[1];   // momentos [tiempo, adorno]
/** junta los sucesos de repetición de todas las voces: [{a, n, alt:[{a, v:[vueltas]}], b}] */
function repite(R) {
  const vis = new Set(), l = []; for (const x of R) { const k = JSON.stringify(x); if (!vis.has(k)) { vis.add(k); l.push(x); } }
  const pri = x => x[0] === 'RF' ? 0 : x[0] === 'RA' ? (x[4] === 1 ? 1 : 3) : 2; l.sort((x, y) => antes([x[1], x[2]], [y[1], y[2]]) || pri(x) - pri(y));
  const o = []; let r = null;
  for (const x of l) {
    const t = [x[1], x[2]];
    if (x[0] === 'RI') { if (r && !r.b) r.b = r.alt.length ? r.alt.at(-1).a : r.a; o.push(r = { a: t, n: x[3], alt: [], b: null }); }
    else if (r && x[0] === 'RA') { if (x[4] === 1) r.b = t; else if (!r.b) r.alt.push({ a: t, v: x[5] }); }
    else if (r && x[0] === 'RF' && !r.alt.length && !r.b) r.b = t;
  }
  return o.filter(r => r.b && antes(r.a, r.b) < 0);
}
/** orden en que se toca: trozos [desde, hasta) del papel. da = [fin, desde] vuelve al signo y termina en Fine, sin repetir */
export function orden(s, { sinRep = 0, da = null } = {}) {
  const o = []; let u = [-1e9, 0]; const F = [1e9, 0];
  for (const r of s.rep) {
    if (antes(r.a, u) < 0) continue;   // repetición encimada a otra: ya se tocó
    if (antes(u, r.a) < 0) o.push([u, r.a]);
    const fc = r.alt[0]?.a || r.b, casa = v => { const i = r.alt.findIndex(z => z.v.includes(v)); const k = i < 0 ? r.alt.length - 1 : i; return r.alt.length ? [r.alt[k].a, r.alt[k + 1]?.a || r.b] : null; };
    for (let v = sinRep ? r.n : 1; v <= r.n; v++) { o.push([r.a, fc]); const c = casa(v); if (c && antes(c[0], c[1]) < 0) o.push(c); }
    u = r.b;
  }
  o.push([u, da?.[2] != null ? [da[2], 0] : F]);
  if (da) { const [fin, desde] = da; for (const [a, b] of orden(s, { sinRep: 1 })) { const x = antes(a, [desde, -9]) < 0 ? [desde, desde ? 0 : -9] : a, y = antes(b, [fin, 0]) < 0 ? b : [fin, 0]; if (antes(x, y) < 0) o.push([x, y]); } }
  return o;
}
/** la partitura ya tocada de corrido: mismas claves que vol(), con t corrido, L = [inicio de compás, numerador, denominador] */
export function corrida(s, op) {
  const fin = Math.max(...s.N.map(n => n.m + Math.max(0, n.d)), s.L.at(-1) || 0), r = { ...s, N: [], I: [], L: [], tr: [] }; let off = 0, ini = null;
  const met = t => { let m = [0, 4, 4]; for (const x of s.M) if (x[0] <= t + 1e-6) m = x; return m; };
  for (const [a, b] of orden(s, op)) {
    const A = Math.max(0, a[0]), Z = Math.min(b[0], fin); if (Z < A) continue; const q = off - A, den = m => antes(m, a) >= 0 && antes(m, b) < 0;
    for (const n of s.N) if (den([n.m, n.g])) r.N.push({ ...n, t: n.m + q + n.g, d: n.d, h: { ...n.h } });
    for (const [t, v] of s.I) if (den([t, 0])) r.I.push([t + q, v]);
    for (const t of s.L) if (den([t, 0])) { const m = met(t); r.L.push([t + q, m[1], m[2]]); }
    r.tr.push([A, Z, off]); off += Z - A;
  }
  r.fin = off; return r;
}
export function ficha(ly) {
  const h = {}; ly = ly.replace(/^\s*%.*$/gm, ''); for (const m of ly.matchAll(/^\s*(\w+)\s*=\s*#?"((?:[^"\\]|\\.)*)"/gm)) h[m[1]] ??= m[2].replace(/\\"/g, '"').replace(/\\\\/g, '');
  const m = ly.match(/Mutopia-(\d{4}\/\d\d\/\d\d-\d+)/); if (m) h.id = m[1]; return h;
}
/** une ligaduras, quita pentagramas repetidos (tablatura) y notas dobles, corrige la octava escrita. Devuelve pentagramas [{k, n}] */
export function limpia(s) {
  const st = [...new Set(s.N.map(n => n.st))].map(k => ({ k, n: s.N.filter(x => x.st === k) }));
  const firma = a => a.n.map(n => n.t.toFixed(2) + ':' + n.p).sort().join(), q = [];
  for (const a of st) { const f = firma(a), b = q.find(z => z.f === f); if (b) { for (const n of a.n) for (const m of b.n) if (m.p === n.p && Math.abs(m.t - n.t) < 1e-6) { m.h.S ??= n.h.S; m.h.F ??= n.h.F; } continue; } q.push({ ...a, f }); }
  const lig = new Set(); for (const [t, v] of s.I) lig.add(v + '@' + t.toFixed(4));
  for (const a of q) {
    a.n.sort((x, y) => x.t - y.t || y.p - x.p); const viva = new Map(), r = [];
    for (const n of a.n) {
      const e = viva.get(n.p);
      if (e && !n.gr && e.t < n.t - .001 && Math.abs(e.t + e.d - n.t) < .02 && (e.h.L || lig.has(e.v + '@' + e.t1.toFixed(4)))) { e.d += n.d; e.t1 = n.t; e.h.L = n.h.L; continue; }
      if (e && Math.abs(e.t - n.t) < .001) { if (n.d > e.d) { e.d = n.d; e.v = n.v; e.h.L ||= n.h.L; } e.h.F ??= n.h.F; e.h.S ??= n.h.S; continue; }   // dos voces en la misma nota
      n.t1 = n.t; viva.set(n.p, n); r.push(n);
    }
    // la guitarra se escribe una octava arriba: si la clave no lo dice y nada baja del mi grave escrito, se baja
    const lo = Math.min(...r.map(n => n.p)), esc = r[0].ct === 0 && lo >= 48 ? -12 : 0; for (const n of r) n.p += esc; a.n = r; a.esc = esc;
  }
  return q;
}
