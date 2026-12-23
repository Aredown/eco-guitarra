// Prueba de micrófono: graba lo que entra y lo que suena, da un consejo y arma un WAV por si la persona lo quiere mandar. Todo se queda en el aparato.
const espera = ms => new Promise(r => setTimeout(r, ms)), rms = l => Math.sqrt(l.reduce((s, x) => s + x * x, 0) / (l.length || 1));
/** estéreo de 16 bits: izquierda = micrófono sin tocar, derecha = salida de la app */
export function wav(m, r, sr) {
  const n = m.length, b = new DataView(new ArrayBuffer(44 + n * 4)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), z = x => Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, z(m[i]), true); b.setInt16(46 + i * 4, z(r[i]), true); } return new Blob([b.buffer], { type: 'audio/wav' });
}
const TOCA = 10, SUENA = 5;
/** di(texto): estado en pantalla. Devuelve {blob, consejo} */
export async function prueba({ mic, son, T, di }) {
  const sr = son.ctx.sampleRate, L = mic.toma = []; son.calla();
  try {
    for (let i = TOCA; i > 0; i--) { di(T.pruToca(i)); await espera(1000); if (!mic.on) throw Error(T.eMic); }
    const corte = L.length; di(T.pruCalla); [40, 45, 50, 55, 59, 64, 67, 71].forEach((p, i) => son.nota(p, son.t + .15 + i * .45, .5, .85)); await espera(SUENA * 1000);
    const une = (k, a = 0, b = L.length) => { const o = new Float32Array((b - a) * 512); for (let i = a; i < b; i++) o.set(L[i][k], (i - a) * 512); return o; }, parte = (x, q) => { const o = []; for (let i = 0; i + 4096 <= x.length; i += 4096) o.push(rms(x.subarray(i, i + 4096))); o.sort((a, b) => a - b); return o[Math.floor((o.length - 1) * q)] || 0; };
    const yo = une(0, 0, corte), app = une(0, corte), fuerte = parte(yo, .85), piso = parte(yo, .1), eco = parte(app, .7); let tope = 0; for (const v of yo) if (Math.abs(v) > .98) tope++;
    const consejo = !L.length || fuerte < .0004 ? T.pruNada : fuerte < piso * 2.5 ? T.pruRuido : tope > 200 ? T.pruTope : eco > fuerte * .5 && !mic.audifonos ? T.pruEco : fuerte < .003 ? T.pruBajo : T.pruBien;
    return { blob: wav(une(0), une(1), sr), consejo };
  } finally { mic.toma = null; }
}
