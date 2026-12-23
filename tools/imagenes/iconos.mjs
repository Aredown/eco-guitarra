// Iconos de la app: cuatro cuerdas (de delgada a gruesa) con dos dedos puestos en trastes seguidos, hermano del icono de Eco Piano.
// Escribe src/publico/icono.svg (pestaña del navegador), icono-180 (iPhone), icono-192 y icono-512 (Android y compu) e icono-m-512 (Android, recortable).
// uso: node tools/imagenes/iconos.mjs   (SALIDA=carpeta para probar)
import fs from 'node:fs'; import { navegador, PUB, C } from './comun.mjs';
const SAL = process.env.SALIDA || PUB; fs.mkdirSync(SAL, { recursive: true });
/** e: tamaño del dibujo; las cuerdas y el traste siempre llegan a la orilla */
const dibujo = (e = 1) => {
  const n = v => +(256 + (v - 256) * e).toFixed(1), cu = [[103, 11], [205, 15], [307, 19], [409, 23]], dedo = (x, s, c) => { const y = n(cu[s][0]); return `<circle cx="${n(x)}" cy="${y}" r="${+(90 * e).toFixed(1)}" fill="${C.fondo}"/><circle cx="${n(x)}" cy="${y}" r="${+(79 * e).toFixed(1)}" fill="${c}"/>`; };
  return `<path fill="${C.fondo}" d="M0 0h512v512H0z"/><path stroke="${C.traste}" stroke-width="${+(13 * e).toFixed(1)}" d="M256 0v512"/><g stroke="${C.cuerda}">${cu.map(([y, g]) => `<path stroke-width="${+(g * e).toFixed(1)}" d="M0 ${n(y)}h512"/>`).join('')}</g>${dedo(136, 1, C.ambar)}${dedo(376, 2, C.teal)}`;
};
const svg = (d, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"${extra}>${d}</svg>`;
fs.writeFileSync(SAL + '/icono.svg', svg(`<clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#r)">${dibujo()}</g>`) + '\n');
const b = await navegador();
try { for (const [f, n, e] of [['icono-180', 180, 1], ['icono-192', 192, 1], ['icono-512', 512, 1], ['icono-m-512', 512, .8]]) { const p = await b.newPage({ viewport: { width: n, height: n } }); await p.setContent(`<body style="margin:0;background:${C.fondo}">` + svg(dibujo(e), ` width="${n}" height="${n}" style="display:block"`)); await p.screenshot({ path: `${SAL}/${f}.png` }); await p.close(); console.log(f, n, fs.statSync(`${SAL}/${f}.png`).size); } } finally { await b.close(); }
