// Arma clasicas.json: 200 piezas de Mutopia con repeticiones, licencia, tempo, digitación, dificultad y créditos revisados.
// uso: node canciones.mjs CARPETA_VOL SALIDA.json REPO_MUTOPIA      (VER=1 imprime la tabla de revisión)
import fs from 'node:fs'; import path from 'node:path';
import { vol, ficha, limpia, corrida } from './leer.mjs'; import { digita, ESTANDAR } from '../../src/js/digitacion.js';
import { AUTOR, MURIO, FUERA, TITULO, TEMPO } from './catalogo.mjs'; import { rasgos, modelo } from './dificultad.mjs';
const [D, O, M] = process.argv.slice(2), Q = 48, RUTA = {}, CUPO = [68, 84, 48];
for (const e of fs.readdirSync(path.join(M, 'ftp'), { recursive: true })) if (/\.i?ly$|\.lyi$/.test(e)) RUTA[e.replace(/\.[^.]+$/, m => m === '.ly' ? '' : m.slice(0, -2)).replace(/[^\w.-]+/g, '_')] = ['ftp/' + path.dirname(e), path.join(M, 'ftp', e)];
const LIC = { 'CC0-1.0': 'CC0', 'CC-BY-4.0': 'CC BY 4.0', 'CC-BY-SA-4.0': 'CC BY-SA 4.0' };
/** la licencia sale del encabezado de la propia partitura; si no dice nada claro, la pieza no entra */
export const licencia = ly => { const h = ficha(ly); return LIC[h.license] || (!h.license && /Attribution-ShareAlike 3\.0/.test(ly) ? 'CC BY-SA 3.0' : null); };
/** versión que menciona el pie de la hoja, cuando no es la del encabezado */
const pie = (ly, lic) => { const v = lic.match(/\d\.\d/)?.[0], m = [...ly.matchAll(/licenses\/by(?:-sa)?\/(\d\.\d)/g)].map(x => x[1]); return v && m.length && !m.includes(v) ? lic.replace(v, m[0]) : null; };
const MARCA = [[/prest/i, 152], [/vivace|viva/i, 132], [/allegretto|marcia/i, 96], [/moderato/i, 92], [/allegro/i, 116], [/andantino/i, 80], [/andante/i, 72], [/largh|grave|adagio|largo|lento/i, 52], [/maestoso|grazioso/i, 84], [/vals|waltz/i, 132], [/men?uet|minuet/i, 112]];
/** [negras por minuto, de dónde]: lo que marca la partitura (en \midi o en la música), o si no, la palabra (Andante...) */
function tempo(s, sig, ly) {
  const u = { 1: 4, 2: 2, 4: 1, 8: .5, 16: .25 }, t = ly.replace(/%\{[\s\S]*?%\}/g, '').replace(/%.*$/gm, ''), f = (a, p, n) => u[a] * (p ? 1.5 : 1) * n;
  const w = [...t.matchAll(/tempoWholesPerMinute\s*=\s*#\(ly:make-moment\s+(\d+)[ /]+(\d+)/g)].map(m => f(m[2], 0, m[1])), m = [...t.matchAll(/\\tempo\s*(?:"[^"]*"|\\markup\s*\{[^}]*\})?\s*(\d+)(\.?)\s*=\s*(\d+)/g)].map(m => f(m[1], m[2], +m[3])), n = [...w, ...m];
  if (n.length) return [n.at(-1), 'marca'];
  const pal = [...s.T, ...s.X].map(x => x[1]).concat(s.P.piece || '').join(' '); for (const [r, v] of MARCA) if (r.test(pal)) return [sig[1] === 8 ? v * .75 : v, 'palabra']; return [sig[1] === 8 ? 66 : 88, 'supuesto'];
}
/** "Fine" y "D.C." escritos en la partitura: se vuelve al principio y se acaba en el Fine */
function dacapo(s) {
  const X = [...s.X, ...s.T].sort((a, b) => a[0] - b[0]), f = X.find(x => /^\W*fin(e|\.)?\W*$/i.test(x[1])), c = X.findLast(x => /\bD\.? ?[CS]\b|da capo|dal segno|to scripts\.segno/i.test(x[1])), g = c && X.find(x => /^scripts\.segno$/.test(x[1]) && x[0] < c[0]), desde = g ? { desde: g[0] } : {}, p = g ? 0 : s.L[0] || 0; if (!f || !c || c[0] < f[0] || /coda/i.test(c[1])) return null;
  const bo = [...s.rep.flatMap(r => [r.a[0], r.b[0]])], cortes = [...s.L, ...bo].sort((a, b) => a - b); if (bo.includes(f[0]) && f[0] > 0) return { fin: f[0], ...desde };
  let fin = cortes.find(x => x > f[0] + 1e-6); if (!fin || fin >= cortes.at(-1)) return null; if (!bo.includes(fin) && fin - p > f[0]) fin -= p; return { fin, ...desde };   // la anacrusa que sigue al Fine ya es de otra parte
}
/** la melodía: en cada compás manda la voz más aguda; de cada golpe, su nota de arriba, sin las que quedan debajo de una nota que sigue sonando */
const melodia = (N, B) => {
  let top = -1, fin = 0, a = 0; const by = new Map(), media = l => l.reduce((s, n) => s + n.p, 0) / l.length;
  for (const l of B) { const b = a + l, C = N.filter(n => !n.gr && n.t >= a - .01 && n.t < b - .01), V = new Map(); a = b; for (const n of C) for (const v of n.vs) (V.get(v) || V.set(v, []).get(v)).push(n);
    const alta = [...V].filter(([, x]) => x.length > 1 || V.size === 1 || x[0].d >= l * .4).sort((x, y) => media(y[1]) - media(x[1]))[0]?.[1] || C, piso = Math.min(...alta.map(n => n.p)), centro = media(alta) - 4;
    for (const n of C) { if ((!alta.includes(n) && n.p < piso) || (new Set(n.vs).size > 1 && n.p < centro)) continue; const k = n.t.toFixed(3); if (!by.has(k) || by.get(k).p < n.p) by.set(k, n); } }
  for (const n of [...by.values()].sort((a, b) => a.t - b.t)) { if (n.t < fin - .05 && n.p < top - 2) continue; n.mel = 1; top = n.p; fin = n.t + n.d; }
};
const cand = [], fuera = [];
for (const d of fs.readdirSync(D).sort()) {
  const no = FUERA.find(([r]) => r.test(d)); if (no) { fuera.push([d, no[1]]); continue; }
  if ((MURIO[d.split('_')[0]] || 0) >= 1926) { fuera.push([d, 'el autor murió en 1926 o después']); continue; }
  const fv = ['y.vol', 'x.vol'].map(x => path.join(D, d, x)).find(x => fs.existsSync(x)), S = fv ? vol(fv) : []; if (!S.length || !RUTA[d]) { fuera.push([d, 'sin notas']); continue; }
  const ly = fs.readFileSync(RUTA[d][1], 'utf8'), h = ficha(ly), lic = licencia(ly); if (!lic) { fuera.push([d, 'licencia no permitida o no clara: ' + h.license]); continue; }
  const r = TITULO.find(([r]) => r.test(d)); if (!r) { fuera.push([d, 'sin título en el catálogo']); continue; }
  const m = d.match(r[0]), da = i => typeof r[1] === 'function' ? r[1](m, i) : r.slice(1), op0 = (da(0) || [])[2] || {};
  // varias \score: o son piezas distintas, o una es la de escuchar (completa) y otra la de imprimir
  let sc = S.map(s => ({ s, n: s.N.length })); if (op0.solo) sc = sc.filter(x => (x.s.P.piece || '').includes(op0.solo));
  const suelta = /MethodPreludes|SixVariations/.test(d), piezas = suelta ? sc : [sc.reduce((a, b) => b.s.rep.length > a.s.rep.length || (b.s.rep.length === a.s.rep.length && b.n > a.n) ? b : a)];
  piezas.forEach((x, i) => {
    const T = da(i); if (!T) { fuera.push(suelta ? [`${d} ${i + 1}`, 'no es otra pieza: es la partitura de MIDI con todas las anteriores pegadas'] : [d, 'sin título en el catálogo']); return; } const op = { ...T[2], ...(TEMPO[T[0]] && { bpm: TEMPO[T[0]] }) };
    // repeticiones escritas solo con la barra (\bar ":|."), que LilyPond no cuenta como repetición
    if (op.rep) x.s.rep = [...x.s.rep, ...op.rep.map(([a, b]) => ({ a: [a, 0], n: 2, alt: [], b: [b, 0] }))].sort((p, q) => p.a[0] - q.a[0]);
    const dc = op.da === 0 ? null : op.da || dacapo(x.s), s = corrida(x.s, { sinRep: op.sinRep, da: dc }), todos = limpia(s); let st = todos.filter(a => a.n.length > 12); if (!st.length) return;
    if (st.length > 2) st = st.sort((a, b) => b.n.length - a.n.length).slice(0, 2); if (st.length === 1 && todos.length > 1) for (const a of todos) if (a !== st[0]) st[0].n.push(...a.n);
    const duo = st.length === 2; if (duo) { const pr = a => a.n.reduce((q, n) => q + n.p, 0) / a.n.length; st.sort((a, b) => pr(b) - pr(a)); }
    const N = st.flatMap((a, k) => a.n.map(n => ({ t: n.t, d: Math.max(.06, n.d), p: n.p, gr: n.gr ? 1 : 0, g: n.h.F, s: n.h.S ? 6 - n.h.S : undefined, k, vs: n.vs || [n.v] })));
    for (const n of N) { if (n.g > 4 || n.g < 0) delete n.g; if (n.s < 0 || n.s > 5) delete n.s; }
    const ini = Math.max(0, -Math.min(...N.map(n => n.t))); for (const n of N) n.t += ini;   // adornos antes del primer tiempo
    const lo = Math.min(...N.map(n => n.p)), afin = lo < 40 ? [38, 45, 50, 55, 59, 64] : ESTANDAR; let sube = 0; for (const n of N) if (n.p < 38) { n.p += 12; sube++; }
    // compases: donde la partitura pone la barra; el compás de la pieza es el que más dura
    const fin = Math.max(...N.map(n => n.t + n.d)), L = s.L.map(l => [l[0] + ini, l[1], l[2]]).filter((l, k) => k === 0 || l[0] < fin - .02); if (!L.length || L[0][0] > .01) L.unshift([0, ...(L[0]?.slice(1) || [4, 4])]);
    if (L.length > 12 && fin / L.length < 1) { const [, u, v] = L[0], bl = u * 4 / v; L.length = 0; for (let t = 0; t < fin - .02; t += bl) L.push([t, u, v]); }   // cadencia sin barras: cuadrícula pareja
    const B = [], cm = []; L.forEach(([a, u, v], k) => { const bl = u * 4 / v, b = L[k + 1]?.[0] ?? Math.max(a + bl, fin), q = Math.round((b - a) / bl); if (q > 1 && Math.abs((b - a) / bl - q) < .01) for (let z = 0; z < q; z++) { B.push(bl); cm.push([u, v]); } else { B.push(b - a); cm.push([u, v]); } });
    const pesa = {}; B.forEach((l, k) => { const y = cm[k].join('/'); pesa[y] = (pesa[y] || 0) + l; }); const sig = Object.entries(pesa).sort((a, b) => b[1] - a[1])[0][0].split('/').map(Number);
    const cambios = []; cm.forEach((c, k) => { if (!k || c.join() !== cm[k - 1].join()) cambios.push([k, ...c]); });
    const te = op.bpm ? [op.bpm, 'a mano'] : tempo(x.s, sig, ly); cand.push({ d, i, te: te[1], tr: s.tr, ini, pie: pie(ly, lic), es: T[0], en: T[1], op, lic, h, N, sig, cambios, bpm: Math.round(te[0]), pal: [...x.s.T, ...x.s.X].map(z => z[1]).find(w => MARCA.some(([r]) => r.test(w))) || x.s.P.piece || '', afin, B, duo, fin, dc, sube, rep: x.s.rep.length, esc: st.map(a => a.esc) });
  });
}
for (const c of cand) {
  let err = 0; for (const k of c.duo ? [0, 1] : [0]) { const l = c.N.filter(n => n.k === k), f = digita(l, c.afin); err += f.length; for (const n of f) n.x = 1; if (k === 0) melodia(l, c.B); }
  c.N = c.N.filter(n => !n.x).sort((a, b) => a.t - b.t || a.p - b.p); c.err = err / c.N.length; c.seg = c.fin * 60 / c.bpm; c.ra = rasgos(c);
  // los tempos de muchas partituras son del reproductor, no de concierto: nadie toca una lección fácil a 9 notas por segundo
  const tope = c.op.g < 3.4 ? 4.8 : c.op.g < 6.2 ? 6.2 : 8; if (!c.op.bpm && c.ra.nps > tope) { c.bpm = Math.round(c.bpm * tope / c.ra.nps); c.te += ' con tope'; c.seg = c.fin * 60 / c.bpm; c.ra = rasgos(c); }
}
// dificultad: el grado conocido de cada pieza, afinado con lo que de verdad piden las notas (velocidad, cambios, cejillas, voces, trastes altos)
const mo = modelo(cand.filter(c => c.op.g)); for (const c of cand) { c.mod = mo(c.ra); c.dif = +(c.op.g ? .68 * c.op.g + .32 * c.mod : c.mod).toFixed(2); }
const ok = []; for (const c of cand) { const w = c.op.no || (c.err >= .02 ? `no cabe en la mano (${(c.err * 100).toFixed(1)} % de las notas)` : c.N.length < 40 ? 'muy corta' : (c.N.length > 2300 && !c.op.fam) || c.seg > 430 ? `muy larga (${c.N.length} notas, ${Math.round(c.seg)} s)` : ''); if (w) fuera.push([c.d + (c.i ? ' ' + c.i : ''), w]); else ok.push(c); }
// repetidas: mismas notas con dos títulos
const huella = c => c.N.filter(n => !n.gr).slice(0, 60).map(n => n.p); const unicas = []; for (const c of [...ok].sort((a, b) => (b.op.fam || 0) - (a.op.fam || 0) || a.duo - b.duo)) { const a = huella(c), z = unicas.find(u => { const b = huella(u); return Math.abs(a.length - b.length) < 3 && a.filter((p, i) => p === b[i]).length > a.length * .9; }); if (z) fuera.push([c.d, 'repetida: mismas notas que ' + z.es]); else unicas.push(c); }
// 200: primero las famosas y luego, en cada nivel, las que más valen: autores principales, con dedos escritos, de largo razonable
const NIV = c => c.dif < 3.45 ? 0 : c.dif < 6.05 ? 1 : 2, vale = c => (c.op.fam ? 9 : 0) + (c.op.q || 0) + (/Tarrega|Bach|Sor|Carcassi|Granados|Faure|Milan|Sanz|Giuliani|Aguado/.test(c.d) ? 1.2 : 0) + (/CarcassiM_O60|SorF_O(60|35|6)_/.test(c.d) ? 1 : 0) + (/BWV1087/.test(c.d) ? -3 : 0) + (/monfer/.test(c.d) ? -.8 : 0) + (/horetzky/.test(c.d) && /\(n\.º/.test(c.es) ? -.6 : 0) - (c.seg > 300 ? .8 : 0) - (c.seg < 20 ? .8 : 0);
const G = [[], [], []]; for (const c of unicas) G[NIV(c)].push(c); let el = [];
G.forEach((g, k) => { const va = {};   // variedad: de una misma colección larga no entran todas
  const l = g.map((c, i) => { const o = c.d.split('_').slice(0, 2).join('_'), v = va[o] = (va[o] || 0) + 1; return { c, q: vale(c) + (i % 7) * .01 - Math.max(0, v - 11) * .16 }; }).sort((a, b) => b.q - a.q); l.forEach(({ c }, i) => { c.lv = k + 1; if (i < CUPO[k]) el.push(c); else (c.sobra = i); }); });
for (const c of unicas.filter(c => !el.includes(c)).sort((a, b) => a.sobra - CUPO[a.lv - 1] - b.sobra + CUPO[b.lv - 1])) { if (el.length < 200) el.push(c); else fuera.push([c.d + (c.i ? ' ' + c.i : ''), 'sirve, pero ya hay 200 (queda de reserva)']); }
el.sort((a, b) => a.lv - b.lv || a.dif - b.dif);
console.log('candidatas', cand.length, 'sirven', ok.length, 'sin repetidas', unicas.length, 'por nivel', G.map(g => g.length), 'elegidas', el.length, [1, 2, 3].map(k => el.filter(c => c.lv === k).length), el.reduce((a, c) => a + c.N.length, 0), 'notas');
/** clave de la pieza: con ella se guarda el avance de cada persona, así que las de la primera versión publicada no se cambian */
const VIEJAS = { sor_op2_1: '1', sor_op2_2: '2', sor_op2_3: '3', sor_op_1_4: '4', sor_op_1_6: '6', sor_op_1_5_2: '2-2' };
const idDe = c => { const k = c.d.split('_').pop().replace(/[^\w-]/g, '') + (c.i || ''), b = path.basename(RUTA[c.d][1], '.ly'); return VIEJAS[b] || (/^\d$/.test(k) ? b : k); };
const out = el.map(c => {
  const a = c.op.by || AUTOR[c.d.split('_')[0]], by = Array.isArray(a) ? a : [a, a], n = []; let u = 0;
  for (const x of c.N) { const t = Math.round(x.t * Q); n.push(t - u, Math.max(2, Math.round(x.d * Q)), ((x.s * 20 + x.f) * 5 + x.g) * 4 + (x.gr ? 2 : 0) + ((c.duo ? x.k === 0 : x.mel) ? 1 : 0)); u = t; }
  const b = []; let ac = 0, ua = 0; for (const l of c.B) { ac += l; const z = Math.round(ac * Q) - ua; ua += z; if (b.length && b.at(-2) === z) b[b.length - 1]++; else b.push(z, 1); }
  return { id: idDe(c), es: c.es, en: c.en, by, lv: c.lv, dif: c.dif, bpm: c.bpm, sig: c.sig, ...(c.cambios.length > 1 && { cm: c.cambios }), ...(c.afin[0] === 38 && { afin: 'dropD' }), ...(c.duo && { duo: 1 }), ...(c.op.fam && { fam: 1 }), b, cr: [(c.h.maintainer?.replace(/\s*<.*/, '') || c.h.enteredby || '').replace(/^jeff covey$/i, 'Jeff Covey'), c.lic, RUTA[c.d][0], c.h.id || '', ...(c.pie ? [c.pie] : [])], n };
});
const ids = new Set(); for (const o of out) { let k = o.id, i = 2; while (ids.has(k)) k = o.id + '-' + i++; ids.add(o.id = k); }
// de dónde salió cada cosa (para coteja.mjs): archivo del repositorio y trozos [desde, hasta, lugar] en negras
fs.writeFileSync(path.join(D, '../mapa.json'), JSON.stringify(Object.fromEntries(out.map((o, k) => [o.id, { d: el[k].d, ly: RUTA[el[k].d][1], tr: el[k].tr, ini: el[k].ini, sube: el[k].sube }]))));
fs.writeFileSync(O, '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
fs.writeFileSync(O.replace('.json', '-fuera.txt'), 'Partituras de guitarra de Mutopia que no están en clasicas.json y por qué.\n\n' + fuera.sort((a, b) => /reserva/.test(a[1]) - /reserva/.test(b[1]) || (a[0] < b[0] ? -1 : 1)).map(x => x.join(': ')).join('\n') + '\n');
if (process.env.VER) { const q = {}; for (const c of el) q[c.te] = (q[c.te] || 0) + 1; console.log('tempos', q); }
if (process.env.VER) for (const c of el.concat(process.env.VER > 1 ? unicas.filter(c => !el.includes(c)) : [])) console.log([el.includes(c) ? c.lv : '-', c.dif, 'g' + (c.op.g ?? '?'), 'm' + c.mod.toFixed(1), c.bpm, c.te.replace(/ /g, '-'), c.sig.join('/'), c.pal.slice(0, 14), c.N.length + 'n', Math.round(c.seg) + 's', 'r' + c.ra.nps.toFixed(1), 'max' + c.ra.max, c.dc ? 'DC' + c.dc.fin : '', c.afin[0] === 38 ? 'D' : '', c.sube ? 'sube' + c.sube : '', c.es, '|', c.d.slice(0, 22)].join(' '));
