// Imágenes para cuando se comparte el enlace (1200x630): src/publico/vista.png y src/publico/en/vista.png.
// Abre la app de verdad, toca una frase en «Aprender» mandando las notas al mismo juez que usa el micrófono, y retrata la pantalla.
// uso: node tools/construye.mjs && node tools/imagenes/vistas.mjs   (DIST=carpeta si se armó en otro lado; CANCION=id PASO=n para probar otras; SALIDA=carpeta)
import fs from 'node:fs'; import { navegador, PUB, C } from './comun.mjs'; import { sirve } from '../../pruebas/servidor.mjs';
const PUERTO = +process.env.PUERTO || 8141, ID = process.env.CANCION || 'adelita', PASO = +process.env.PASO || 54, SAL = process.env.SALIDA || PUB;
const TX = {
  es: { ruta: '', t: 'Aprende guitarra<br>gratis', s: 'Oye tu guitarra y te enseña frase por frase, con tablatura y acordes.', p: '200 clásicas incluidas. Agrega las que quieras.' },
  en: { ruta: 'en/', t: 'Learn guitar<br>for free', s: 'It listens to your guitar and teaches you phrase by phrase, with tab and chords.', p: '200 classical pieces included. Add your own.' },
};
async function retrato(b, l) {
  const c = await b.newContext({ viewport: { width: 390, height: 597 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: l === 'es' ? 'es-MX' : 'en-US', permissions: ['microphone'] }), p = await c.newPage(); p.on('pageerror', e => console.error(l, e.message));
  await p.goto(`http://localhost:${PUERTO}/eco-guitarra/${TX[l].ruta}`); await p.waitForFunction(() => window.EcoG?.lib.length); await p.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
  await p.click('#bIn'); await p.click('#cMic'); await p.waitForFunction(() => EcoG.mic.on);
  await p.evaluate(({ ID, PASO }) => {
    for (const d of document.querySelectorAll('dialog[open]')) d.close(); localStorage.setItem('eg.afinada', '1'); const { M, mic } = EcoG; mic.audifonos = true; mic.w.onmessage = null; EcoG.elige(EcoG.buscaC(ID)); document.querySelector('#path [data-v=todo]').click(); document.querySelector('#mode [data-v=learn]').click();
    const t = M.k.pasos[PASO].t, manda = m => { for (const f of mic.oye) f(m); }; M.f = M.fs.findIndex(([, b]) => b > t + .01); document.getElementById('play').click();
    setInterval(() => { manda({ q: 'v', vol: .11 }); if (M.fase?.que === 'listen') return M.salta(); if (!M.late || M.i >= PASO) return; manda({ q: 'n', n: M.juez.paso.n.map(n => ({ p: n.p, x: .95, v: .8, t: EcoG.son.t })) }); }, 60);
  }, { ID, PASO });
  await p.waitForFunction(n => EcoG.M.late && EcoG.M.i === n, PASO, { timeout: 45000, polling: 'raf' }); await p.waitForTimeout(+process.env.MS || 800); const im = await p.screenshot(); console.log(l, await p.evaluate(() => `${document.getElementById('sName').textContent}, paso ${EcoG.M.i}, ${document.getElementById('cPh').textContent}`)); await c.close(); return im;
}
const hoja = (l, im) => `<!DOCTYPE html><html lang="${l}"><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:${C.fondo};color:${C.texto};font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden}
.t{position:absolute;left:72px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}.m{display:flex;align-items:center;gap:16px;font-size:31px;font-weight:600}.m svg{width:56px;height:56px;display:block;margin-left:-3px}h1{font-size:76px;line-height:1.04;letter-spacing:-.022em;font-weight:700;margin:20px 0 22px}p{margin:0;font-size:32px;line-height:1.35;color:${C.tenue}}.p{font-size:25.5px;font-weight:600;color:${C.ambar};margin-top:22px}
.f{position:absolute;left:764px;top:38px;width:360px;height:548px;border:3px solid ${C.traste};border-radius:28px;overflow:hidden;background:${C.fondo}}.f img{width:354px;height:542px;display:block}</style>
<div class="t"><div class="m"><svg viewBox="0 0 34 34"><g stroke="${C.cuerda}" stroke-width="1.6"><path d="M2 7h30M2 14h30M2 21h30M2 28h30"/></g><circle cx="10" cy="14" r="5.5" fill="${C.ambar}"/><circle cx="23" cy="21" r="5.5" fill="${C.teal}"/></svg>Eco Guitarra</div><h1>${TX[l].t}</h1><p>${TX[l].s}</p><p class="p">${TX[l].p}</p></div><div class="f"><img src="data:image/png;base64,${im.toString('base64')}"></div></html>`;
const s = await sirve(PUERTO), b = await navegador(['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required']);
try {
  for (const l of (process.env.IDIOMAS || 'es,en').split(',')) { const im = await retrato(b, l), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(hoja(l, im)); await p.waitForFunction(() => document.images[0].complete); const f = `${SAL}/${TX[l].ruta}vista.png`; fs.mkdirSync(f.replace(/\/[^/]*$/, ''), { recursive: true }); await p.screenshot({ path: f }); await p.close(); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB'); }
} finally { await b.close(); s.close(); }
