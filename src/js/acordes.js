// Acordes: formas para la mano, reconocer qué acorde suena en cada compás y patrones de rasgueo.
import { ESTANDAR } from './digitacion.js';
export const NOM = { es: ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'], en: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] };
const RAIZ = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], dim: [0, 3, 6], 5: [0, 7], sus2: [0, 2, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 2], 9: [0, 4, 7, 10, 2], maj9: [0, 4, 7, 11, 2], m9: [0, 3, 7, 10, 2], 13: [0, 4, 7, 10, 9], '7sus4': [0, 5, 7, 10], '7b9': [0, 4, 7, 10, 1], '7#9': [0, 4, 7, 10, 3], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], mmaj7: [0, 3, 7, 11], aug: [0, 4, 8] };
/** otras maneras de escribir lo mismo; las que no están se quedan con lo más parecido que sí se sabe tocar */
const ALIAS = { maj: '', M: '', M7: 'maj7', ma7: 'maj7', Maj7: 'maj7', maj13: 'maj9', M9: 'maj9', min: 'm', '-': 'm', min7: 'm7', '-7': 'm7', m11: 'm7', m13: 'm7', 'm(maj7)': 'mmaj7', mM7: 'mmaj7', 'm7(b5)': 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5', '°': 'dim', '°7': 'dim7', '+': 'aug', sus: 'sus4', '7sus': '7sus4', '9sus4': '7sus4', 11: '7sus4', '(add9)': 'add9', '7(b9)': '7b9', '7(#9)': '7#9' };
const SUF = [...Object.keys(TIPOS), ...Object.keys(ALIAS)].sort((a, b) => b.length - a.length), CLARO = { mmaj7: 'm(maj7)', m7b5: 'm7♭5', '7b9': '7♭9', '7#9': '7♯9' };
/** "F#m7" -> {r: 6, q: 'm7'} */
export function lee(n) { const m = /^([A-G][#b]?)([^/]*)/.exec(n || ''); if (!m) return null; const s = SUF.find(x => m[2].startsWith(x)); return { r: RAIZ[m[1]], q: s in ALIAS ? ALIAS[s] : s }; }
/** sufijo como se lee en pantalla */
export const sufijo = q => CLARO[q] ?? q;
export const nombre = (n, l = 'es') => { const a = lee(n); return a ? NOM[l][a.r] + sufijo(a.q) : ''; };
export const clases = n => { const a = lee(n); return a ? TIPOS[a.q].map(x => (x + a.r) % 12) : []; };
export const cifra = (r, q) => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][r] + q;
// trastes de la sexta a la primera (x = no se toca) y dedo de cada cuerda
const F = {
  C: ['x32010', '032010'], D: ['xx0232', '000132'], E: ['022100', '023100'], F: ['133211', '134211'], G: ['320003', '210003'], A: ['x02220', '001230'], B: ['x24442', '012341'], Dm: ['xx0231', '000231'], Em: ['022000', '023000'], Am: ['x02210', '002310'], Bm: ['x24432', '013421'], Fm: ['133111', '134111'], Gm: ['355333', '134111'], Cm: ['x35543', '013421'],
  C7: ['x32310', '032410'], D7: ['xx0212', '000213'], E7: ['020100', '020100'], F7: ['131211', '131211'], G7: ['320001', '320001'], A7: ['x02020', '002030'], B7: ['x21202', '021304'], Em7: ['022030', '023040'], Am7: ['x02010', '002010'], Dm7: ['xx0211', '000211'], Cmaj7: ['x32000', '032000'], Fmaj7: ['xx3210', '003210'], Gmaj7: ['320002', '310002'], Dmaj7: ['xx0222', '000111'], Amaj7: ['x02120', '002130'],
  Dsus4: ['xx0233', '000134'], Asus4: ['x02230', '001240'], Esus4: ['022200', '023400'], E5: ['022xxx', '013000'], A5: ['x022xx', '001300'], D5: ['xx023x', '000130'],
};
F.B[1] = '013331';
const EASY = { F: ['xx3211', '003211'], Bm: ['xx4432', '003421'], Fm: ['xx3111', '003111'], Gm: ['xx5333', '003111'], B: ['xx4442', '003331'], Bb: ['xx3331', '003331'], Cm: ['xx5543', '003421'], 'F#m': ['xx4222', '003111'], 'F#': ['xx4322', '003211'] };
const E6 = { '': [[0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1]], m: [[0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1]], 7: [[0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1]], m7: [[0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1]], sus4: [[0, 2, 2, 2, 0, 0], [1, 2, 3, 4, 1, 1]], 5: [[0, 2, 2, -1, -1, -1], [1, 3, 4, 0, 0, 0]] };
const A5 = { '': [[-1, 0, 2, 2, 2, 0], [0, 1, 3, 3, 3, 1]], m: [[-1, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1]], 7: [[-1, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1]], m7: [[-1, 0, 2, 0, 1, 0], [0, 1, 3, 1, 2, 1]], maj7: [[-1, 0, 2, 1, 2, 0], [0, 1, 3, 2, 4, 1]], sus4: [[-1, 0, 2, 2, 3, 0], [0, 1, 2, 3, 4, 1]], dim: [[-1, 0, 1, 2, 1, -1], [0, 1, 2, 4, 3, 0]], sus2: [[-1, 0, 2, 2, 0, 0], [0, 1, 3, 4, 1, 1]], 5: [[-1, 0, 2, 2, -1, -1], [0, 1, 3, 4, 0, 0]] };
// formas de jazz de 3 o 4 cuerdas que se recorren por el diapasón: trastes contados desde la fundamental (x = no se toca) y dedos; J6 la lleva en la sexta cuerda y J5 en la quinta
const x = null, J6 = { maj7: [[0, x, 1, 1, 0, x], '103420'], 7: [[0, x, 0, 1, 0, x], '203410'], m7: [[0, x, 0, 0, 0, x], '203330'], m7b5: [[0, x, 0, 0, -1, x], '203410'], 6: [[0, x, -1, 1, 0, x], '201430'], m6: [[0, x, -1, 0, 0, x], '201340'], dim7: [[0, x, -1, 0, -1, x], '201310'], 9: [[0, -1, 0, -1, x, x], '213100'], maj9: [[0, -1, 1, -1, x, x], '214100'], m9: [[0, -2, 0, -1, x, x], '314200'], 13: [[0, x, 0, 1, 2, x], '102340'], '7sus4': [[0, x, 0, 2, 0, x], '101310'], '7b9': [[0, -1, 0, -2, x, x], '324100'], '7#9': [[0, -1, 0, 0, x, x], '213400'], mmaj7: [[0, x, 1, 0, 0, x], '102110'], aug: [[0, x, 2, 1, 1, x], '104230'], add9: [[0, -1, x, -1, 0, x], '310240'], dim: [[0, x, 2, 0, -1, x], '204310'] };
const J5 = { maj7: [[x, 0, 2, 1, 2, x], '013240'], 7: [[x, 0, 2, 0, 2, x], '013140'], m7: [[x, 0, 2, 0, 1, x], '013120'], m7b5: [[x, 0, 1, 0, 1, x], '013240'], 6: [[x, 0, -1, -1, -2, x], '042310'], m6: [[x, 0, -2, -1, -2, x], '031210'], dim7: [[x, 0, 1, -1, 1, x], '023140'], 9: [[x, 0, -1, 0, 0, x], '021330'], maj9: [[x, 0, -1, 1, 0, x], '021430'], m9: [[x, 0, -2, 0, 0, x], '021340'], 13: [[x, 0, x, 0, 2, 2], '010134'], '7sus4': [[x, 0, 2, 0, 3, x], '013140'], '7b9': [[x, 0, -1, 0, -1, x], '021310'], '7#9': [[x, 0, -1, 0, 1, x], '021340'], mmaj7: [[x, 0, 2, 1, 1, x], '014230'], aug: [[x, 0, -1, -2, -2, x], '032110'], add9: [[x, 0, -1, x, 0, 0], '021034'] };
/** la forma de jazz más cerca de la cejuela, o null si ese acorde no tiene */
export function jazz(n) {
  const a = lee(n), o = []; if (!a) return null; for (const [J, c] of [[J6, 4], [J5, 9]]) { const j = J[a.q]; if (!j) continue; let r = (a.r - c + 12) % 12; const mn = Math.min(...j[0].filter(v => v !== x)); while (r + mn < 1) r += 12; o.push({ f: j[0].map(v => v === x ? -1 : v + r), g: [...j[1]].map(Number) }); }
  for (let i = o.length; i--;) if (Math.max(...o[i].f) > 11) o.splice(i, 1);
  if (!o.length) return null; o.sort((p, q) => Math.max(...p.f) - Math.max(...q.f)); const s = o[0]; s.n = cifra(a.r, a.q); s.p = s.f.map((v, i) => v < 0 ? 0 : ESTANDAR[i] + v); return s;
}
/** formas sueltas que se arman con cuerdas al aire */
const ABIERTOS = { Cadd9: ['x32030', '021030'], Gadd9: ['3x0203', '200103'], Dadd9: ['x54230', '043120'], Fsus2: ['xx3013', '003014'], Gsus2: ['3x0233', '200134'], Esus2: ['024400', '013400'], Absus2: ['xx1344', '001234'], Emaj7: ['021100', '031200'], Ddim: ['xx0131', '000132'], Fdim: ['xx3101', '003102'], Edim: ['0120xx', '012000'], Adim: ['x0121x', '001320'], Ammaj7: ['x02110', '003120'], Aaug: ['x03221', '004231'], Gaug: ['321003', '321004'], Dsus2: ['xx0230', '000130'], Asus2: ['x02200', '002300'], G6: ['320000', '210000'], E6: ['022120', '023140'], A6: ['x02222', '001111'], D6: ['xx0202', '000203'], C6: ['x32210', '042310'], Em6: ['022020', '012030'], Am6: ['x02212', '002314'], Dm6: ['xx0201', '000201'], A9: ['x02423', '001423'], E9: ['020102', '020103'], E7sus4: ['020200', '020300'], A7sus4: ['x02030', '001030'], D7sus4: ['xx0213', '000214'], Bdim7: ['x2313x', '023140'], Ddim7: ['xx0101', '000102'], Eaug: ['xx2110', '003210'], Caug: ['x32110', '032110'] };
const hazlo = ([f, g]) => ({ f: [...f].map(c => c === 'x' ? -1 : +c), g: [...g].map(Number) });
/** forma para la mano: {f: trastes de 6ª a 1ª (-1 = no), g: dedos}. facil: versión de 4 cuerdas si existe */
export function forma(n, facil = false, afin = ESTANDAR) {
  const a = lee(n); if (!a) return null; const c = cifra(a.r, a.q), rara = afin[0] - afin[1] !== -5; let s = null;
  if (facil && EASY[c]) s = hazlo(EASY[c]); else if (F[c] || ABIERTOS[c]) s = hazlo(F[c] || ABIERTOS[c]); else if (!E6[a.q] && !A5[a.q]) s = jazz(n);
  if (!s) { const e = (a.r - 4 + 12) % 12, b = (a.r - 9 + 12) % 12, T = E6[a.q] && (e <= b || !A5[a.q]) ? [E6[a.q], e] : [A5[a.q] || A5[''], b]; let [[f, g], k] = T; if (!k) k = 12; s = { f: f.map(x => x < 0 ? -1 : x + k), g: [...g] }; const j = Math.max(...s.f) > 9 && jazz(n); if (j && Math.max(...j.f) < Math.max(...s.f)) s = j; }
  if (rara && s.f[0] >= 0) { if ((c === 'D' || c === 'Dm' || c === 'D7' || c === 'D5') && s.f[0] < 0) s.f[0] = 0; else { const p = s.f[0] + 2; if (p <= Math.max(4, ...s.f)) s.f[0] = p; else { s.f[0] = -1; s.g[0] = 0; } if (s.f[0] >= 0 && !s.g[0]) s.g[0] = 4; if (new Set(s.g.filter(x => x > 1)).size < s.g.filter(x => x > 1).length || s.f[0] > 0) { s.f[0] = -1; s.g[0] = 0; } } }
  else if (rara && /^D(m|7|5)?$/.test(c)) s.f[0] = s.f[1] = 0;
  s.n = c; s.p = s.f.map((x, i) => x < 0 ? 0 : afin[i] + x); return s;
}
/** qué acorde acompaña mejor a cada trozo. notas: [{t,d,p}], cortes: [t0,t1,...]. Devuelve [{t, d, n}] */
export function detecta(notas, cortes, simples = true) {
  const Q = simples ? ['', 'm', '7'] : ['', 'm', '7', 'm7', 'maj7', 'dim'], L = notas.map(n => n).sort((a, b) => a.t - b.t), op = []; for (let r = 0; r < 12; r++) for (const q of Q) op.push({ r, q, c: new Set(TIPOS[q].map(x => (x + r) % 12)) });
  const tot = Array(12).fill(0); for (const n of L) tot[n.p % 12] += Math.min(n.d, 2); const facil = new Set(['C', 'D', 'E', 'F', 'G', 'A', 'Am', 'Em', 'Dm', 'E7', 'A7', 'D7', 'G7', 'B7', 'Bm', 'C7']);
  const P = cortes.slice(0, -1).map((a, i) => { const b = cortes[i + 1], h = Array(12).fill(0); let bajo = null; for (const n of L) { const s = Math.min(b, n.t + n.d) - Math.max(a, n.t); if (s > .02) { h[n.p % 12] += Math.min(s, 1.5) * (n.p < 52 ? 1.5 : 1) * (Math.abs(n.t - a) < .05 ? 1.4 : 1); if (Math.abs(n.t - a) < .3 && (!bajo || n.p < bajo.p)) bajo = n; } } const s = h.reduce((x, y) => x + y, 0) || 1; return { a, b, vac: s === 1 && !h.some(x => x), e: op.map(o => { let v = 0; for (let k = 0; k < 12; k++) v += o.c.has(k) ? h[k] : -h[k] * .8; v /= s; const w = [...o.c].filter(k => !h[k]).length; v -= w * .12; if (bajo && bajo.p % 12 === o.r) v += .28; if (o.q === '7') v -= .1; if (o.q === 'm7' || o.q === 'maj7') v -= .16; if (facil.has(cifra(o.r, o.q))) v += .08; return v; }) }; });
  // camino que cambia poco de acorde
  let V = null; const de = []; for (const p of P) { if (!V) { V = p.e.slice(); de.push(null); continue; } let m = 0; for (let i = 1; i < V.length; i++) if (V[i] > V[m]) m = i; const u = [], n = p.e.map((e, i) => { const q = V[i] >= V[m] - .16; u.push(q ? i : m); return e + (q ? V[i] : V[m] - .16); }); de.push(u); V = n; }
  if (!V) return []; let i = V.indexOf(Math.max(...V)); const r = []; for (let k = P.length - 1; k >= 0; k--) { r.unshift({ t: P[k].a, d: P[k].b - P[k].a, n: cifra(op[i].r, op[i].q) }); if (de[k]) i = de[k][i]; } return r;
}
// rasgueos por compás, en negras: [cuándo, 1 abajo | -1 arriba]
export const RAS = {
  '4/4': [[[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 1], [1, 1], [1.5, -1], [2.5, -1], [3, 1], [3.5, -1]]], '3/4': [[[0, 1], [1, 1], [2, 1]], [[0, 1], [1, 1], [1.5, -1], [2, 1], [2.5, -1]]], '2/4': [[[0, 1], [1, 1]], [[0, 1], [1, 1], [1.5, -1]]],
  '6/8': [[[0, 1], [1.5, 1]], [[0, 1], [1, -1], [1.5, 1], [2.5, -1]]], '3/8': [[[0, 1]], [[0, 1], [.5, 1], [1, -1]]],
};
export function rasgueo(sig, largo, cual) { const k = sig.join('/'); if (RAS[k] && Math.abs(largo - sig[0] * 4 / sig[1]) < .01) return RAS[k][cual]; const o = []; for (let t = 0; t < largo - .01; t += k.endsWith('/8') && sig[0] % 3 === 0 ? 1.5 : 1) o.push([t, 1]); return o; }
