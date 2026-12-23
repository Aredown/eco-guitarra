// De una grabación de guitarra a canción: la oye completa la red, se busca el pulso, se acomodan las notas y se escogen cuerdas y dedos.
import { arma, claro } from './importa-pieza.js'; import { enCompases } from './importa-midi.js'; import { ritmo } from './importa-ritmo.js'; import { guarda } from './guarda.js';
const SR = 16000, HOP = 256, DT = HOP / SR, P0 = 36, NP = 53, MAXS = 900;
/** seguridad mínima para creerle a una nota */
export const UMBRAL = .7;

/** archivo de audio (o video) -> Float32Array a 16 kHz, una pista */
async function pcm(ab, h, nombre) {
  let b = null; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, abre = (c, a) => new Promise((ok, no) => { const q = c.decodeAudioData(a, ok, no); q?.catch?.(no); });
  try { b = await abre(new O(1, 1, SR), ab.slice(0)); } catch { try { await h.son.inicia(); b = await abre(h.son.ctx, ab.slice(0)); } catch (e) {
    const F = await import('./importa-formatos.js'), u = new Uint8Array(ab), { que, n } = F.formato(u, nombre), { T } = h, r = que === 'aiff' ? F.aiff(u) : que === 'caf' ? F.caf(u) : null; console.warn('audio que no abre:', que, n, u.length, e); if (r) return baja(r.x.subarray(0, MAXS * r.sr), r.sr);
    throw claro(que === 'vacio' ? T.iHueco : que === 'web' ? T.iWeb : que === 'drm' ? T.iDrm : que === 'mudo' ? T.iMudo : que === 'roto' ? T.iRoto(n) : T.iFormato(n)); } }
  const n = Math.min(b.length, MAXS * b.sampleRate), x = new Float32Array(n), C = b.numberOfChannels; for (let c = 0; c < C; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / C; } return baja(x, b.sampleRate);
}
/** a 16 kHz */
async function baja(x, sr) { if (sr === SR) return x; const n = x.length, { Remuestra } = await import('../oido/remuestra.js'), R = new Remuestra(sr), l = []; for (let i = 0; i < n; i += 48000) { l.push(R.mete(x.subarray(i, i + 48000))); if (i % 480000 === 0) await new Promise(r => setTimeout(r)); } const y = new Float32Array(l.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of l) { y.set(a, o); o += a.length; } return y; }
/** volumen parejo, para que una grabación bajita también se oiga */
export function nivela(x) { let m = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } if (m > 1e-4) { const g = .6 / m; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; }

/** reparte la grabación entre varios hilos; si el navegador no deja, la oye aquí mismo a ratitos */
async function oyeTodo(x, pesos, progr) {
  const I = await import('./importa-oido.js'), K = Math.ceil(x.length / HOP), W = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1, Math.ceil(K / 1200))), f = Array(W).fill(0), pinta = (i, v) => { f[i] = v; progr(f.reduce((a, b) => a + b) / W); }, corte = i => Math.round(K * i / W);
  const uno = i => new Promise((ok, no) => { const a = corte(i), b = corte(i + 1), i0 = Math.max(0, a - 200) * HOP, s = x.slice(i0, (b + 14) * HOP), w = new Worker(I.yo, { type: 'module' }), d = i0 / HOP; w.onerror = e => { w.terminate(); no(Error(e.message || 'hilo')); }; w.onmessage = ({ data: m }) => { if (m.f != null) return pinta(i, m.f); w.terminate(); if (m.mal) return no(Error(m.mal)); pinta(i, 1); ok({ a, lv: m.lv, n: m.n.map(e => ({ ...e, k: e.k + d })) }); }; w.postMessage({ x: s, pesos: pesos.slice(0), a: a - d, b: b - d }, [s.buffer]); });
  let R; try { R = await Promise.all(Array.from({ length: W }, (_, i) => uno(i))); } catch (e) { console.warn('sin hilos:', e); R = [{ a: 0, ...await I.oye(x, pesos, 0, K, v => progr(v), () => new Promise(r => setTimeout(r))) }]; }
  const lv = new Uint8Array(K * NP); for (const r of R) lv.set(r.lv, r.a * NP); return { n: R.flatMap(r => r.n), lv };
}
/** avisos de la red + volúmenes -> notas [{p, x, t, d}] en segundos */
export function limpia({ n, lv }, umbral = UMBRAL) {
  const K = lv.length / NP, L = (k, p) => k < K && k >= 0 ? lv[k * NP + p - P0] : 0, o = [], ult = new Map();
  for (const e of [...n].sort((a, b) => a.k - b.k || b.x - a.x)) {
    if (e.x < umbral) continue; const u = ult.get(e.p); if (u && e.k - u.k < 5) { if (e.x > u.x) u.x = e.x; continue; }
    const z = { p: e.p, x: e.x, k: e.k, t: Math.max(0, e.k * DT) }; o.push(z); ult.set(e.p, z);
  }
  // armónicos o vecinas de una nota más segura que nació al mismo tiempo: se quitan si la red duda
  const m = o.filter(e => !(e.x < .85 && o.some(y => Math.abs(y.k - e.k) < 4 && y.x > e.x + .2 && [-1, 1, 12, 19, 24, 28].includes(e.p - y.p))));
  // cuánto dura: hasta que baja 24 dB, la apagan de golpe o se vuelve a pulsar
  m.forEach((e, i) => { let r = 0, f = K; for (let j = i + 1; j < m.length; j++) if (m[j].p === e.p) { f = m[j].k; break; } for (let k = e.k + 1; k < e.k + 12; k++) r = Math.max(r, L(k, e.p)); let k = e.k + 5; for (; k < f; k++) { const v = L(k, e.p); if (v < r - 60 || v < L(k - 5, e.p) - 32) break; } e.d = Math.max(.08, (Math.min(k, f) - e.k) * DT); });
  return m;
}
/** notas en segundos -> canción en compases */
export function aCancion(n, es) {
  if (n.length < 3) return null; const R = ritmo(n), N = n.map(e => { const t = R.pone(e.t); return { t, d: Math.min(6, Math.max(.2, R.lleva(e.t + e.d) - t)), p: e.p }; }); const P = enCompases([{ nombre: '', nivel: 2, afin: null, capo: 0, n: N }], R.sig, R.B, [[0, R.bpm]]); return P.pis.length ? arma(P, P.pis[0], { es }) : null;
}
async function deAudio(ab, h, es, nombre = '') {
  const { T } = h; h.progr(T.iOye, 0); const pesos = fetch(new URL('oido.bin', h.BASE)).then(r => { if (!r.ok) throw Error('oido.bin ' + r.status); return r.arrayBuffer(); }); let x; try { x = await pcm(ab, h, nombre); } catch (e) { pesos.catch(() => { }); throw e; }
  const r = await oyeTodo(nivela(x), await pesos, v => h.progr(T.iOye, .02 + .96 * v)); const c = aCancion(limpia(r), es); if (!c) throw claro(T.iVacio); await guarda(c); return c;
}
export const audio = async (file, h, es) => deAudio(await file.arrayBuffer(), h, es, file.name);

export async function pestana(h) {
  const { T } = h; h.progr(T.iPesta, null); let f; try { f = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 320 }, height: { max: 180 }, frameRate: { max: 1 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, selfBrowserSurface: 'exclude', systemAudio: 'include' }); } catch (e) { if (e.name === 'NotAllowedError' || e.name === 'AbortError') return null; console.warn(e); throw claro(T.iSinAud); }
  const a = f.getAudioTracks()[0], para = () => { for (const t of f.getTracks()) t.stop(); }; if (!a) { para(); throw claro(T.iSinAud); } for (const t of f.getVideoTracks()) t.stop();   // el video hay que pedirlo, pero no se usa: apagarlo evita cortes en el audio
  const g = new MediaRecorder(new MediaStream([a]), { audioBitsPerSecond: 256000 }), l = [], t0 = Date.now(), reloj = () => { const s = (Date.now() - t0) / 1000 | 0; h.progr(`${T.iGraba} ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, null); if (s >= MAXS) fin(); }; let fin;
  const listo = new Promise((ok, no) => { fin = () => { if (g.state !== 'inactive') g.stop(); }; g.ondataavailable = e => e.data.size && l.push(e.data); g.onstop = ok; g.onerror = e => no(e.error || Error('grabación')); }); for (const t of f.getTracks()) t.onended = fin;
  g.start(1000); h.alGrabar(fin); reloj(); const iv = setInterval(reloj, 500); try { await listo; } finally { clearInterval(iv); h.alGrabar(null); para(); }
  const d = new Date(), z = x => String(x).padStart(2, '0'); return deAudio(await new Blob(l, { type: g.mimeType }).arrayBuffer(), h, `${T.iGrabada} ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`);
}
