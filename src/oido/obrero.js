// Todo lo que oye pasa aquí, en un hilo aparte: remuestreo -> cancelación de bocinas -> rasgos -> red -> notas. Nada sale del aparato.
import { Rasgos, HOP, SR } from './rasgos.js'; import { Red } from './red.js'; import { Remuestra } from './remuestra.js'; import { Eco } from './eco.js'; import { Tono } from './tono.js'; import { Picos, DT } from './picos.js';
export class Oido {
  constructor(pesos, sr, avisa) { this.sr = sr; this.avisa = avisa; this.red = new Red(pesos); this.cero(); this.afinando = false; this.audifonos = false; this.sens = 1; }
  cero() { this.a = new Remuestra(this.sr); this.b = new Remuestra(this.sr); this.ras = new Rasgos(this.red.norma); this.eco = new Eco(); this.tono = new Tono(); this.pic = new Picos(); this.qa = new Float32Array(0); this.qb = this.qa; this.k = 0; this.t0 = null; this.gan = 1; this.alto = 1e-3; }
  /** mic y ref: el mismo tramo de tiempo; t: segundo (reloj del audio) de su primera muestra */
  mete(mic, ref, t) {
    if (this.t0 === null || Math.abs(t - this.tf) > .05) { this.t0 = t - this.k * DT; } this.tf = t + mic.length / this.sr;
    const une = (a, b) => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; }; this.qa = une(this.qa, this.a.mete(mic)); this.qb = une(this.qb, this.b.mete(ref)); const n = Math.min(this.qa.length, this.qb.length); let o = 0;
    for (; o + HOP <= n; o += HOP) this.cuadro(this.qa.subarray(o, o + HOP), this.qb.subarray(o, o + HOP)); this.qa = this.qa.slice(o); this.qb = this.qb.slice(o);
  }
  cuadro(x, r) {
    let e = x, y = null; if (!this.audifonos) { this.eco.paso(x, r); if (this.eco.hay) { e = this.eco.e; y = this.eco.y; } }
    const k = this.k++, F = this.ras.paso(e, y), pr = this.red.paso(F), ev = this.pic.paso(pr); let s = 0; for (const v of e) s += v * v; const vol = Math.sqrt(s / HOP); this.alto = Math.max(this.alto * .995, vol);
    if (ev.length && k > 45) /* al abrir el micrófono todo parece un ataque */ this.avisa({ q: 'n', n: ev.map(z => ({ p: z.p, x: z.x, t: this.t0 + z.k * DT, sube: z.sube, r: this.ras.sobre(z.p) })), vol });
    if (this.afinando) { this.tono.mete(e); if (k % 3 === 0) this.avisa({ q: 'a', a: this.tono.mide(), vol }); }
    if (k % 6 === 0) this.avisa({ q: 'v', vol, d: this.eco.retraso, erle: this.eco.erle, eco: this.eco.hay, t: this.t0 + k * DT });
  }
}
if (typeof self !== 'undefined' && typeof WorkerGlobalScope !== 'undefined') {
  let o = null; self.onmessage = ({ data: m }) => { if (m.pesos) o = new Oido(m.pesos, m.sr, x => self.postMessage(x)); else if (m.mic) o?.mete(m.mic, m.ref, m.t); else if (m.cero) o?.cero(); else if (m.pon) Object.assign(o || {}, m.pon); };
}
