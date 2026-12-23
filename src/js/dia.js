// El entrenamiento de cada día: qué pasos tocan, cuáles ya se hicieron y cuántos días seguidos van. Se queda en el aparato.
import { lee, pon } from './guarda.js';
export const RUTINA = { 5: ['afina', 'cambios', 'cancion'], 15: ['afina', 'calienta', 'cambios', 'notas', 'oido', 'cancion'] }, META = 3;
export const fecha = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
/** número de día: sirve para que cada día toque algo distinto */
export const numero = (f = fecha()) => Math.round(Date.parse(f + 'T00:00:00Z') / 864e5);
export function estado(f = fecha()) { const d = lee('dia', null), r = lee('racha', { n: 0, u: '' }), v = r.u ? numero(f) - numero(r.u) : 9, h = d?.f === f ? d.h : {}; return { f, h, racha: v === 0 || v === 1 ? r.n : 0, cuenta: v === 0, largo: lee('largo', 5), faltan: Math.max(0, META - Object.keys(h).length) }; }
/** apunta un paso; el día cuenta para la racha con tres */
export function hecho(id, f = fecha()) { const e = estado(f); if (e.h[id]) return; e.h[id] = 1; pon('dia', { f, h: e.h }); if (Object.keys(e.h).length >= META && !e.cuenta) pon('racha', { n: e.racha + 1, u: f }); }
