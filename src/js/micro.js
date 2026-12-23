// El micrófono: lo pide, lo junta con la salida de la app y le pasa todo al hilo que oye (obrero.js).
import { sesion } from './sonido.js'; import { T } from './textos.js';
/** micrófono de audífonos o de manos libres: banda angosta y filtros para voz */
export const deVoz = n => /hands.?free|manos.?libres|head.?set|head.?phone|ear.?(pod|bud|phone)|air.?pod|buds|bluetooth|auricular|aud[ií]fono|diadema|\bhfp\b|hf audio|beats|\bwh-|\bwf-|jabra|\bjbl\b/i.test(n || '');
/** otro que sí sirva para guitarra, o null */
export const mejorMic = l => l.find(d => d.deviceId && !/^(default|communications)$/.test(d.deviceId) && d.label && !deVoz(d.label) && !/virtual|cable|blackhole|loopback|stereo mix|mezcla|teams|zoom|obs|iphone/i.test(d.label)) || null;
export class Micro {
  constructor(son, base) { this.son = son; this.base = base; this.on = false; this.vol = 0; this.retraso = null; this.oye = new Set(); this.audifonos = false; this.eco = null; /* null: falta ver si el micrófono oye las bocinas; true: sí; false: no */ }
  async conecta(id) {
    this.corta(); const S = this.son; S.micro = true; await S.inicia(); if (!navigator.mediaDevices?.getUserMedia) throw Error(T.eMicNo); sesion('play-and-record');
    try { this.flujo = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); }
    catch (e) { S.micro = false; sesion('playback'); throw Error(e.name === 'NotAllowedError' ? T.eMicPerm : e.name === 'NotFoundError' ? T.eMicFalta : T.eMic + ' ' + e.message); }
    await S.inicia(); const c = S.ctx; this.fuente = c.createMediaStreamSource(this.flujo); await this.enchufa(); this.flujo.getAudioTracks()[0].onended = () => { this.corta(); this.alCortar?.(); }; this.on = true;
  }
  async obrero() {
    if (this.w) return; const [p] = await Promise.all([fetch(new URL('oido.bin', this.base)).then(r => r.arrayBuffer())]); this.w = new Worker(new URL('obrero.js', this.base)); this.w.postMessage({ pesos: p, sr: this.son.ctx.sampleRate }, [p]);
    this.w.onmessage = ({ data: m }) => { if (m.q === 'v') { this.vol = m.vol; this.retraso = this.probando || this.eco ? m.d : null; this.erle = m.erle; this.hay = m.eco; } for (const f of this.oye) f(m); };
  }
  async enchufa() {
    const c = this.son.ctx; await this.obrero(); if (!this.mod) { await c.audioWorklet.addModule(new URL('toma.js', this.base)); this.mod = true; }
    this.nodo = new AudioWorkletNode(c, 'toma', { numberOfInputs: 2, numberOfOutputs: 1, channelCountMode: 'max' }); this.fuente.connect(this.nodo, 0, 0); this.son.fin.connect(this.nodo, 0, 1); const z = c.createGain(); z.gain.value = 0; this.nodo.connect(z); z.connect(c.destination);
    this.w.postMessage({ cero: 1 }); this.pon({ audifonos: this.audifonos }); this.nodo.port.onmessage = ({ data: d }) => { this.toma?.push([d.mic.slice(), d.ref.slice()]); this.w.postMessage(d, [d.mic.buffer, d.ref.buffer]); };
  }
  /** el eco solo se busca durante la prueba de bocinas: si se busca mientras la persona toca encima de la guía, la guitarra parece eco */
  pon(x) { if ('audifonos' in x) { this.audifonos = x.audifonos; this.eco = null; this.retraso = null; x = { ...x, audifonos: true }; } this.w?.postMessage({ pon: x }); }
  prueba(si) { this.probando = si; if (si) this.w?.postMessage({ cero: 1 }); else this.eco = this.retraso != null; this.w?.postMessage({ pon: { audifonos: !(si || this.eco) } }); }
  /** segundos entre que la app manda un sonido y el micrófono lo entrega: sirve para poner cada nota en su tiempo */
  get vuelta() { return this.retraso != null && !this.audifonos ? this.retraso : this.son.sale + .035; }
  corta() { this.on = false; if (this.nodo) { this.nodo.port.postMessage(0); try { this.fuente.disconnect(); this.son.fin.disconnect(this.nodo); } catch { } this.nodo.disconnect(); this.nodo = null; } this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; }
  async lista() { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); }
  get nombre() { return this.flujo?.getAudioTracks()[0]?.label || ''; }
}
