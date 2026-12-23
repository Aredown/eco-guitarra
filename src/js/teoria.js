// Teoría para practicar: grados, nombres bien escritos, acordes más sencillos, en qué tono está algo y qué acordes le tocan. Sin pantalla ni sonido, para poder probarlo solo.
import { TIPOS, lee, cifra, forma, jazz, sufijo } from './acordes.js'; import { ESTANDAR } from './digitacion.js';
const LETRA = { es: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], en: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] }, NAT = [0, 2, 4, 5, 7, 9, 11], mod = (x, n = 12) => (x % n + n) % n;
const alt = (i, pc) => { const d = mod(pc - NAT[i] + 6) - 6; return d; }, pinta = (i, pc, l) => { const d = alt(i, pc); return Math.abs(d) > 1 ? null : LETRA[l][i] + (d > 0 ? '♯' : d < 0 ? '♭' : ''); };
const SUELTA = [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [3, 6], [4, 7], [5, 8], [5, 9], [6, 10], [6, 11]].map(([i]) => i);
/** nota suelta, sin tono */
export const nota = (pc, l) => pinta(SUELTA[mod(pc)], mod(pc), l);
/** letras de una escala de 7 notas: la raíz que necesita menos alteraciones */
function letras(r, esc) { let m = null; for (let i = 0; i < 7; i++) { if (Math.abs(alt(i, r)) > 1) continue; const c = esc.reduce((s, x, k) => { const d = Math.abs(alt((i + k) % 7, mod(r + x))); return s + (d > 1 ? 9 : d); }, i === SUELTA[r] ? -.5 : 0); if (!m || c < m.c) m = { i, c }; } return m.i; }
export const ESCALAS = { mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], armonica: [0, 2, 3, 5, 7, 8, 11], dorico: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10], pentaM: [0, 2, 4, 7, 9], pentam: [0, 3, 5, 7, 10], blues: [0, 3, 5, 6, 7, 10] };
/** escalas para tocar encima de cada tono */
export const PARA = { mayor: ['mayor', 'pentaM'], menor: ['menor', 'pentam', 'blues'], armonica: ['armonica', 'pentam'], dorico: ['dorico', 'pentam', 'blues'], mixo: ['mixo', 'pentaM', 'blues'], frigio: ['frigio', 'pentam'] };
const GR = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'], PASO = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
/** notas de una escala: [{pc, gr, n}] con el nombre que le toca en ese tono */
export function escala(r, id, l) { const E = ESCALAS[id], base = E.length === 7 ? E : ESCALAS[id === 'pentaM' ? 'mayor' : 'menor'], i = letras(r, base); return E.map(x => { const pc = mod(r + x); return { pc, gr: GR[x], n: pinta((i + PASO[x]) % 7, pc, l) || nota(pc, l) }; }); }
/** notas de un acorde: grado, papel (0 fundamental, 1 tercera, 2 quinta, 3 séptima o sexta, 4 color) y nombre */
export function notasDe(n, l) {
  const a = lee(n); if (!a) return []; const I = TIPOS[a.q], men = I.includes(3) && !I.includes(4), i0 = SUELTA[a.r];
  return I.map(x => { let gr, pa, le; if (x === 0) [gr, pa, le] = ['1', 0, 0]; else if (x === 1) [gr, pa, le] = ['♭9', 4, 1]; else if (x === 2) [gr, pa, le] = [a.q === 'sus2' ? '2' : '9', a.q === 'sus2' ? 1 : 4, 1]; else if (x === 3) [gr, pa, le] = men ? ['♭3', 1, 2] : ['♯9', 4, 1]; else if (x === 4) [gr, pa, le] = ['3', 1, 2]; else if (x === 5) [gr, pa, le] = ['4', 1, 3]; else if (x === 6) [gr, pa, le] = ['♭5', 2, 4]; else if (x === 7) [gr, pa, le] = ['5', 2, 4]; else if (x === 8) [gr, pa, le] = ['♯5', 2, 4]; else if (x === 9) [gr, pa, le] = a.q === 'dim7' ? ['♭♭7', 3, 6] : a.q === '13' ? ['13', 4, 5] : ['6', 3, 5]; else [gr, pa, le] = [x === 10 ? '♭7' : '7', 3, 6]; const pc = mod(a.r + x); return { pc, gr, pa, n: pinta((i0 + le) % 7, pc, l) || nota(pc, l) }; });
}
/** nombre del acorde con la raíz ya escrita como toca en el tono */
export const conRaiz = (raiz, q) => raiz + sufijo(q);
const FACIL = { maj7: [''], 6: [''], add9: [''], maj9: ['maj7', ''], 9: ['7', ''], 13: ['7', ''], '7b9': ['7', ''], '7#9': ['7', ''], '7sus4': ['sus4', '7'], m7: ['m'], m6: ['m'], m9: ['m7', 'm'], mmaj7: ['m'], m7b5: ['dim'], dim7: ['dim'], 7: [''], sus4: [''], sus2: [''] };
/** acordes más sencillos que se pueden tocar en su lugar */
export function sencillos(n) { const a = lee(n); if (!a) return []; const o = (FACIL[a.q] || []).map(q => cifra(a.r, q)); if (a.q === 'm7b5') o.unshift(cifra(mod(a.r + 3), 'm')); return o; }
/** esfuerzo para la mano: dedos, cejilla y lo lejos que está */
export const esfuerzo = s => { const d = new Set(s.g.filter(x => x)), ce = [1, 2, 3, 4].some(k => s.g.filter(x => x === k).length > 1), p = s.f.filter(x => x > 0); return d.size + (ce ? 1.6 : 0) + (p.length ? (Math.max(...p) - Math.min(...p)) * .5 + Math.max(...p) * .12 : 0); };
/** dedos para una forma cualquiera, o null si no se puede */
function dedos(f) { const l = f.map((v, s) => ({ v, s })).filter(z => z.v > 0).sort((a, b) => a.v - b.v || a.s - b.s), g = Array(6).fill(0); if (!l.length) return g; const mn = l[0].v; let u = 0; if (l.length > 4 && !l.filter(z => z.v === mn)[1]) return null; const ce = l.length > 4 ? l.filter(z => z.v === mn) : null; if (ce) { const a = ce[0].s, b = ce.at(-1).s; for (let s = a; s <= b; s++) if (f[s] >= 0 && f[s] < mn) return null; } for (const z of l) { if (ce?.includes(z)) { g[z.s] = 1; u = 1; continue; } u = Math.max(u + 1, 1 + z.v - mn); if (u > 4) return null; g[z.s] = u; } return g; }
const memo = new Map();
/** la forma más fácil que todavía suena a ese acorde: de 3 a 5 cuerdas juntas hasta la primera, cerca de la cejuela */
export function facil(n) {
  const a = lee(n); if (!a) return null; const c = cifra(a.r, a.q); if (memo.has(c)) return memo.get(c); if (a.q === '5') return forma(c); const I = TIPOS[a.q], ha = new Set(I.map(x => mod(x + a.r))), pide = I.filter(x => !(x === 7 && I.length > 2)).map(x => mod(x + a.r)); let m = null;
  const prueba = s => { if (!s || new Set(s.f.filter(v => v >= 0)).size === 0) return; const v = esfuerzo(s) - s.f.filter(z => z >= 0).length * .3 + (s.p.find(z => z) % 12 === a.r ? 0 : .8); if (!m || v < m.v - 1e-9) m = { v, s }; };
  for (let ini = 1; ini <= 3; ini++) for (let lo = 0; lo <= 1; lo++) { const op = []; for (let s = ini; s < 6; s++) op.push([0, ...[1, 2, 3].map(k => lo + k)].filter(v => ha.has((ESTANDAR[s] + v) % 12))); if (op.some(o => !o.length)) continue; const f = Array(6).fill(-1), va = s => { if (s === 6) { const pc = new Set(f.map((v, i) => v < 0 ? -1 : (ESTANDAR[i] + v) % 12)); if (!pide.every(x => pc.has(x))) return; const g = dedos(f); if (g) prueba({ f: [...f], g, n: c, p: f.map((v, i) => v < 0 ? 0 : ESTANDAR[i] + v) }); return; } for (const v of op[s - ini]) { f[s] = v; va(s + 1); } f[s] = -1; }; va(ini); }
  const F = forma(c, true); if (F && F.p.filter(z => z).every(z => ha.has(z % 12))) { const v = esfuerzo(F) - F.f.filter(z => z >= 0).length * .3 - .8; if (!m || v <= m.v) m = { v, s: F }; } memo.set(c, m?.s || F); return m?.s || F;
}
/** maneras de tocarlo, sin repetir: normal, fácil y de jazz */
export function maneras(n) { const o = [], mete = (id, s) => { if (s && !o.some(z => z.s.f.join() === s.f.join())) o.push({ id, s }); }, N = forma(n), Fa = facil(n), J = jazz(n); if (Fa && esfuerzo(Fa) < esfuerzo(N) - .4) mete('facil', Fa); mete(J && N.f.join() === J.f.join() ? 'jazz' : 'normal', N); mete('jazz', J); return o; }
// ---------- en qué tono está
const PESO = { mayor: [6.4, 2.2, 3.5, 2.3, 4.4, 4.1, 2.5, 5.2, 2.4, 3.7, 2.3, 2.9], menor: [6.3, 2.7, 3.5, 5.4, 2.6, 3.5, 2.5, 4.8, 4, 2.7, 3.3, 3.2] }, EXTRA = { mayor: 0, menor: 0, armonica: -.05, mixo: -.09, dorico: -.1, frigio: -.13 };
/** w: cuánto se oyó cada una de las 12 notas; ini y fin: primera y última. Devuelve los tonos del más al menos probable: {r, id, den, tot, v} */
export function tonos(w, ini = null, fin = null) {
  const tot = w.filter(x => x > 0).length, S = w.reduce((a, b) => a + b, 0) || 1, u = w.map(x => Math.sqrt(x / S)), U = u.reduce((a, b) => a + b, 0) || 1, o = []; if (!tot) return [];
  for (const id in EXTRA) { const E = ESCALAS[id], P = PESO[E.includes(4) ? 'mayor' : 'menor'], mx = Math.max(...P); for (let r = 0; r < 12; r++) { let den = 0, v = EXTRA[id]; for (let k = 0; k < 12; k++) { if (!u[k]) continue; const g = mod(k - r), e = E.includes(g), q = u[k] / U; if (e) den++; v += e ? q * (.55 + .45 * P[g] / mx) : -q * 1.3; } if (fin === r) v += .1; if (ini === r) v += .04; if (!w[r]) v -= .07; if (w[mod(r + (E.includes(4) ? 4 : 3))]) v += .02; o.push({ r, id, den, tot, v }); } }
  return o.sort((a, b) => b.v - a.v);
}
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], USA = { mayor: [0, 3, 4, 5], menor: [0, 3, 4, 5, 6], armonica: [0, 3, 4, 5], dorico: [0, 2, 3, 6], mixo: [0, 3, 6], frigio: [0, 1, 6] };
/** acordes que salen de ese tono. septima: con cuatro notas */
export function acordesDe(r, id, l, septima = false) {
  const E = ESCALAS[id], esc = escala(r, id, l); return E.map((x, i) => { const I = [0, 2, 4, ...(septima ? [6] : [])].map(k => mod(E[(i + k) % 7] - x)), busca = v => Object.keys(TIPOS).find(q => TIPOS[q].length === v.length && v.every(y => TIPOS[q].includes(y))), q = busca(I) ?? busca(I.slice(0, 3)) ?? '', men = I[1] === 3, dim = men && I[2] === 6; return { n: cifra(mod(r + x), q), t: conRaiz(esc[i].n, q), rom: (men ? ROM[i].toLowerCase() : ROM[i]) + (dim ? (q === 'm7b5' ? 'ø' : '°') : I[2] === 8 ? '+' : ''), usa: USA[id].includes(i), pc: TIPOS[q].map(y => mod(y + r + x)) }; });
}
/** qué acorde forman esas notas si suenan juntas. bajo: la más grave, si se sabe */
export function juntas(pcs, bajo = null) {
  const s = new Set(pcs); if (s.size < 2) return []; const o = []; for (let r = 0; r < 12; r++) for (const q in TIPOS) { const c = TIPOS[q].map(x => mod(x + r)); if (![...s].every(x => c.includes(x))) continue; const f = c.filter(x => !s.has(x)); if (f.length > 1 || f.length && (f[0] !== mod(r + 7) || s.size < 3)) continue; if (s.size === 2 && q !== '5') continue; o.push({ n: cifra(r, q), v: f.length * 2 + c.length * .1 + (bajo === r ? -1.5 : 0) + (/^(6|m6|sus2|7sus4)$/.test(q) ? .6 : 0) }); }
  return o.sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.n);
}
