// Saca de alphaTab solo lo que lee archivos de Guitar Pro (3 a 8) y lo deja en src/js/importa-alfatab.js.
// La librería completa pesa 1.3 MB; esto, unas seis veces menos. Se corre a mano al cambiar de versión de alphaTab.
// uso: node pruebas/importa-recorta.mjs
import fs from 'node:fs'; import { transformSync } from 'esbuild';
const R = new URL('../', import.meta.url), P = new URL('node_modules/@coderline/alphatab/', R), lee = f => fs.readFileSync(new URL(f, P), 'utf8'), QUIERE = ['Gp3To5Importer', 'Gp7To8Importer', 'GpxImporter', 'MidiPlaybackController', 'ZipReader', 'ByteBuffer'], FUERA = ['Environment', 'Settings', 'AlphaTabApi'];
// parte el archivo en declaraciones de primer nivel (vienen siempre pegadas al margen)
const D = new Map(); let u = null; for (const x of lee('dist/alphaTab.core.mjs').split('\n')) { if (/^(\/[/*]|\*)/.test(x)) u = null; else if (/^[^\s})\]*]/.test(x)) { const m = /^(?:var|let|const|class|function\*?|async function)\s+([\w$]+)/.exec(x); u = [x]; if (m) D.set(m[1], u); } else u?.push(x); }
for (const [k, v] of D) D.set(k, v.join('\n').replace(/\/\*(?!\s*@__)[\s\S]*?\*\//g, ''));
// y sigue los nombres desde lo que queremos
const ya = new Set(), cola = [...QUIERE]; while (cola.length) { const n = cola.pop(); if (ya.has(n)) continue; ya.add(n); for (const [m] of D.get(n).matchAll(/(?<![.\w$])[A-Za-z_$][\w$]*/g)) if (D.has(m) && !ya.has(m)) { if (FUERA.includes(m)) throw Error(`${n} usa ${m}: hay que revisar el recorte`); cola.push(m); } }
const cod = [...D].filter(([k]) => ya.has(k)).map(([, v]) => v).join('\n') + (ya.has('Tuning') ? '\nTuning.initialize();' : '') + `\nexport { ${QUIERE.join(', ')} };`, v = JSON.parse(lee('package.json')).version;
const sal = `/*! alphaTab ${v}, (c) Daniel Kuschny y colaboradores, licencia MPL-2.0 (https://mozilla.org/MPL/2.0/). Es un recorte sin cambios: código completo en https://github.com/CoderLine/alphaTab */\n// Archivo generado con pruebas/importa-recorta.mjs. No se edita a mano.\n` + transformSync(cod, { minifyWhitespace: true, minifySyntax: true, target: 'es2022', format: 'esm', legalComments: 'none' }).code;
fs.writeFileSync(new URL('src/js/importa-alfatab.js', R), sal); console.log(`${ya.size} de ${D.size} piezas, ${(sal.length / 1e3).toFixed(0)} kB (minificado del todo: ${(transformSync(sal, { minify: true, format: 'esm' }).code.length / 1e3).toFixed(0)} kB)`);
