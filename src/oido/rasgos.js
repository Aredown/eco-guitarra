// Lo que "ve" el oído: dos espectros (uno largo para distinguir notas, uno corto para el ataque) en escala de semitonos.
// Misma cuenta que tools/oido/rasgos.py.
export const SR = 16000, HOP = 256, NS = 82, B0 = 34, P0 = 36, NP = 53, C = NS * 5;
const L1 = 2048, N1 = 4096, L2 = 640, N2 = 1024;
export class FFT {
  constructor(n) {
    this.n = n; this.re = new Float32Array(n); this.im = new Float32Array(n); this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = -Math.sin(2 * Math.PI * i / n); }
    this.rev = new Uint32Array(n); const b = Math.log2(n); for (let i = 0; i < n; i++) { let r = 0; for (let k = 0; k < b; k++) if (i >> k & 1) r |= 1 << (b - 1 - k); this.rev[i] = r; }
  }
  /** transforma re/im en su lugar (ya vienen permutados si se usa carga()) */
  go() {
    const { n, re, im, cos, sin } = this;
    for (let i = 0; i < n; i += 2) { const a = re[i], b = im[i]; re[i] = a + re[i + 1]; im[i] = b + im[i + 1]; re[i + 1] = a - re[i + 1]; im[i + 1] = b - im[i + 1]; }
    for (let s = 4; s <= n; s <<= 1) { const h = s >> 1, e = n / s; for (let i = 0; i < n; i += s) for (let j = 0, k = 0; j < h; j++, k += e) { const u = i + j, v = u + h, c = cos[k], d = sin[k], x = re[v] * c - im[v] * d, y = re[v] * d + im[v] * c; re[v] = re[u] - x; im[v] = im[u] - y; re[u] += x; im[u] += y; } }
  }
  carga(x, w, off = 0) { const { n, re, im, rev } = this, L = w ? w.length : x.length; for (let i = 0; i < n; i++) { const j = rev[i]; re[i] = j < L ? x[off + j] * (w ? w[j] : 1) : 0; im[i] = 0; } }
}
function ventana(n, pico) { const a = Math.trunc(n * pico), w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = i < a ? .5 - .5 * Math.cos(Math.PI * (i + .5) / a) : .5 + .5 * Math.cos(Math.PI * (i - a + .5) / (n - a)); return w; }
function banco(por, N) {
  const ini = [], b = [], v = [], fb = SR / N;
  for (let k = 0; k < NS * por; k++) {
    const m = B0 + (k - (por - 1) / 2) / por, f = 440 * 2 ** ((m - 69) / 12), h = Math.max(fb, f * (2 ** (1 / 12 / por) - 1)), w = []; let s = 0;
    for (let i = Math.trunc((f - h) / fb); i < Math.trunc((f + h) / fb) + 2; i++) { const t = 1 - Math.abs(i * fb - f) / h; if (t > 0 && i <= N / 2) { w.push([i, t]); s += t; } }
    s = Math.max(1, s * .6); ini.push(b.length); for (const [i, t] of w) { b.push(i); v.push(t / s); }
  }
  ini.push(b.length); return { ini: Uint32Array.from(ini), b: Uint16Array.from(b), v: Float32Array.from(v) };
}
class Espectro {
  constructor(L, N, pico) { this.L = L; this.fft = new FFT(N); this.w = ventana(L, pico); let s = 0; for (const x of this.w) s += x; this.nz = 2 / s; this.mag = new Float32Array(N / 2 + 1); }
  mide(buf) { const { fft, mag, nz, L } = this; fft.carga(buf, this.w, buf.length - L); fft.go(); for (let i = 0; i < mag.length; i++) mag[i] = Math.sqrt(fft.re[i] ** 2 + fft.im[i] ** 2) * nz; }
  pasa(F, out, o) { const { mag } = this, { ini, b, v } = F; for (let k = 0; k + 1 < ini.length; k++) { let s = 0; for (let j = ini[k]; j < ini[k + 1]; j++) s += mag[b[j]] * v[j]; out[o + k] = s; } }
}
const PISO = 10 ** -3.7, DEC = Math.exp(-HOP / SR / 2.5);
export class Rasgos {
  /** norma 2: el volumen con que se compara todo incluye el eco calculado; así un resto de eco se ve chiquito y no como si fuera una guitarra */
  constructor(norma = 1) { this.norma = norma; this.A = new Espectro(L1, N1, .8); this.B = new Espectro(L2, N2, .6); this.R = new Espectro(L1, N1, .8); this.f3 = banco(3, N1); this.f1 = banco(1, N2); this.fr = banco(1, N1); this.x = new Float32Array(L1); this.r = new Float32Array(L1); this.c = PISO; this.out = new Float32Array(C); this.hayRef = 0; }
  /** cuántos dB está la nota p, ya limpia, por encima del eco calculado en sus mismos armónicos; null si la app no suena */
  sobre(p) { if (!this.hayRef) return null; const o = this.out; let a = 0, b = 0; for (const h of [0, 12, 19]) { const k = p + h - B0; if (k < 0 || k >= NS) continue; const x = Math.max(o[3 * k], o[3 * k + 1], o[3 * k + 2]), y = o[NS * 4 + k]; a += 10 ** (6 * (x - 1)); b += 10 ** (6 * (y - 1)); } return b < 1e-5 ? null : 10 * Math.log10(a / b); }
  /** x: 256 muestras nuevas (sin eco); r: 256 muestras de lo que llega de las bocinas, o null */
  paso(x, r) {
    this.x.copyWithin(0, HOP); this.x.set(x, L1 - HOP); this.r.copyWithin(0, HOP); if (r) { this.r.set(r, L1 - HOP); this.hayRef = 9; } else { this.r.fill(0, L1 - HOP); if (this.hayRef) this.hayRef--; }
    const o = this.out; this.A.mide(this.x); this.A.pasa(this.f3, o, 0); this.B.mide(this.x); this.B.pasa(this.f1, o, NS * 3);
    if (this.hayRef) { this.R.mide(this.r); this.R.pasa(this.fr, o, NS * 4); } else o.fill(0, NS * 4);
    let mx = 0; for (let i = 0; i < NS * 3; i++) if (o[i] > mx) mx = o[i]; let me = mx; if (this.norma > 1 && this.hayRef) for (let i = NS * 4; i < C; i++) if (o[i] > me) me = o[i]; this.c = Math.max(this.c * DEC, me, PISO); this.nivel = mx; const l = Math.log10(this.c);
    for (let i = 0; i < C; i++) { const y = (Math.log10(o[i] + 1e-7) - l) / 3 + 1; o[i] = y < 0 ? 0 : y > 1.2 ? 1.2 : y; }
    return o;
  }
}
