// Corre en el hilo de audio: junta el micrófono (entrada 0) y lo que suena en la app (entrada 1) con la misma marca de tiempo.
registerProcessor('toma', class extends AudioWorkletProcessor {
  constructor() { super(); this.N = 512; this.m = new Float32Array(this.N); this.r = new Float32Array(this.N); this.i = 0; this.t = 0; this.fin = false; this.port.onmessage = () => { this.fin = true; }; }
  process([a, b]) {
    if (this.fin) return false; const n = 128, m = a[0], r = b[0], r2 = b[1]; if (!this.i) this.t = currentTime;
    if (m) this.m.set(m, this.i); else this.m.fill(0, this.i, this.i + n);
    for (let j = 0; j < n; j++) this.r[this.i + j] = r ? r2 ? (r[j] + r2[j]) / 2 : r[j] : 0;
    this.i += n; if (this.i >= this.N) { this.port.postMessage({ mic: this.m, ref: this.r, t: this.t }, [this.m.buffer, this.r.buffer]); this.m = new Float32Array(this.N); this.r = new Float32Array(this.N); this.i = 0; }
    return true;
  }
});
