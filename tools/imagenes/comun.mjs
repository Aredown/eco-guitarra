// Lo que comparten los programas de imágenes: abre Chromium con Playwright (no es dependencia del proyecto: npm i -g playwright, o NODE_PATH apuntando a donde esté).
import path from 'node:path'; import { createRequire } from 'node:module';
export const RAIZ = path.resolve(import.meta.dirname, '../..'), PUB = RAIZ + '/src/publico', C = { fondo: '#171a21', ambar: '#f2b04a', teal: '#5cc4d6', cuerda: '#a3a9b8', traste: '#394051', texto: '#eceae4', tenue: '#c3c8d4' };
export const navegador = async (args = []) => { let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { throw Error('falta Playwright: npm i -g playwright && npx playwright install chromium'); } return pw.chromium.launch({ args }); };
