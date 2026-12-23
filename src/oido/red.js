// La red de tools/oido/red.py corriendo en el navegador, cuadro por cuadro (cada 16 ms) y sin librerías.
import { NS, B0, P0, NP } from './rasgos.js'; import { CAPA } from './capa.js';
const ARM = [0, 12, 19, 24, 28, 31, 34, 36, 38, 40, -12, -19], ARM2 = [0, 12, 19, 24, 28, 31], ARMR = [0, 12, 19, 24, -12], SALTOS = [-24, -19, -16, -12, -7, -5, -4, 4, 5, 7, 12, 16, 19, 24], NG = SALTOS.length;
/** y = relu(W x + b) para las 53 notas; W: [sal][ent] */
function capaJS(W, b, ne, ns, x, y, suma) {
  for (let p = 0; p < NP; p++) {
    const xo = p * ne, yo = p * ns;
    for (let j = 0, w = 0; j < ns; j++) {
      let s = b[j], i = 0; for (; i + 3 < ne; i += 4, w += 4) s += W[w] * x[xo + i] + W[w + 1] * x[xo + i + 1] + W[w + 2] * x[xo + i + 2] + W[w + 3] * x[xo + i + 3];
      for (; i < ne; i++, w++) s += W[w] * x[xo + i]; if (s < 0) s = 0; if (suma) y[yo + j] += s; else y[yo + j] = s;
    }
  }
}
/** memoria compartida con WebAssembly: ahí viven pesos y cuadros, y la misma cuenta sale varias veces más rápido. Sin SIMD (iPhone con iOS 16.3 o anterior) se usa capaJS */
function taller() {
  const mem = new WebAssembly.Memory({ initial: 24 }); let o = 65536 * 2, f = null; try { const b = atob(CAPA), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); f = new WebAssembly.Instance(new WebAssembly.Module(u), { env: { memory: mem } }).exports.capa; } catch { }
  return { arr: n => { const a = new Float32Array(mem.buffer, o, n); o = (o + n * 4 + 15) & ~15; return a; }, capa: f ? (W, b, ne, ns, x, y, s) => f(W.byteOffset, b.byteOffset, ne, ns, x.byteOffset, y.byteOffset, s ? 1 : 0) : capaJS, rapida: !!f };
}
export class Red {
  /** buf: pesos en float16 con cabecera JSON (ver tools/oido/exporta.py) */
  constructor(buf, sinWasm) {
    const { arr, capa, rapida } = taller(); this.capa = sinWasm ? capaJS : capa; this.rapida = rapida && !sinWasm;
    const dv = new DataView(buf), n = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n; const w = this.w = {};
    for (const [k, m] of h.capas) { const a = arr(m); for (let i = 0; i < m; i++, o += 2) { const u = dv.getUint16(o, true), e = u >> 10 & 31, f = u & 1023; a[i] = (u >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); } w[k] = a; }
    this.temp = h.temp || 1; this.norma = h.norma || 1; const c = this.c = 32, e = this.e = 40, b = this.b = 12;
    this.ix = []; for (let p = P0; p < P0 + NP; p++) { for (const a of ARM) for (let j = 0; j < 3; j++) { const k = 3 * (p + a - B0) + j; this.ix.push(k >= 0 && k < NS * 3 ? k : -1); } for (const a of ARM2) { const k = p + a - B0; this.ix.push(k >= 0 && k < NS ? NS * 3 + k : -1); } for (const a of ARMR) { const k = p + a - B0; this.ix.push(k >= 0 && k < NS ? NS * 4 + k : -1); } }
    this.ne = ARM.length * 3 + ARM2.length + ARMR.length; this.x0 = arr(NP * (this.ne + 1)); this.h0 = [0, 1, 2].map(() => arr(NP * e)); this.i0 = 0;
    this.x1 = arr(NP * e * 9); this.y1 = arr(NP * c); this.r = arr(NP * b); this.m1 = arr(NP * (c * 2 + b * NG)); this.y = arr(NP * c); this.m2 = arr(NP * (c + b * NG)); this.z = arr(NP * c);
    this.T = [1, 2, 4, 8].map(d => ({ d, h: Array.from({ length: 2 * d + 1 }, () => arr(NP * c)), i: 0, x: arr(NP * c * 3) })); this.out = arr(NP);
  }
  salta(x, W, b, m, o0, an) { this.capa(W, b, this.c, this.b, x, this.r); const B = this.b, r = this.r; for (let p = 0; p < NP; p++) for (let g = 0; g < NG; g++) { const q = p + SALTOS[g], o = p * an + o0, ok = q >= 0 && q < NP; for (let j = 0; j < B; j++) m[o + j * NG + g] = ok ? r[q * B + j] : 0; } }
  /** X: rasgos del cuadro. Devuelve la probabilidad de que cada nota (Do2..Mi6) acabe de sonar */
  paso(X) {
    const { w, c, e, b, ne, x0, ix, capa } = this;
    for (let p = 0, k = 0; p < NP; p++) { const o = p * (ne + 1); for (let i = 0; i < ne; i++, k++) { const j = ix[k]; x0[o + i] = j < 0 ? 0 : X[j]; } x0[o + ne] = (p - 26) / 26; }
    this.i0 = (this.i0 + 1) % 3; capa(w['a.weight'], w['a.bias'], ne + 1, e, x0, this.h0[this.i0]);
    // convolución 3x3: pesos [c][e][t][p]; se arma la entrada como [e][t][p]
    const x1 = this.x1, H = [this.h0[(this.i0 + 1) % 3], this.h0[(this.i0 + 2) % 3], this.h0[this.i0]];
    for (let p = 0; p < NP; p++) { const o = p * e * 9; for (let t = 0; t < 3; t++) for (let k = 0; k < 3; k++) { const q = p + k - 1, h = H[t], ok = q >= 0 && q < NP; for (let j = 0; j < e; j++) x1[o + j * 9 + t * 3 + k] = ok ? h[q * e + j] : 0; } }
    capa(w['b1.weight'], w['b1.bias'], e * 9, c, x1, this.y1);
    const n1 = c * 2 + b * NG, m1 = this.m1, y1 = this.y1; for (let j = 0; j < c; j++) { let s = 0; for (let p = 0; p < NP; p++) s += y1[p * c + j]; s /= NP; for (let p = 0; p < NP; p++) { m1[p * n1 + j] = y1[p * c + j]; m1[p * n1 + c + j] = s; } }
    this.salta(y1, w['r1.weight'], w['r1.bias'], m1, c * 2, n1); const y = this.y; capa(w['m1.weight'], w['m1.bias'], n1, c, m1, y);
    for (let l = 0; l < 4; l++) { const T = this.T[l], n = T.h.length; T.i = (T.i + 1) % n; T.h[T.i].set(y); const a = T.h[(T.i + 1) % n], q = T.h[(T.i + 1 + T.d) % n], x = T.x; for (let i = 0, k = 0; i < NP * c; i++, k += 3) { x[k] = a[i]; x[k + 1] = q[i]; x[k + 2] = y[i]; } capa(w[`t.${l}.weight`], w[`t.${l}.bias`], c * 3, c, x, y, true); }
    const n2 = c + b * NG, m2 = this.m2; for (let p = 0; p < NP; p++) for (let j = 0; j < c; j++) m2[p * n2 + j] = y[p * c + j]; this.salta(y, w['r2.weight'], w['r2.bias'], m2, c, n2); capa(w['m2.weight'], w['m2.bias'], n2, c, m2, y, true);
    const O = w['o.weight'], ob = w['o.bias'][0]; for (let p = 0; p < NP; p++) { let s = ob; for (let j = 0; j < c; j++) s += O[j] * y[p * c + j]; this.out[p] = 1 / (1 + Math.exp(-s * this.temp)); }
    return this.out;
  }
}
