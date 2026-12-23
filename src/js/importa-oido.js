// Pasa una grabación completa por la misma red que oye en vivo. Este archivo es a la vez el hilo: importa-audio.js lo abre con su propia dirección (yo).
import { Rasgos, HOP, NS, B0, P0, NP } from '../oido/rasgos.js'; import { Red } from '../oido/red.js'; import { Picos } from '../oido/picos.js';
export const yo = import.meta.url;
/** x: audio a 16 kHz; cuadros [a, b). Oye 3 s antes de a para entrar en calor. Devuelve { n: [{p, x, k}], lv: volumen de cada nota en cada cuadro (log, 50 por década) } */
export async function oye(x, pesos, a, b, avisa, cede) {
  const ras = new Rasgos(), red = new Red(pesos), pic = new Picos(.12, 9), n = [], lv = new Uint8Array((b - a) * NP), q = new Float32Array(HOP), k0 = Math.max(0, a - 190); let u = performance.now();
  for (let k = k0; k < b + 12; k++) {
    const o = k * HOP; if (o + HOP <= x.length) q.set(x.subarray(o, o + HOP)); else { q.fill(0); if (o < x.length) q.set(x.subarray(o)); } const F = ras.paso(q, null), pr = red.paso(F), lc = Math.log10(ras.c);
    if (k >= a && k < b) for (let p = 0, i = (k - a) * NP; p < NP; p++, i++) { const j = (p + P0 - B0) * 3; let m = Math.max(F[j], F[j + 1], F[j + 2]); if (p < 18) { const h = j + 36; m = Math.max(m, F[h], F[h + 1], F[h + 2]); } lv[i] = Math.max(0, Math.min(255, ((m - 1) * 3 + lc + 5) * 50)); }
    for (const e of pic.paso(pr)) if (!e.sube && e.k + k0 >= a && e.k + k0 < b) n.push({ p: e.p, x: e.x, k: e.k + k0 });
    if (k % 8 === 0 && performance.now() - u > (cede ? 24 : 200)) { avisa?.((k - k0) / (b + 12 - k0)); if (cede) await cede(); u = performance.now(); }
  } return { n, lv };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: m }) => { try { const r = await oye(m.x, m.pesos, m.a, m.b, f => self.postMessage({ f })); self.postMessage(r, [r.lv.buffer]); } catch (e) { self.postMessage({ mal: String(e) }); } };
