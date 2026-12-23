// Afinador: qué nota suena y qué tan afinada está (McLeod, con autocorrelación por FFT). Ventana de 128 ms a 16 kHz.
import { FFT, SR } from './rasgos.js';
const N = 2048;
export class Tono {
  constructor() { this.f = new FFT(N * 2); this.x = new Float32Array(N); this.k = 0; }
  mete(b) { this.x.copyWithin(0, b.length); this.x.set(b, N - b.length); }
  /** {hz, claro 0..1, vol} o null */
  mide(lo = 55, hi = 700) {
    const { f, x } = this; let e = 0, dc = 0; for (const v of x) dc += v; dc /= N; const y = new Float32Array(N); let z = 0; const a = Math.exp(-2 * Math.PI * 1400 / SR);
    for (let i = 0; i < N; i++) { z = z * a + (x[i] - dc) * (1 - a); y[i] = z; e += z * z; } if (e / N < 2e-8) return null;
    f.carga(y); f.go(); const p = new Float32Array(N * 2); for (let i = 0; i < p.length; i++) p[i] = f.re[i] ** 2 + f.im[i] ** 2; f.carga(p); f.go();
    const r = new Float32Array(N); let m = 2 * e; const T = Math.min(N - 400, Math.ceil(SR / lo) + 2); for (let t = 0; t <= T; t++) { r[t] = m > 1e-12 ? 2 * f.re[t] / (N * 2) / m : 0; m -= y[t] ** 2 + y[N - 1 - t] ** 2; }
    let t = 1; while (t < T && r[t] > 0) t++; const picos = []; let mx = 0; for (; t < T; t++) if (r[t] > 0 && r[t] >= r[t - 1] && r[t] > r[t + 1]) { picos.push(t); mx = Math.max(mx, r[t]); }
    if (mx < .5) return null; for (const q of picos) if (r[q] > mx * .9 && q > SR / hi) { const A = r[q - 1], B = r[q], C = r[q + 1], d = (A - C) / (2 * (A - 2 * B + C) || 1); return { hz: SR / (q + d), claro: B, vol: Math.sqrt(e / N) }; }
    return null;
  }
}
