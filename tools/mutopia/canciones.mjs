// Arma songs.json: elige 200 piezas de Mutopia, con licencia revisada, digitación, dificultad y créditos.
// uso: node canciones.mjs CARPETA_VOL SALIDA.json REPO_MUTOPIA
import fs from 'node:fs'; import path from 'node:path';
import { vol, ficha, limpia } from './leer.mjs'; import { digita, ESTANDAR } from '../../src/js/digitacion.js';
const [D, O, M] = process.argv.slice(2), Q = 48, RUTA = {};
for (const e of fs.readdirSync(path.join(M, 'ftp'), { recursive: true })) if (/\.i?ly$|\.lyi$/.test(e)) RUTA[e.replace(/\.[^.]+$/, m => m === '.ly' ? '' : m.slice(0, -2)).replace(/[^\w.-]+/g, '_')] = 'ftp/' + path.dirname(e);
const NO = /^(Papezik|Burns|Brown|Gershwin|Olson|Lutkin|Worrall|Boismortier|Loeillet)/;   // autores vivos, dudosos o que no son de guitarra sola
const AUT = { AguadoD: 'Dionisio Aguado', Anonymous: ['Anónimo', 'Anonymous'], BachJS: 'J. S. Bach', BeethovenLv: 'Beethoven', BrahmsJ: 'Brahms', CarcassiM: 'Matteo Carcassi', CarulliF: 'Ferdinando Carulli', FaureG: 'Gabriel Fauré', FosterSC: 'Stephen Foster', GiulianiM: 'Mauro Giuliani', GranadosE: 'Enrique Granados', GruberFX: 'Franz Xaver Gruber', HoretzkyF: 'Felix Horetzky', JolyD: 'D. Joly', KnjzeF: 'František Kníže', KuffnerJ: 'Joseph Küffner', MatiegkaWT: 'Wenzel Matiegka', MilanL: 'Luis Milán', MozartWA: 'Mozart', SanzG: 'Gaspar Sanz', SorF: 'Fernando Sor', TarregaF: 'Francisco Tárrega', Traditional: ['Tradicional', 'Traditional'], VidalPA: 'Paul Vidal' };
const TIT = [ // [archivo, español, inglés, extra]
  [/spanish-romance/, 'Romance anónimo', 'Spanish Romance', { fam: 1, bpm: 84, lv: 2 }], [/recuerdos-a4/, 'Recuerdos de la Alhambra', 'Recuerdos de la Alhambra', { fam: 1, bpm: 76, lv: 3 }], [/capricho-arabe/, 'Capricho árabe', 'Capricho árabe', { fam: 1, bpm: 76, lv: 3 }],
  [/lagrima-duo/, 'Lágrima (dos guitarras)', 'Lágrima (guitar duet)', { fam: 1, bpm: 72, lv: 2 }], [/adelita$/, 'Adelita', 'Adelita', { fam: 1, bpm: 84, lv: 2 }], [/adelita-duo/, 'Adelita (dos guitarras)', 'Adelita (guitar duet)', { bpm: 80 }], [/claro-de-luna/, 'Claro de luna (arr. de Tárrega)', 'Moonlight Sonata (arr. Tárrega)', { fam: 1, bpm: 54, lv: 3 }],
  [/greensleeves_guitar/, 'Greensleeves con variaciones', 'Greensleeves with variations', { bpm: 100 }], [/Greensleaves/, 'Greensleeves', 'Greensleeves', { fam: 1, bpm: 96 }], [/fur-elise/, 'Para Elisa (dos guitarras)', 'Für Elise (guitar duet)', { fam: 1, bpm: 66 }], [/moonlight-guitar-duo/, 'Claro de luna (dos guitarras)', 'Moonlight Sonata (guitar duet)', { bpm: 52 }],
  [/pathetique/, 'Sonata Patética, Adagio (dos guitarras)', 'Pathétique Sonata, Adagio (guitar duet)', { bpm: 30 }], [/sym5/, null], [/Bach_Prelude_BWV999/, 'Preludio BWV 999', 'Prelude BWV 999', { fam: 1, bpm: 84 }], [/bach_air/, 'Aria en la cuerda de Sol (dos guitarras)', 'Air on the G String (guitar duet)', { fam: 1, bpm: 54, lv: 2 }], [/siciliano_bmv/, 'Siciliana BWV 1031 (dos guitarras)', 'Siciliano BWV 1031 (guitar duet)', { bpm: 50 }],
  [/wtk1-prelude1/, 'Preludio en Do, BWV 846 (dos guitarras)', 'Prelude in C, BWV 846 (guitar duet)', { fam: 1, bpm: 66, lv: 2 }], [/Bach_Preludio_BWV997/, null], [/997-01/, 'Suite BWV 997: Preludio', 'Suite BWV 997: Prelude', { bpm: 66 }], [/997-02/, 'Suite BWV 997: Fuga', 'Suite BWV 997: Fugue', { bpm: 60 }], [/997-03/, 'Suite BWV 997: Sarabanda', 'Suite BWV 997: Sarabande', { bpm: 46 }], [/997-04/, 'Suite BWV 997: Giga', 'Suite BWV 997: Gigue', { bpm: 60 }], [/997-05/, 'Suite BWV 997: Double', 'Suite BWV 997: Double', { bpm: 54 }],
  [/1006a_1g/, 'Suite BWV 1006a: Preludio', 'Suite BWV 1006a: Prelude', { bpm: 96 }], [/1006a_2g/, 'Suite BWV 1006a: Loure', 'Suite BWV 1006a: Loure', { bpm: 66 }], [/1006a_3g/, 'Suite BWV 1006a: Gavota en rondó', 'Suite BWV 1006a: Gavotte en Rondeau', { bpm: 112, fam: 1 }], [/1006a_4g/, 'Suite BWV 1006a: Minueto I', 'Suite BWV 1006a: Minuet I', { bpm: 112 }], [/1006a_5g/, 'Suite BWV 1006a: Minueto II', 'Suite BWV 1006a: Minuet II', { bpm: 112 }], [/1006a_6g/, 'Suite BWV 1006a: Bourrée', 'Suite BWV 1006a: Bourrée', { bpm: 120 }], [/1006a_7g/, 'Suite BWV 1006a: Giga', 'Suite BWV 1006a: Gigue', { bpm: 90 }],
  [/1087-0(\d)/, m => [`Canon n.º ${m[1]}, BWV 1087`, `Canon No. ${m[1]}, BWV 1087`, { bpm: 60 }]], [/bwv-988/, null], [/LullabyBrahms/, 'Canción de cuna de Brahms', "Brahms' Lullaby", { fam: 1, bpm: 76 }], [/brahms-vals(\d)/, m => [`Vals op. 39 n.º ${m[1]}`, `Waltz Op. 39 No. ${m[1]}`, { bpm: 108 }]],
  [/carulli-duet/, 'Dúo en Sol (dos guitarras)', 'Duet in G (two guitars)', { bpm: 84 }], [/carulli-fughetta/, 'Fughetta (dos guitarras)', 'Fughetta (two guitars)', { bpm: 72 }], [/pavane50/, 'Pavana (dos guitarras)', 'Pavane (two guitars)', { fam: 1, bpm: 66 }], [/dolly_berceuse/, 'Dolly: Berceuse (dos guitarras)', 'Dolly: Berceuse (two guitars)', { bpm: 72 }], [/faure-sicilienne/, 'Siciliana op. 78', 'Sicilienne Op. 78', { bpm: 60 }],
  [/oldfolks/, 'Old Folks at Home con variaciones', 'Old Folks at Home with variations', { bpm: 84 }], [/oriental-duo/, 'Danza española n.º 2, Oriental (dos guitarras)', 'Spanish Dance No. 2, Oriental (guitar duet)', { fam: 1, bpm: 80 }], [/stille-nacht/, 'Noche de paz', 'Silent Night', { fam: 1, bpm: 84 }], [/stille-orig/, 'Noche de paz (versión original, dos guitarras)', 'Silent Night (original version, two guitars)', { bpm: 56 }],
  [/Tyrolienne/, 'Tirolesa', 'Tyrolienne', { bpm: 72 }], [/SixStudies([A-F])/, m => [`Estudio progresivo n.º ${m[1].charCodeAt() - 64}`, `Progressive Study No. ${m[1].charCodeAt() - 64}`, {}]], [/12monfer([A-L])/, m => [`Monferrina n.º ${m[1].charCodeAt() - 64}`, `Monferrina No. ${m[1].charCodeAt() - 64}`, { bpm: 72 }]], [/air-varie/, 'Aire variado', 'Air varié', { bpm: 72 }],
  [/Matiegka2/, 'Rondó', 'Rondo', {}], [/Matiegka3/, 'Andante', 'Andante', { bpm: 66 }], [/Matiegka4/, 'Minueto', 'Minuet', { bpm: 112 }], [/Matiegka5/, 'Siciliana', 'Siciliano', { bpm: 50 }], [/milan-pavan2/, 'Pavana II', 'Pavan II', { fam: 1, bpm: 96 }], [/guitar-duo-complete/, 'Estrellita (Ah, vous dirai-je, Maman)', 'Twinkle, Twinkle (Ah, vous dirai-je, Maman)', { bpm: 84, fam: 1, lv: 2 }], [/guitar-duo-varV/, null],
  [/sanz-1/, 'Preludio', 'Preludio', { bpm: 72 }], [/RedAppleRag/, 'Red Apple Rag', 'Red Apple Rag', { bpm: 100 }], [/soldiers-joy/, "Soldier's Joy", "Soldier's Joy", { bpm: 96 }], [/Vidal/, 'Folías de España con variaciones', "Air des Folies d'Espagne", { bpm: 84 }], [/recuerdos-let/, null],
  [/aguado-op11n(\d+)/, m => [`Las favoritas, contradanza n.º ${+m[1]}`, `Les Favorites, Contredanse No. ${+m[1]}`, {}]], [/aguado-op03n(\d+)/, m => [`Pequeña pieza op. 3 n.º ${+m[1]}`, `Little Piece Op. 3 No. ${+m[1]}`, {}]], [/aminor-study/, 'Estudio en La menor', 'Study in A Minor', {}], [/g-major-allegro/, 'Allegro en Sol', 'Allegro in G', {}],
  [/carcassi-op1n0(\d)/, m => [`Sonatina op. 1 n.º ${m[1]}`, `Sonatina Op. 1 No. ${m[1]}`, {}]], [/carcassi-op26-0(\d)/, m => [`Capricho op. 26 n.º ${m[1]}`, `Caprice Op. 26 No. ${m[1]}`, {}]], [/carcassi-op60-(\d+)/, m => [`Estudio op. 60 n.º ${+m[1]}`, `Study Op. 60 No. ${+m[1]}`, {}]], [/CarcassiMethodPreludes/, (m, i) => [`Preludio n.º ${i + 1} del Método op. 59`, `Prelude No. ${i + 1} from the Method, Op. 59`, {}]], [/TwoMinorPreludes/, null],
  [/Op100No(\d+)/, m => [`Estudio op. 100 n.º ${m[1]}`, `Study Op. 100 No. ${m[1]}`, {}]], [/O127_/, 'Serenata op. 127, Maestoso', 'Serenade Op. 127, Maestoso', {}], [/giuliani-op15/, 'Sonata op. 15', 'Sonata Op. 15', {}], [/op1n10/, 'Estudio op. 1 n.º 10', 'Study Op. 1 No. 10', {}], [/SixVariations/, (m, i) => i ? [`Variación op. 38 n.º ${i}`, `Variation Op. 38 No. ${i}`, {}] : ['Tema de las variaciones op. 38', 'Theme from the Variations Op. 38', {}]],
  [/giuliani-op50n(\d+)/, m => [`La mariposa op. 50 n.º ${+m[1]}`, `Le Papillon Op. 50 No. ${+m[1]}`, {}]], [/giuliani-o51-(\d+)/, m => [`Lección op. 51 n.º ${+m[1]}`, `Lesson Op. 51 No. ${+m[1]}`, {}]], [/giuliani-op59n(\d+)/, m => [`Estudio op. 59 n.º ${+m[1]}`, `Study Op. 59 No. ${+m[1]}`, {}]], [/giuliani-op78n(\d+)/, m => [`Divertimento op. 78 n.º ${+m[1]}`, `Divertissement Op. 78 No. ${+m[1]}`, {}]],
  [/horetzky(\d+)$/, m => [`Pasatiempo n.º ${m[1]}`, `Amusement No. ${m[1]}`, {}]],
  [/sor_?op1_1$/, 'Divertimento op. 1 n.º 1, Andante', 'Divertissement Op. 1 No. 1, Andante', {}], [/sor_?op1_2$/, 'Divertimento op. 1 n.º 2, Vals', 'Divertissement Op. 1 No. 2, Waltz', {}], [/sor_?op1_3$/, 'Divertimento op. 1 n.º 3, Allegretto', 'Divertissement Op. 1 No. 3, Allegretto', {}], [/op_?1_4$/, 'Divertimento op. 1 n.º 4', 'Divertissement Op. 1 No. 4', {}], [/op_?1_5_(\d)$/, (m) => [`Divertimento op. 1 n.º 5, ${['tema', 'variación', 'menor'][m[1] - 1]}`, `Divertissement Op. 1 No. 5, ${['theme', 'variation', 'minor'][m[1] - 1]}`, {}]], [/op_?1_6$/, 'Divertimento op. 1 n.º 6, Marcha', 'Divertissement Op. 1 No. 6, March', {}],
  [/op29-?13|o29-13/, 'Estudio op. 29 n.º 13', 'Study Op. 29 No. 13', {}], [/op2_1$/, 'Divertimento op. 2 n.º 1, Minueto', 'Divertissement Op. 2 No. 1, Minuet', { bpm: 108 }], [/op2_2$/, 'Divertimento op. 2 n.º 2, Vals', 'Divertissement Op. 2 No. 2, Waltz', {}], [/op2_3$/, 'Divertimento op. 2 n.º 3, Andantino', 'Divertissement Op. 2 No. 3, Andantino', {}], [/nr4$/, 'Divertimento op. 2 n.º 4, Minueto', 'Divertissement Op. 2 No. 4, Minuet', { bpm: 108 }], [/nr5$/, 'Divertimento op. 2 n.º 5, Vals', 'Divertissement Op. 2 No. 5, Waltz', {}], [/nr6$/, 'Divertimento op. 2 n.º 6, Siciliana', 'Divertissement Op. 2 No. 6, Siciliana', { bpm: 50 }],
  [/O35.*?no(\d+)$/, m => [`Estudio op. 35 n.º ${m[1]}`, `Study Op. 35 No. ${m[1]}`, m[1] === '22' ? { fam: 1, bpm: 84, lv: 2 } : {}]], [/O35.*?14$/, 'Estudio op. 35 n.º 14', 'Study Op. 35 No. 14', {}], [/sorf-op45n0(\d)/, m => [`Pequeña pieza op. 45 n.º ${m[1]}`, `Little Piece Op. 45 No. ${m[1]}`, {}]], [/sor-op5-5/, 'Andante largo op. 5 n.º 5', 'Andante Largo Op. 5 No. 5', { bpm: 44 }], [/op60-(\d+)$/, m => [`Lección op. 60 n.º ${+m[1]}`, `Lesson Op. 60 No. ${+m[1]}`, {}]], [/sorf-op6n(\d+)/, m => [`Estudio op. 6 n.º ${+m[1]}`, `Study Op. 6 No. ${+m[1]}`, {}]], [/Andantino$/, 'Andantino', 'Andantino', {}], [/guitar-skole/, 'Andantino n.º 2', 'Andantino No. 2', {}],
];
const LIC = { 'CC0-1.0': 'CC0', 'CC-BY-4.0': 'CC BY 4.0', 'CC-BY-SA-4.0': 'CC BY-SA 4.0' };
const MARCA = [[/prest/i, 152], [/vivace|viva/i, 132], [/allegretto|tempo di marcia/i, 96], [/moderato/i, 92], [/allegro/i, 116], [/andantino/i, 76], [/andante/i, 66], [/largh|grave|adagio|largo|lento/i, 50], [/maestoso|grazioso/i, 80], [/vals|waltz/i, 132], [/men?uet|minuet/i, 112]];
function tempo(ly, sig, s) {
  const u = { 1: 4, 2: 2, 4: 1, 8: .5, 16: .25 }, f = (a, dot, n) => u[a] * (dot ? 1.5 : 1) * +n, limpio = ly.replace(/%\{[\s\S]*?%\}/g, '').replace(/%.*$/gm, '');
  let m = [...limpio.matchAll(/tempoWholesPerMinute\s*=\s*#\(ly:make-moment\s+(\d+)[ /](\d+)/g)]; if (m.length) return f(m[0][2], 0, m[0][1]);
  m = [...limpio.matchAll(/\\tempo\s*(?:"[^"]*"|\\markup\s*\{[^}]*\})?\s*(\d+)(\.?)\s*=\s*(\d+)/g)].map(x => f(x[1], x[2], x[3])); if (m.length) { const c = {}; for (const x of m) c[x] = (c[x] || 0) + 1; return m.length > 3 ? +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0] : m[0]; }
  const t = (limpio.match(/\\tempo\s*(?:\\markup\s*\{)?[^"\n]{0,30}"([^"]+)"/) || limpio.match(/\\mark[^\n]*"([^"]+)"/) || [])[1] || (limpio.match(/\b(Allegretto|Allegro|Andantino|Andante|Moderato|Larghetto|Vivace|Maestoso|Presto|Grazioso|Lento|Adagio)\b/) || [])[1];
  for (const [r, b] of MARCA) if (t && r.test(t)) return sig[1] === 8 ? b * .75 : b;
  return sig[1] === 8 ? 66 : 88;
}
const melodia = N => { // la voz de arriba: la más aguda de cada golpe, sin las que quedan debajo de una nota que sigue sonando
  let top = -1, fin = 0; const by = new Map(); for (const n of N) if (!n.gr) { const k = n.t.toFixed(3); if (!by.has(k) || by.get(k).p < n.p) by.set(k, n); }
  for (const n of [...by.values()].sort((a, b) => a.t - b.t)) { if (n.t < fin - .05 && n.p < top - 2) continue; n.mel = 1; top = n.p; fin = n.t + n.d; }
};
const cand = [], fuera = [];
for (const d of fs.readdirSync(D).sort()) {
  if (NO.test(d)) { fuera.push([d, 'autor']); continue; }
  const fv = fs.readdirSync(path.join(D, d)).find(x => x.endsWith('.vol')); if (!fv) { fuera.push([d, 'sin notas']); continue; }
  const S = vol(path.join(D, d, fv)); if (!S.length) { fuera.push([d, 'sin notas']); continue; }
  const lys = fs.readdirSync(path.join(D, d)).filter(x => /\.i?ly$/.test(x)).map(l => fs.readFileSync(path.join(D, d, l), 'utf8')), ly = lys.find(t => /mutopiainstrument/.test(t)), h = ficha(ly), todo = lys.join('\n');
  let lic = LIC[h.license]; if (!lic && /ShareAlike 3\.0/.test(ly)) lic = 'CC BY-SA 3.0'; if (!lic) { fuera.push([d, 'licencia ' + h.license]); continue; }
  const r = TIT.find(([r]) => r.test(d)); if (!r) { fuera.push([d, 'sin título']); continue; } if (r[1] === null) { fuera.push([d, 'repetida']); continue; }
  // varias \score: o son piezas distintas, o una es la de escuchar (completa) y otra la de imprimir
  let sc = S.map(s => ({ s, st: limpia(s) })).map(x => ({ ...x, n: x.st.reduce((a, b) => a + b.n.length, 0) }));
  const piezas = /MethodPreludes|SixVariations/.test(d) ? sc : /duo-complete/.test(d) ? [sc[0]] : [sc.reduce((a, b) => b.n > a.n ? b : a)];
  piezas.forEach((x, i) => {
    const m = d.match(r[0]), T = typeof r[1] === 'function' ? r[1](m, i) : r.slice(1), s = x.s; let st = x.st.filter(a => a.n.length > 12); if (!st.length) return;
    if (st.length > 2) st = st.sort((a, b) => b.n.length - a.n.length).slice(0, 2); if (st.length === 1 && x.st.length > 1) for (const a of x.st) if (a !== st[0]) st[0].n.push(...a.n);
    const duo = st.length === 2; if (duo) { const pr = a => a.n.reduce((q, n) => q + n.p, 0) / a.n.length; st.sort((a, b) => pr(b) - pr(a)); }
    const N = st.flatMap((a, k) => a.n.map(n => ({ t: n.t, d: Math.max(.06, n.d), p: n.p, gr: n.gr ? 1 : 0, g: n.h.F, s: n.h.S ? 6 - n.h.S : undefined, k }))); const t0 = Math.min(...N.map(n => n.t));
    if (t0 < 0) for (const n of N) n.t -= t0; const ini = Math.max(0, -t0);
    for (const n of N) { if (n.g > 4 || n.g < 0) delete n.g; if (n.s < 0 || n.s > 5) delete n.s; }
    const sig = s.M[0] ? [s.M[0][1], s.M[0][2]] : [4, 4]; let bpm = T[2].bpm || tempo(todo, sig, s);
    const lo = Math.min(...N.map(n => n.p)); const afin = lo < 40 ? [38, 45, 50, 55, 59, 64] : ESTANDAR;
    if (lo < 38) { for (const n of N) if (n.p < 38) n.p += 12; }
    const L = s.L.map(l => l + ini), bl = sig[0] * 4 / sig[1], fin = Math.max(...N.map(n => n.t + n.d)); while (L.length > 1 && L.at(-1) > fin - .02) L.pop(); /* repeticiones escritas solo en los compases */ if (!L.length || L[0] > .01) L.unshift(0); const B = [];
    for (let k = 0; k < L.length; k++) { const a = L[k], b = L[k + 1] ?? Math.max(a + bl, fin); let g = b - a; const q = Math.round(g / bl); if (q > 1 && Math.abs(g / bl - q) < .01) for (let z = 0; z < q; z++) B.push(bl); else B.push(g); }
    cand.push({ d, i, es: T[0], en: T[1], ex: T[2], lic, h, N, sig, bpm, afin, B, duo, fin });
  });
}
for (const c of cand) {
  let err = 0;
  for (const k of c.duo ? [0, 1] : [0]) { const l = c.N.filter(n => n.k === k), f = digita(l, c.afin); err += f.length; for (const n of f) n.x = 1; if (k === 0) melodia(l); }
  c.N = c.N.filter(n => !n.x).sort((a, b) => a.t - b.t || a.p - b.p); c.err = err / c.N.length;
  const l = c.N.filter(n => !c.duo || n.k === 0), pasos = [...new Set(l.map(n => n.t.toFixed(3)))].length, seg = c.fin * 60 / c.bpm;
  const ts = [...new Set(l.filter(n => !n.gr).map(n => +n.t.toFixed(3)))].sort((a, b) => a - b), dif = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b), rap = 60 / c.bpm * (dif[dif.length * .15 | 0] || 1);   // qué tan seguido caen las notas rápidas
  if (rap < .085 && !c.ex.bpm) c.bpm = Math.round(c.bpm * rap / .085); c.bpm = Math.round(c.bpm);
  let cam = 0, up = 0; for (const n of l) { if (n.pos && up && Math.abs(n.pos - up) > 1) cam++; if (n.pos) up = n.pos; }
  const poli = l.length / pasos, alt = l.filter(n => n.f > 4).length / l.length, cej = l.filter((n, i) => n.g === 1 && l.some((m, j) => j !== i && Math.abs(m.t - n.t) < .01 && m.g === 1 && m.f === n.f)).length / l.length;
  c.dif = 1.5 * Math.log2(.5 / Math.max(.07, rap)) + 1.6 * (poli - 1) + 5 * Math.min(.35, cam / l.length) + 2.6 * alt + 5 * cej + .35 * Math.log2(l.length / 100);
}
const ok = cand.filter(c => c.err < .02 && c.N.length >= 24 && c.N.length <= 2300); for (const c of cand) if (!ok.includes(c)) fuera.push([c.d + ' ' + c.i, `difícil de digitar o tamaño (${c.N.length}, ${c.err.toFixed(3)})`]);
// 200: primero las famosas y luego reparto parejo por dificultad, prefiriendo las que traen dedos y no son eternas
ok.sort((a, b) => a.dif - b.dif); const q = c => (c.ex.fam ? 9 : 0) + (/Tarrega|Bach|Sor|Carcassi|Granados|Faure|Milan|Sanz|Trad|Anon/.test(c.d) ? 1 : 0) + (c.N.some(n => n.gh) ? 1 : 0) - (c.N.length > 1300 ? 2 : 0) - (/horetzky|knjze|1087/i.test(c.d) ? .5 : 0);
const G = [[], [], []]; ok.forEach((c, i) => G[c.ex.lv ? c.ex.lv - 1 : c.dif < 2.62 ? 0 : c.dif < 3.5 ? 1 : 2].push(c)); const CUP = [72, 78, 50], el = [];
for (let k = 0; k < 3; k++) { const l = G[k].map((c, i) => ({ c, q: q(c) + (i % 7) * .01 })).sort((a, b) => b.q - a.q).slice(0, CUP[k]).map(x => x.c); for (const c of l) c.lv = k + 1; el.push(...l); }
let falta = 200 - el.length; for (const k of [1, 0, 2]) for (const c of G[k]) if (falta > 0 && !el.includes(c)) { c.lv = k + 1; el.push(c); falta--; }
console.log('candidatas', cand.length, 'sirven', ok.length, 'por nivel', G.map(g => g.length), 'elegidas', el.length, el.reduce((a, c) => a + c.N.length, 0), 'notas');
el.sort((a, b) => a.lv - b.lv || a.dif - b.dif);
const out = el.map(c => {
  const a = AUT[c.d.split('_')[0]], by = Array.isArray(a) ? a : [a, a], n = []; let u = 0;
  for (const x of c.N) { const t = Math.round(x.t * Q); n.push(t - u, Math.max(2, Math.round(x.d * Q)), ((x.s * 20 + x.f) * 5 + x.g) * 4 + (x.gr ? 2 : 0) + ((c.duo ? x.k === 0 : x.mel) ? 1 : 0)); u = t; }
  const b = []; for (const l of c.B.map(x => Math.round(x * Q))) if (b.length && b.at(-2) === l) b[b.length - 1]++; else b.push(l, 1);
  return { id: c.d.split('_').pop().replace(/[^\w-]/g, '') + (c.i || ''), es: c.es, en: c.en, by, lv: c.lv, dif: +c.dif.toFixed(2), bpm: c.bpm, sig: c.sig, ...(c.afin[0] === 38 && { afin: 'dropD' }), ...(c.duo && { duo: 1 }), ...(c.ex.fam && { fam: 1 }), b, cr: [c.h.maintainer?.replace(/\s*<.*/, '') || '', c.lic, RUTA[c.d] || (console.log('sin ruta', c.d), ''), c.h.id || ''], n };
});
const ids = new Set(); for (const o of out) { let k = o.id, i = 2; while (ids.has(k)) k = o.id + '-' + i++; ids.add(o.id = k); }
fs.writeFileSync(O, '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); fs.writeFileSync(O.replace('.json', '-fuera.txt'), fuera.map(x => x.join(': ')).join('\n'));
if (process.env.VER) for (const o of out) console.log(o.lv, o.dif, o.bpm, o.sig.join('/'), o.n.length / 3, o.es, '·', o.by[0], o.afin || '', o.cr[1]);
