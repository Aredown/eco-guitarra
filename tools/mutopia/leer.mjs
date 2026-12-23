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
  for (const s of S) s.rep = repite(s.R, t => { let m = [0, 4, 4]; for (const x of s.M) if (x[0] <= t + 1e-6) m = x; return m[1] * 4 / m[2]; });
  return S.filter(s => s.N.length);
}
const antes = (a, b) => a[0] - b[0] || a[1] - b[1];   // momentos [tiempo, adorno]
/** junta los sucesos de repetición de todas las voces: [{a, n, alt:[{a, v:[vueltas]}], b}]. Si una voz empieza la repetición
 *  antes de la anacrusa y otra después, vale el principio que deja compases enteros */
function repite(R, bar) {
  const vis = new Set(), l = []; for (const x of R) { const k = JSON.stringify(x); if (!vis.has(k)) { vis.add(k); l.push(x); } }
  const pri = x => x[0] === 'RF' ? 0 : x[0] === 'RA' ? (x[4] === 1 ? 1 : 3) : 2; l.sort((x, y) => antes([x[1], x[2]], [y[1], y[2]]) || pri(x) - pri(y));
  const o = []; let r = null;
  for (const x of l) {
    const t = [x[1], x[2]];
    if (x[0] === 'RI') { if (r && !r.b && !r.alt.length && t[0] - r.a[0] < bar(t[0])) { (r.otros ||= []).push(t); continue; } if (r && !r.b) r.b = r.alt.length ? r.alt.at(-1).a : r.a; o.push(r = { a: t, n: x[3], alt: [], b: null }); }
    else if (r && x[0] === 'RA') { if (x[4] === 1) r.b = t; else if (!r.b) r.alt.push({ a: t, v: x[5] }); }
    else if (r && x[0] === 'RF' && !r.alt.length && !r.b && t[0] > r.a[0] + 1e-6) r.b = t;
  }
  for (const r of o) if (r.otros && r.b) { const L = bar(r.b[0] - .1), f = (r.alt[0]?.a || r.b)[0], sobra = a => { const q = (f - a[0]) / L; return Math.abs(q - Math.round(q)); }; if (sobra(r.a) > .01) r.a = r.otros.find(a => sobra(a) < .01) || r.a; }
  return o.filter(r => r.b && antes(r.a, r.b) < 0);
}
const corta = (l, x, y) => l.map(([a, b]) => [antes(a, x) < 0 ? x : a, antes(b, y) < 0 ? b : y]).filter(([a, b]) => antes(a, b) < 0);
/** orden en que se toca: trozos [desde, hasta) del papel. da = {fin, desde, hasta, coda}: "D.C. al Fine" y parecidos;
 *  al llegar a "hasta" (o al final) vuelve a "desde", toca sin repetir hasta "fin" y, si hay, salta a la coda */
export function orden(s, { sinRep = 0, da = null } = {}) {
  const o = [], I = [-1e9, 0], F = [1e9, 0]; let u = I;
  for (const r of s.rep) {
    if (antes(r.a, u) < 0) continue;   // repetición encimada a otra: ya se tocó
    if (antes(u, r.a) < 0) o.push([u, r.a]);
    const fc = r.alt[0]?.a || r.b, casa = v => { if (!r.alt.length) return null; const i = r.alt.findIndex(z => z.v.includes(v)), k = i < 0 ? r.alt.length - 1 : i; return [r.alt[k].a, r.alt[k + 1]?.a || r.b]; };
    for (let v = sinRep ? r.n : 1; v <= r.n; v++) { if (antes(r.a, fc) < 0) o.push([r.a, fc]); const c = casa(v); if (c && antes(c[0], c[1]) < 0) o.push(c); }
    u = r.b;
  }
  o.push([u, F]); if (!da) return o;
  const una = orden(s, { sinRep: 1 }), en = x => [x, 0];
  return [...corta(o, I, da.hasta ? en(da.hasta) : F), ...corta(una, da.desde ? [da.desde, 0] : I, en(da.fin)), ...(da.coda ? corta(una, en(da.coda), F) : [])];
}
/** la partitura ya tocada de corrido: mismas claves que vol(), con t corrido, L = [inicio de compás, numerador, denominador].
 *  Muchas partituras escriben entero el último compás de una parte y además la anacrusa: al volver sobraría un tiempo.
 *  Aquí se recorta (o se completa) para que el compás no se corra en las costuras. */
export function corrida(s, op) {
  const fin = Math.max(...s.N.map(n => n.m + Math.max(0, n.d)), s.L.at(-1) || 0), r = { ...s, N: [], I: [], L: [], tr: [] }; let off = 0;
  const met = t => { let m = [0, 4, 4]; for (const x of s.M) if (x[0] <= t + 1e-6) m = x; return m; }, bar = t => { const m = met(t); return m[1] * 4 / m[2]; };
  const sig = t => s.L.find(x => x > t + 1e-3), ant = t => s.L.findLast(x => x < t - 1e-3);
  const cojo = s.L.filter((x, k, T) => k && T[k + 1] && Math.abs(x - T[k - 1] - bar(x)) < .01 && T[k + 1] - x < bar(x) - .01), O = orden(s, op).flatMap(([a, b]) => { const c = cojo.filter(x => x > a[0] + .01 && x < b[0] - .01).map(x => [x, 0]), l = [a, ...c, b]; return l.slice(1).map((y, i) => [l[i], y]); }).map(([a, b]) => [Math.max(0, a[0]), Math.min(b[0], fin), a, b]).filter(([A, Z]) => Z >= A);
  const casa = (Z, A) => s.rep.some(r => r.alt.slice(1).some(z => Math.abs(z.a[0] - A) < 1e-3) && Math.abs(r.alt[0].a[0] - Z) < 1e-3);   // de la parte común a la 2.ª casilla: mismo lugar del compás
  const costura = (Z, A) => { // cuánto quitar (+) o esperar (-) entre el final Z de un trozo y el principio A del siguiente
    const L = bar(A), sg = sig(A), an = ant(Z); if (casa(Z, A) || sg === undefined || Math.abs(bar(Z - .1) - L) > .01) return 0;
    if (Math.abs(Z - A) < 1e-3) { const q = sg - A, an0 = an ?? 0; return q < L - .01 && Math.abs(Z - an0 - L) < .01 && !s.N.some(n => n.m < Z - 1e-3 && n.m > Z - q - 1e-3) ? q : 0; }
    const ini = L - (sg - A), f = an === undefined ? Z + L - (s.L[0] || 0) : Z - an; if (ini < -.01 || f > L + .01) return 0;
    const d = ((f - ini) % L + L) % L; return d < .01 || d > L - .01 ? 0 : d <= L / 2 + .01 ? d : d - L;
  };
  O.forEach(([A, Z, a, b], k) => {
    let c = O[k + 1] ? costura(Z, O[k + 1][0]) : 0; const sg = O[k + 1];
    // si la casilla trae sus propias notas hasta el final, esas hacen de anacrusa y se salta la del principio
    if (c > 0 && s.rep.some(r => r.alt.some((z, i) => Math.abs((r.alt[i + 1]?.a || r.b)[0] - Z) < 1e-3)) && Math.abs(sig(sg[0]) - sg[0] - c) < .01 && s.N.some(n => n.m > Z - c - 1e-3 && n.m < Z - 1e-3)) { sg[0] += c; sg[2] = [sg[0], 0]; (r.cost ||= []).push([Z, sg[0], 'salta']); c = 0; }
    const z = c > 0 && Z - c > A ? Z - c : Z, q = off - A, lim = z < Z ? [z, 0] : b, den = m => antes(m, a) >= 0 && antes(m, lim) < 0;
    for (const n of s.N) if (den([n.m, n.g])) r.N.push({ ...n, t: n.m + q + n.g, d: z < Z ? Math.min(n.d, z - n.m - n.g) : n.d, h: { ...n.h } });
    for (const [t, v] of s.I) if (den([t, 0])) r.I.push([t + q, v]);
    const c2 = k && casa(O[k - 1][1], A) && s.L.includes(O[k - 1][1]) && s.L.some(x => Math.abs(x - A - bar(A)) < .01) ? A + bar(A) - .01 : 0; if (c2) { const m = met(A); r.L.push([off, m[1], m[2]]); }
    for (const t of s.L) if (den([t, 0]) && t >= c2) { const m = met(t); if (r.L.length && Math.abs(r.L.at(-1)[0] - t - q) < 1e-3) r.L.pop(); r.L.push([t + q, m[1], m[2]]); }
    r.tr.push([A, z, off]); off += z - A - Math.min(0, c); if (c) (r.cost ||= []).push([Z, O[k + 1][0], c]);
  });
  // la anacrusa de una parte completa el último compás de la anterior: es un solo compás
  r.L = r.L.filter((l, k, T) => { const p = T[k - 1], n = T[k + 1], L = l[1] * 4 / l[2]; return !(p && n && p[1] === l[1] && p[2] === l[2] && l[0] - p[0] < L - .01 && n[0] - l[0] < L - .01 && Math.abs(n[0] - p[0] - L) < .01); });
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
      if (e && Math.abs(e.t - n.t) < .001) { (e.vs ||= [e.v]).push(n.v); if (n.d > e.d) { e.d = n.d; e.v = n.v; e.h.L ||= n.h.L; } e.h.F ??= n.h.F; e.h.S ??= n.h.S; continue; }   // dos voces en la misma nota
      n.t1 = n.t; viva.set(n.p, n); r.push(n);
    }
    // la guitarra se escribe una octava arriba: si la clave no lo dice y nada baja del mi grave escrito, se baja
    const lo = Math.min(...r.map(n => n.p)), esc = r[0].ct === 0 && lo >= 48 ? -12 : 0; for (const n of r) n.p += esc; a.n = r; a.esc = esc;
  }
  return q;
}
