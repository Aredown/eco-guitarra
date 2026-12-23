// Quita del micrófono lo que suena por las bocinas de la propia app.
// 1) mide cuánto tarda en llegar (correlación con fase); 2) filtro de Kalman por bloques en frecuencia: aprende rápido cuando suena solo la app
//    y casi no se mueve cuando también suena la guitarra, sin tener que adivinar quién está sonando.
import { FFT, HOP, SR } from './rasgos.js';
const N = HOP * 2, K = HOP + 1, P = 12, MAXD = 1 << 14, MIND = 128, A2 = .99995 ** 2;   // MIND: menos de 8 ms no lo logra ningún aparato
const nuevo = () => Array.from({ length: P }, () => ({ re: new Float32Array(K), im: new Float32Array(K) }));
export class Eco {
  constructor() {
    this.f = new FFT(N); this.hist = new Float32Array(MAXD * 2); this.hm = new Float32Array(MAXD * 2); this.X = nuevo(); this.i = 0; this.d = -1; this.e = new Float32Array(HOP); this.y = new Float32Array(HOP); this.er = new Float32Array(K); this.ei = new Float32Array(K); this.g = 0;
    this.refE = 0; this.n = 0; this.act = 0; this.conf = 0; this.cand = -1; this.votos = 0; this.erle = 1; this.quita = 1; this.hay = false; this.limpia();
  }
  limpia() { this.W = nuevo(); this.C = Array.from({ length: P }, (_, p) => new Float32Array(K).fill(.6 * .75 ** p)); this.S = new Float32Array(K).fill(1e-3); this.Em = this.Ee = 1e-9; this.quita = 1; }
  /** retraso medido, en segundos (o null) */
  get retraso() { return this.d < 0 ? null : this.d / SR; }
  reinicia() { this.limpia(); this.d = -1; this.conf = 0; }
  /** al tiempo: deja en f.re la señal (el conjugado sirve porque el resultado es real) */
  inv(re, im) { const { f } = this, r = f.rev; for (let i = 0; i < N; i++) { const k = r[i], h = k < K; f.re[i] = h ? re[k] : re[N - k]; f.im[i] = h ? -im[k] : im[N - k]; } f.go(); for (let i = 0; i < N; i++) f.re[i] /= N; }
  /** x: micrófono, r: lo que mandó la app; bloques de 256 a 16 kHz. Deja el micrófono limpio en .e y el eco calculado en .y */
  paso(x, r) {
    const { hist, hm, f } = this; hist.copyWithin(0, HOP); hist.set(r, hist.length - HOP); hm.copyWithin(0, HOP); hm.set(x, hm.length - HOP); this.n++;
    let er = 0; for (let i = 0; i < HOP; i++) er += r[i] * r[i]; er /= HOP; this.refE = Math.max(this.refE * .97, er); if (er > 1e-7) this.act++; if (this.n % (this.d < 0 ? 32 : 96) === 0 && this.act > 24) this.busca(); if (this.n % 64 === 0) this.act >>= 1;
    if (this.d < 0 || this.refE < 1e-9) { this.e.set(x); this.y.fill(0); this.hay = false; return; }
    this.hay = true; const o = hist.length - N - Math.max(0, this.d - 48); f.carga(hist.subarray(o, o + N)); f.go(); this.i = (this.i + 1) % P; const X = this.X[this.i]; let sx = 0; for (let k = 0; k < K; k++) { X.re[k] = f.re[k]; X.im[k] = f.im[k]; sx += f.re[k] ** 2 + f.im[k] ** 2; }
    const { W, C, S, er: Er, ei: Ei } = this, yr = new Float32Array(K), yi = new Float32Array(K); for (let p = 0; p < P; p++) { const q = this.X[(this.i - p + P) % P], w = W[p]; for (let k = 0; k < K; k++) { yr[k] += q.re[k] * w.re[k] - q.im[k] * w.im[k]; yi[k] += q.re[k] * w.im[k] + q.im[k] * w.re[k]; } }
    this.inv(yr, yi); let ex = 0, es = 0; for (let i = 0; i < HOP; i++) { const y = f.re[HOP + i], e = x[i] - y; this.y[i] = y; this.e[i] = e; ex += x[i] * x[i]; es += e * e; }
    this.Em = this.Em * .9 + ex * .1 + 1e-12; this.Ee = this.Ee * .9 + es * .1 + 1e-12; this.erle = this.Em / this.Ee; if (er > 1e-7) this.quita = Math.max(this.quita * .998, this.erle);
    if (this.Ee > this.Em * 2.5) { this.limpia(); this.e.set(x); this.y.fill(0); return; }   // el filtro empeora las cosas: a empezar de nuevo
    if (sx < 1e-6) return; const m = new Float32Array(N); m.set(this.e, HOP); f.carga(m); f.go(); for (let k = 0; k < K; k++) { Er[k] = f.re[k]; Ei[k] = f.im[k]; const z = Er[k] ** 2 + Ei[k] ** 2; S[k] = Math.max(S[k] * .9 + z * .1, z); }
    const den = new Float32Array(K); for (let p = 0; p < P; p++) { const q = this.X[(this.i - p + P) % P], c = C[p]; for (let k = 0; k < K; k++) den[k] += (q.re[k] ** 2 + q.im[k] ** 2) * c[k]; } for (let k = 0; k < K; k++) den[k] = 1 / (den[k] * .5 + S[k] + 1e-9);
    for (let p = 0; p < P; p++) { const q = this.X[(this.i - p + P) % P], w = W[p], c = C[p]; for (let k = 0; k < K; k++) { const g = c[k] * den[k]; w.re[k] += g * (q.re[k] * Er[k] + q.im[k] * Ei[k]); w.im[k] += g * (q.re[k] * Ei[k] - q.im[k] * Er[k]); c[k] = A2 * Math.max(0, 1 - .5 * g * (q.re[k] ** 2 + q.im[k] ** 2)) * c[k] + (1 - A2) * (w.re[k] ** 2 + w.im[k] ** 2) + 1e-9; } }
    for (let j = 0; j < 4; j++) { this.g = (this.g + 1) % P; const w = W[this.g]; this.inv(w.re, w.im); const t = f.re.slice(); t.fill(0, HOP); f.carga(t); f.go(); for (let k = 0; k < K; k++) { w.re[k] = f.re[k]; w.im[k] = f.im[k]; } }
  }
  /** GCC-PHAT sobre los últimos dos segundos */
  busca() {
    const L = MAXD * 2, A = this.fa ||= new FFT(L), B = this.fb ||= new FFT(L); A.carga(this.hm); A.go(); B.carga(this.hist); B.go(); const re = new Float32Array(L), im = new Float32Array(L);
    for (let k = 1; k < L / 2; k++) { const fr = k * SR / L; if (fr < 180 || fr > 5000) continue; const x = A.re[k] * B.re[k] + A.im[k] * B.im[k], y = A.im[k] * B.re[k] - A.re[k] * B.im[k], m = Math.hypot(x, y) ** .85 + 1e-9; re[k] = x / m; im[k] = y / m; re[L - k] = re[k]; im[L - k] = -im[k]; }
    for (let i = 0; i < L; i++) { const j = A.rev[i]; A.re[i] = re[j]; A.im[i] = -im[j]; } A.go(); let mx = 0, at = 0, s = 0; const top = Math.floor(SR * .7); for (let i = MIND; i < top; i++) { const v = Math.abs(A.re[i]); s += v * v; if (v > mx) { mx = v; at = i; } }
    const c = mx / Math.sqrt(s / (top - MIND)); if (c < 9) return; if (Math.abs(at - this.cand) < 24) this.votos++; else { this.cand = at; this.votos = 1; } this.conf = c; if (this.d < 0) { if (this.votos >= 2 || c > 16) { this.d = at; this.limpia(); } return; }
    // ya había un retraso: solo se cambia si el filtro ya no quita nada, en el lugar viejo no queda pico y el nuevo se repite
    if (Math.abs(at - this.d) <= 60) return; let v = 0; for (let i = Math.max(0, this.d - 60); i < this.d + 60; i++) v = Math.max(v, Math.abs(A.re[i])); if (this.votos >= 4 && this.quita < 1.6 && v < mx * .5) { this.d = at; this.limpia(); }
  }
}
