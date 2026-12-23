// El sonido de la app: guitarra con muestras reales, metrónomo y la salida que también se le pasa al oído como referencia.
import { SON } from './datos.js';
export const sesion = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
export class Sonido {
  constructor() { this.voces = new Set(); this.tipo = null; this.buf = {}; }
  async inicia() {
    if (!this.ctx) {
      if (!this.micro) sesion('playback'); const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      this.sal = c.createGain(); this.sal.gain.value = .9; this.ent = c.createGain(); this.ent.connect(this.sal); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18; this.sal.connect(k); this.fin = c.createGain(); k.connect(this.fin); this.fin.connect(c.destination);
      // un poco de cuarto, para que no suene seco
      const n = Math.floor(c.sampleRate * .9), ir = c.createBuffer(2, n, c.sampleRate); let s = 7; for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.exp(-i / c.sampleRate * 7) * Math.min(1, i / 300); } } const cv = c.createConvolver(); cv.buffer = ir; const g = c.createGain(); g.gain.value = .16; this.sal.connect(cv); cv.connect(g); g.connect(k);
    }
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 1500))]);
  }
  /** amplificador con distorsión: aprieta, satura y corta los agudos como una bocina de guitarra */
  rudo(si) {
    if (!this.ctx || !!si === !!this.esRudo) return; this.esRudo = !!si; const c = this.ctx; if (!this.amp) { const f = (t, q, g) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = q; if (g) b.gain.value = g; return b; }, h = f('highpass', 90), w = c.createWaveShaper(), v = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; v[i] = Math.tanh(x * 9) * .9; } w.curve = v; w.oversample = '2x'; const m = f('peaking', 900, 4), l = f('lowpass', 3600), g = c.createGain(); g.gain.value = .3; h.connect(w); w.connect(m); m.connect(l); l.connect(g); g.connect(this.sal); this.amp = h; }
    this.ent.disconnect(); this.ent.connect(si ? this.amp : this.sal);
  }
  get t() { return this.ctx ? this.ctx.currentTime : 0; }
  /** lo que tarda en salir por la bocina */
  get sale() { const c = this.ctx; return c ? (c.outputLatency || .02) + (c.baseLatency || .005) : 0; }
  async guitarra(tipo) {
    this.tipo = tipo; if (this.buf[tipo]) return this.buf[tipo]; const c = this.ctx || new OfflineAudioContext(1, 1, 44100);
    const l = await Promise.all(SON[tipo].map(async ([p, cent]) => {
      const a = await (await fetch(new URL(`son/${tipo}/${p}.mp3`, BASE))).arrayBuffer(), b = await new Promise((ok, no) => { const q = c.decodeAudioData(a, ok, no); q?.catch?.(no); }), d = b.getChannelData(0); let m = 0; for (let i = 0; i < Math.min(d.length, 9000); i++) m = Math.max(m, Math.abs(d[i])); let i = 0; while (i < d.length && Math.abs(d[i]) < m * .05) i++;
      return { p, cent, b, i: Math.max(0, i / b.sampleRate - .002) };
    })); return this.buf[tipo] = l;
  }
  /** p: nota MIDI; t: cuándo (reloj del audio); d: cuánto dura; v: volumen 0..1 */
  nota(p, t, d = 1, v = .8, cuerda = -1) {
    const l = this.buf[this.tipo]; if (!l || !this.ctx) return; let m = l[0]; for (const x of l) if (Math.abs(x.p - p) < Math.abs(m.p - p)) m = x; const c = this.ctx; t = Math.max(t, c.currentTime);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = m.b; s.playbackRate.value = 2 ** ((p - m.p - m.cent / 100) / 12); s.connect(g); g.connect(this.ent);
    const a = v ** 1.3, f = t + Math.max(.09, d); g.gain.setValueAtTime(a, t); g.gain.setValueAtTime(a, f); g.gain.setTargetAtTime(0, f, .07); s.start(t, m.i); s.stop(f + .6);
    const z = { s, g, t, cuerda, p }; if (cuerda >= 0) for (const o of this.voces) if (o.cuerda === cuerda && o.t < t - .01) { try { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .012); } catch { } }
    this.voces.add(z); s.onended = () => { this.voces.delete(z); g.disconnect(); }; return z;
  }
  clic(t, fuerte) { const c = this.ctx; if (!c) return; t = Math.max(t, c.currentTime); const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(fuerte ? 1900 : 1350, t); o.frequency.exponentialRampToValueAtTime(fuerte ? 1200 : 900, t + .03); g.gain.setValueAtTime(fuerte ? .34 : .2, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + .07); const z = { s: o, g, t, cuerda: -1, p: -1 }; this.voces.add(z); o.onended = () => this.voces.delete(z); }
  /** apaga todo lo que suena y lo que está por sonar */
  calla(r = .04) { if (!this.ctx) return; const t = this.ctx.currentTime; for (const z of this.voces) try { z.g.gain.cancelScheduledValues(t); if (z.t > t) z.s.stop(); else { z.g.gain.setTargetAtTime(0, t, r); z.s.stop(t + r * 6); } } catch { } }
}
export let BASE = document.baseURI; export const ponBase = b => { BASE = b; };
