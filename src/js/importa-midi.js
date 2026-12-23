// MIDI (.mid) -> pieza. Lee formato 0 y 1, mapa de tempo, compases y nombres; aparta la batería (canal 10).
import { ritmo } from './importa-ritmo.js'; import { LARGO } from './importa-pieza.js';
const txt = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } };
export function midi(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), id = o => String.fromCharCode(...b.subarray(o, o + 4)); let o = 0; if (id(0) === 'RIFF') { o = 12; while (o < b.length && id(o) !== 'MThd') o++; } if (id(o) !== 'MThd') throw Error('no es MIDI');
  const fmt = v.getUint16(o + 8), dv = v.getInt16(o + 12), fijo = dv < 0, div = fijo ? -(dv >> 8) * (dv & 255) / 2 : dv || 480; o += 8 + v.getUint32(o + 4); const tem = [], com = [], G = new Map(); let fin = 0, k = 0;
  for (; o + 8 <= b.length; k++) {
    const largo = v.getUint32(o + 4), z = Math.min(b.length, o + 8 + largo), es = id(o) === 'MTrk'; o += 8; if (!es) { o = z; k--; continue; }
    let t = 0, ult = 0, nom = ''; const prog = Array(16).fill(0), abre = new Map(), num = () => { let n = 0, x; do { x = b[o++]; n = n * 128 + (x & 127); } while (x & 128 && o < z); return n; };
    const cierra = (c, p) => { const l = abre.get(c * 128 + p); if (l?.length) { const x = l.shift(); x.d = Math.max(1, t - x.t); fin = Math.max(fin, t); } };
    while (o < z) {
      t += num(); if (o >= z) break; const st = b[o] & 128 ? b[o++] : ult; if (st < 240) ult = st;
      if (st === 255) { const q = b[o++], n = num(), x = b.subarray(o, o + n); o += n; if (q === 81 && n > 2 && !fijo) tem.push([t / div, 6e7 / (x[0] << 16 | x[1] << 8 | x[2])]); else if (q === 88 && n > 1 && x[0]) com.push([t / div, [x[0], 1 << x[1]]]); else if (q === 3 && !nom) nom = txt(x).replace(/\0/g, '').trim(); else if (q === 47) break; continue; }
      if (st === 240 || st === 247) { o += num(); continue; } if (!st || st > 240) { o++; continue; }
      const q = st >> 4, c = st & 15, p = b[o++]; if (q === 12) prog[c] = p; else if (q !== 13) { const w = b[o++]; if (q === 9 && w) {
        const g = `${k}|${c}`; if (!G.has(g)) G.set(g, { k, c, prog: prog[c], n: [] }); const x = { t, d: 1, p, v: w }; G.get(g).n.push(x); const l = abre.get(c * 128 + p); l ? l.push(x) : abre.set(c * 128 + p, [x]);
      } else if (q === 8 || q === 9) cierra(c, p); }
    }
    for (const [q] of abre) while (abre.get(q).length) cierra(q >> 7, q & 127); for (const g of G.values()) if (g.k === k) g.nom = nom; o = z;
  }
  // una parte por pista e instrumento (una guitarra puede venir repartida en varios canales); en formato 0, una por canal
  const J = new Map(); for (const g of G.values()) { if (g.c === 9) continue; const q = fmt ? `${g.k}|${g.prog}` : g.c, u = J.get(q); if (u) u.n.push(...g.n); else J.set(q, { nom: fmt ? g.nom : '', prog: g.prog, n: g.n }); }
  const T = [...J.values()]; for (const g of T) for (const x of g.n) { x.t /= div; x.d /= div; } tem.sort((a, b) => a[0] - b[0]); com.sort((a, b) => a[0] - b[0]); const todo = T.flatMap(g => g.n);
  if (!(fin / div < LARGO)) throw Error('demasiado largo: archivo dañado');
  const pis = T.map(g => ({ nombre: g.nom, fam: g.prog >> 3, nivel: g.prog >> 3 === 3 ? 2 : 0, afin: null, capo: 0, n: g.n }));
  // ¿escrito en rejilla o tocado a mano? Lo tocado a mano necesita que alguien encuentre el pulso
  const lejos = t => Math.min(...[8, 12].map(q => Math.abs(t * q - Math.round(t * q)) / q)), firme = todo.filter(x => lejos(x.t) < .012).length / (todo.length || 1) > .8;
  if (!firme && todo.length > 8) { const seg = segundos(tem), R = ritmo(todo.map(x => ({ t: seg(x.t), p: x.p, x: x.v / 127 }))); for (const g of pis) g.n = g.n.map(x => { const a = R.pone(seg(x.t)); return { ...x, t: a, d: Math.max(.1, R.lleva(seg(x.t + x.d)) - a) }; }); return enCompases(pis, R.sig, R.B, [[0, R.bpm]]); }
  for (const x of todo) { const a = x.t, q = [8, 12].map(q => Math.round(a * q) / q).sort((m, n) => Math.abs(m - a) - Math.abs(n - a))[0]; if (Math.abs(q - a) < .03) x.t = q; }
  const B = [0]; let sig = [4, 4], i = 0; if (com[0]?.[0] < .01) sig = com[i++][1]; const sigs = [], T1 = fin / div; while (B.at(-1) < T1 - .01 && B.length < 6000) { let z = B.at(-1) + sig[0] * 4 / sig[1]; sigs.push(sig); while (i < com.length && com[i][0] < z - .01) { if (com[i][0] > B.at(-1) + .1) z = com[i][0]; sig = com[i++][1]; if (z === com[i - 1][0]) break; } if (i < com.length && Math.abs(com[i][0] - z) < .01) sig = com[i++][1]; B.push(z); }
  return enCompases(pis, sigs, B, tem.length ? tem : [[0, 120]]);
}
function segundos(tem) { const l = [[0, 120, 0]]; for (const [t, q] of tem) { const u = l.at(-1), s = u[2] + (t - u[0]) * 60 / u[1]; if (t <= u[0]) u[1] = q; else l.push([t, q, s]); } return t => { let u = l[0]; for (const x of l) if (x[0] <= t) u = x; else break; return u[2] + (t - u[0]) * 60 / u[1]; }; }
/** reparte notas y tempos (en negras corridas) entre los compases B */
export function enCompases(pis, sig, B, tem) {
  const donde = t => { let a = 0, b = B.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (B[m] <= t + .004) a = m; else b = m - 1; } return a; }, comp = B.slice(1).map((z, i) => ({ d: z - B[i], sig: Array.isArray(sig[0]) ? sig[i] : sig, tp: [], ac: [] }));
  for (const [t, q] of tem) { const c = donde(t); comp[c]?.tp.push([Math.max(0, t - B[c]), q]); } for (const g of pis) g.n = g.n.map(x => { const c = donde(x.t); return { c, t: Math.max(0, x.t - B[c]), d: x.d, p: x.p, s: null, f: null, g: null, gr: 0, lig: 0 }; }); return { comp, orden: comp.map((_, i) => i), pis: pis.filter(g => g.n.length) };
}
