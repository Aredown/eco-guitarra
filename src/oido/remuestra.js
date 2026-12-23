// Cambia la frecuencia de muestreo a 16 kHz (seno cardinal con ventana, tabla de fases).
import { SR } from './rasgos.js';
export class Remuestra {
  constructor(sr) {
    this.r = sr / SR; const fc = Math.min(1, SR / sr) * .92; this.M = Math.ceil(12 / fc); this.F = 128; const L = 2 * this.M; this.tab = new Float32Array((this.F + 1) * L);
    for (let q = 0; q <= this.F; q++) { let s = 0; for (let i = 0; i < L; i++) { const x = i - this.M + 1 - q / this.F, a = Math.PI * x * fc, w = Math.abs(x) >= this.M ? 0 : .5 + .5 * Math.cos(Math.PI * x / this.M); s += this.tab[q * L + i] = (a ? Math.sin(a) / a : 1) * w; } for (let i = 0; i < L; i++) this.tab[q * L + i] /= s; }
    this.buf = new Float32Array(L); this.n = L; this.pos = L / 2; this.dado = 0;
  }
  /** x: muestras nuevas; devuelve las que ya se pueden calcular a 16 kHz */
  mete(x) {
    const b = new Float32Array(this.n + x.length); b.set(this.buf.subarray(0, this.n)); b.set(x, this.n); const L = 2 * this.M, out = []; let p = this.pos;
    while (p + this.M < b.length) { const i0 = Math.floor(p), q = Math.round((p - i0) * this.F), o = i0 - this.M + 1; let s = 0; for (let i = 0, k = q * L; i < L; i++, k++) s += b[o + i] * this.tab[k]; out.push(s); p += this.r; }
    const corta = Math.max(0, Math.floor(p) - this.M); this.buf = b.slice(corta); this.n = b.length - corta; this.pos = p - corta; return Float32Array.from(out);
  }
}
