// Agregar canciones: tablatura (Guitar Pro), partitura (MusicXML), MIDI, audio o una pestaña. Todo se lee en el aparato; cada lector se baja solo si se usa.
import { arma, claro } from './importa-pieza.js'; import { guarda } from './guarda.js';
const respira = () => new Promise(r => setTimeout(r, 30));
const limpio = n => n.replace(/\.[^.]{1,8}$/, '').replace(/[_\s]+/g, ' ').trim() || '?';
/** a veces el archivo está en la nube y el sistema no lo entrega */
const bytes = async (file, h) => { try { return new Uint8Array(await file.arrayBuffer()); } catch (e) { console.warn(e); throw claro(h.T.iNube); } };
/** qué es, por lo que trae adentro y no por su nombre */
function tipo(b) {
  const s = String.fromCharCode(...b.subarray(0, 64)); if (s.startsWith('MThd') || s.startsWith('RIFF') && s.slice(8, 12) === 'RMID') return 'midi'; if (/^BCF[ZS]/.test(s)) return 'gpx'; if (/^.FICHIER GUITAR/s.test(s)) return 'gp5'; if (s.startsWith('PK')) { const t = new TextDecoder('latin1').decode(b.subarray(-2e4)) + new TextDecoder('latin1').decode(b.subarray(0, 2e4)); return /score\.gpif/.test(t) ? 'gp7' : 'mxl'; }
  if (/^(\xef\xbb\xbf|\xff\xfe|\xfe\xff)?\s*</.test(s.replace(/\0/g, ''))) return 'xml'; if (/^(ID3|OggS|fLaC|RIFF|\xff[\xe0-\xff])/.test(s) || s.slice(4, 8) === 'ftyp') return 'audio'; return null;
}
export async function archivo(file, h) {
  const { T } = h; h.progr(T.iLee, null); const b = await bytes(file, h), q = tipo(b) || (/^(audio|video)\//.test(file.type) || /\.(aiff?|caf|wma|amr|mp3|m4a|aac|webm|mkv|mov)$/i.test(file.name || '') ? 'audio' : null); if (!q) throw claro(T.iMala); if (q === 'audio') return (await import('./importa-audio.js')).audio(file, h, limpio(file.name || '')); await respira(); let P;
  try { P = q === 'midi' ? (await import('./importa-midi.js')).midi(b) : q === 'xml' || q === 'mxl' ? await import('./importa-xml.js').then(async X => X.musicxml(X.texto(q === 'mxl' ? await X.mxl(b) : b))) : (await import('./importa-gp.js')).gp(b, q); } catch (e) { console.warn(e); throw claro(T.iMal); }
  const L = P.pis.map((p, i) => ({ ...p, i, k: p.n.reduce((s, x) => s + !x.lig, 0) })).filter(p => p.k); if (!L.length) throw claro(T.iVacio);
  // una sola guitarra: esa. Si hay varias o ninguna, que la persona escoja (guitarras primero)
  const g = L.filter(p => p.nivel === 2), g1 = g.length ? g : L.filter(p => p.nivel); let e = g1.length === 1 ? g1[0] : L.length === 1 ? L[0] : null;
  if (!e) { const l = [...L].sort((a, b) => b.nivel - a.nivel || a.i - b.i), i = await h.elige(l.map(p => ({ nombre: p.nombre || T.iFam?.[p.fam] || `#${p.i + 1}`, n: p.k }))); e = l[i]; if (!e) return null; h.progr(T.iLee, null); await respira(); }
  let c; try { c = arma(P, e, { es: (P.tit || '').trim() || limpio(file.name || '') }); } catch (e) { console.warn(e); throw claro(T.iMal); } if (!c) throw claro(T.iVacio); await guarda(c); return c;
}
/** si por el botón de audio llega una tablatura, también se abre */
export async function audio(file, h) { const b = await bytes(file, h), q = tipo(b); return q && q !== 'audio' && !(q === 'xml' && /<html|<!doctype html|<head/i.test(new TextDecoder('latin1').decode(b.subarray(0, 2000)))) ? archivo(file, h) : (await import('./importa-audio.js')).audio(file, h, limpio(file.name || '')); }
export const pestana = async h => (await import('./importa-audio.js')).pestana(h);
