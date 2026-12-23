// Quita del micrófono lo que suena por las bocinas de la propia app.
// 1) mide cuánto tarda en llegar (correlación con fase), 2) filtro adaptativo por bloques en frecuencia, uno que aprende y uno que trabaja.
import { FFT, HOP, SR } from './rasgos.js';
const N = HOP * 2, K = HOP + 1, P = 12, MAXD = 1 << 14;
const nuevo = () => Array.from({ length: P }, () => ({ re: new Float32Array(K), im: new Float32Array(K) }));
export class Eco {
  constructor() {
    this.f = new FFT(N); this.hist = new Float32Array(MAXD * 2); this.hm = new Float32Array(MAXD * 2); this.X = nuevo(); this.i = 0; this.W = nuevo(); this.S = nuevo(); this.pw = new Float32Array(K).fill(1e-6);
    this.d = -1; this.xa = new Float32Array(N); this.e = new Float32Array(HOP); this.y = new Float32Array(HOP); this.b = new Float32Array(HOP); this.er = new Float32Array(K); this.ei = new Float32Array(K); this.g = 0; this.mejor = 0; this.peor = 0; this.refE = 0; this.n = 0; this.conf = 0; this.cand = -1; this.votos = 0; this.erle = 1; this.Em = this.Ee = this.Eb = 1e-9;
    this.apaga = false;
  }
  /** retraso medido, en segundos (o null) */
  get retraso() { return this.d < 0 ? null : this.d / SR; }
  reinicia() { this.W = nuevo(); this.S = nuevo(); this.d = -1; this.conf = 0; }
  filtra(W, out) {
    const { f } = this, re = new Float32Array(K), im = new Float32Array(K);
    for (let p = 0; p < P; p++) { const X = this.X[(this.i - p + P) % P], w = W[p]; for (let k = 0; k < K; k++) { re[k] += X.re[k] * w.re[k] - X.im[k] * w.im[k]; im[k] += X.re[k] * w.im[k] + X.im[k] * w.re[k]; } }
    this.inv(re, im); for (let i = 0; i < HOP; i++) out[i] = f.re[HOP + i];
  }
  inv(re, im) { const { f } = this, r = f.rev; for (let i = 0; i < N; i++) { const k = r[i], h = k < K; f.re[i] = h ? re[k] : re[N - k]; f.im[i] = h ? -im[k] : im[N - k]; } f.go(); for (let i = 0; i < N; i++) f.re[i] /= N; }
  /** x: micrófono, r: lo que mandó la app; bloques de 256 a 16 kHz. Deja el micrófono limpio en .e y el eco calculado en .y */
  paso(x, r, aprende = true) {
    const { hist, hm } = this; hist.copyWithin(0, HOP); hist.set(r, hist.length - HOP); hm.copyWithin(0, HOP); hm.set(x, hm.length - HOP); this.n++;
    let er = 0; for (let i = 0; i < HOP; i++) er += r[i] * r[i]; this.refE = Math.max(this.refE * .97, er / HOP); if (er / HOP > 1e-7) this.act = (this.act || 0) + 1;
    if (this.n % 32 === 0 && this.act > 24) this.busca(); if (this.n % 64 === 0) this.act = (this.act || 0) >> 1;
    if (this.d < 0 || this.refE < 1e-9) { this.e.set(x); this.y.fill(0); this.hay = false; return; }
    this.hay = true; const o = hist.length - N - Math.max(0, this.d - 48), f = this.f; f.carga(hist.subarray(o, o + N)); f.go(); this.i = (this.i + 1) % P; const X = this.X[this.i]; let sx = 0;
    for (let k = 0; k < K; k++) { X.re[k] = f.re[k]; X.im[k] = f.im[k]; const p = f.re[k] ** 2 + f.im[k] ** 2; this.pw[k] = this.pw[k] * .9 + p * .1; sx += p; }
    this.filtra(this.S, this.y); this.filtra(this.W, this.b); let ex = 0, es = 0, ew = 0; for (let i = 0; i < HOP; i++) { const a = x[i] - this.y[i], b = x[i] - this.b[i]; this.e[i] = a; this.b[i] = b; ex += x[i] * x[i]; es += a * a; ew += b * b; }
    this.Em = this.Em * .9 + ex * .1 + 1e-12; this.Ee = this.Ee * .9 + es * .1 + 1e-12; this.Eb = this.Eb * .9 + ew * .1 + 1e-12;
    if (this.Eb < this.Ee * .85 && this.Eb < this.Em * .98) { if (++this.mejor >= 3) { for (let p = 0; p < P; p++) { this.S[p].re.set(this.W[p].re); this.S[p].im.set(this.W[p].im); } this.mejor = 0; this.Ee = this.Eb; } } else this.mejor = 0;
    if (this.Eb > this.Em * 1.6 || this.Eb > this.Ee * 4) { if (++this.peor >= 5) { for (let p = 0; p < P; p++) { this.W[p].re.set(this.S[p].re); this.W[p].im.set(this.S[p].im); } this.peor = 0; } } else this.peor = 0;
    if (this.Ee > this.Em * 1.5) { for (const w of this.S) { w.re.fill(0); w.im.fill(0); } this.e.set(x); }
    this.erle = this.Em / this.Ee;
    if (aprende && sx > 1e-5) {
      const m = new Float32Array(N); m.set(this.b, HOP); f.carga(m); f.go(); const Er = this.er, Ei = this.ei; let sp = 0; for (let k = 0; k < K; k++) { Er[k] = f.re[k]; Ei[k] = f.im[k]; sp += this.pw[k]; } sp = sp / K * .05 + 1e-7;
      const mu = this.Ee < this.Em * .5 ? .25 : .5;
      for (let p = 0; p < P; p++) { const Xp = this.X[(this.i - p + P) % P], w = this.W[p]; for (let k = 0; k < K; k++) { const g = mu / (this.pw[k] * P + sp * P + (Er[k] ** 2 + Ei[k] ** 2) * .5); w.re[k] += g * (Xp.re[k] * Er[k] + Xp.im[k] * Ei[k]); w.im[k] += g * (Xp.re[k] * Ei[k] - Xp.im[k] * Er[k]); } }
      for (let j = 0; j < 3; j++) { this.g = (this.g + 1) % P; const w = this.W[this.g]; this.inv(w.re, w.im); const t = f.re.slice(); t.fill(0, HOP); f.carga(t); f.go(); for (let k = 0; k < K; k++) { w.re[k] = f.re[k]; w.im[k] = f.im[k]; } }
    }
  }
  /** GCC-PHAT sobre el último segundo */
  busca() {
    const L = MAXD * 2; const A = this.fa || (this.fa = new FFT(L)), B = this.fb || (this.fb = new FFT(L)); A.carga(this.hm); A.go(); B.carga(this.hist); B.go(); const re = new Float32Array(L), im = new Float32Array(L);
    for (let k = 1; k < L / 2; k++) { const fr = k * SR / L; if (fr < 180 || fr > 5000) continue; const x = A.re[k] * B.re[k] + A.im[k] * B.im[k], y = A.im[k] * B.re[k] - A.re[k] * B.im[k], m = Math.hypot(x, y) ** .85 + 1e-9; re[k] = x / m; im[k] = y / m; re[L - k] = re[k]; im[L - k] = -im[k]; }
    for (let i = 0; i < L; i++) { const j = A.rev[i]; A.re[i] = re[j]; A.im[i] = -im[j]; } A.go(); let mx = 0, at = 0, s = 0; const top = Math.floor(SR * .7); for (let i = 0; i < top; i++) { const v = Math.abs(A.re[i]); s += v * v; if (v > mx) { mx = v; at = i; } }
    const c = mx / Math.sqrt(s / top); if (c < 9) return; if (Math.abs(at - this.cand) < 24) this.votos++; else { this.cand = at; this.votos = 1; }
    if ((this.votos >= 2 || c > 16) && (this.d < 0 || Math.abs(at - this.d) > 60 && this.votos >= 3)) { this.d = at; this.W = nuevo(); this.S = nuevo(); this.Ee = this.Eb = this.Em; } this.conf = c;
  }
}
