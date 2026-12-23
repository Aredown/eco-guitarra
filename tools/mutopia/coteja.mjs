// Compara clasicas.json con el MIDI que saca LilyPond por su cuenta de la partitura original del repositorio (otro camino, sin volcar.ly).
// uso: node coteja.mjs clasicas.json CARPETA_VOL REPO_MUTOPIA CARPETA_TRABAJO [cuantas=25 | id,id,...] [semilla]
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { abre } from '../../src/js/cancion.js';
const [J, D, M, W, q = '25', sem = '7'] = process.argv.slice(2), C = JSON.parse(fs.readFileSync(J)); let z = +sem; const azar = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const piezas = isNaN(q) ? C.filter(c => q.split(',').includes(c.id)) : [...C].map(c => [azar(), c]).sort((a, b) => a[0] - b[0]).slice(0, +q).map(x => x[1]);
/** notas de un MIDI: [{t en negras, p}] y duración */
export function midi(f) {
  const b = fs.readFileSync(f), div = b.readUInt16BE(12), N = []; let i = 14, pista = 0;
  while (i < b.length) {
    const fin = i + 8 + b.readUInt32BE(i + 4); let p = i + 8, t = 0, st = 0; const v = () => { let x = 0, y; do { y = b[p++]; x = x << 7 | y & 127; } while (y & 128); return x; };
    while (p < fin) { t += v(); if (b[p] & 128) st = b[p++]; if (st === 255) { p++; const n = v(); p += n; } else if (st === 240 || st === 247) { const n = v(); p += n; } else { const a = b[p++], h = st >> 4; const c = h === 12 || h === 13 ? 0 : b[p++]; if (h === 9 && c) N.push({ t: t / div, p: a, pista }); } } i = fin; pista++;
  } return N;
}
const mapa = JSON.parse(fs.readFileSync(path.join(D, '../mapa.json'))); let T = 0, B = 0, X = 0, R = 0, RT = 0;
for (const c of piezas) {
  abre(c); const { ly, tr, ini } = mapa[c.id], w = path.join(W, c.id); fs.rmSync(w, { recursive: true, force: true }); fs.cpSync(path.dirname(ly), w, { recursive: true }); for (const f of fs.readdirSync(w)) if (/\.i?ly$/.test(f)) { spawnSync('convert-ly', ['-e', f], { cwd: w }); if (/claro-de-luna/.test(f)) fs.writeFileSync(path.join(w, f), fs.readFileSync(path.join(w, f), 'utf8').replace(/^capo\s*=\s*#\(define-music-function[\s\S]*?^[ \t]*#\}\)[ \t]*$/m, 'capo = #(define-music-function (str music) (number? ly:music?) music)')); }   // igual que extraer.py
  const saca = () => { spawnSync('nice', ['lilypond', '-dno-print-pages', '-dbackend=null', '-dmidi-extension=mid', '-o', 'z', path.basename(ly)], { cwd: w, timeout: 110000 }); return fs.readdirSync(w).filter(f => f.endsWith('.mid')); };
  let ms = saca(); if (!ms.length) { const f = path.join(w, path.basename(ly)); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\\layout\s*\{/g, '\\midi { } \\layout {').replace(/\\applyMusic\s+#unfold-repeats/g, '\\unfoldRepeats')); ms = saca(); }   // la hoja no pedía MIDI
  if (!ms.length) { console.log(c.es, ': la partitura no trae \\midi'); continue; }
  // cada nota mía (sin adornos) se busca en el MIDI, y al revés. El MIDI casi siempre viene sin repetir (papel); a veces ya repetido (corrido).
  // En dúos con flauta o piano cada parte puede ir en otra octava: se busca la mejor para cada guitarra.
  const N0 = c.N.filter(n => !n.gr), ad = c.N.length - N0.length, papel = n => { const s = tr.findLast(([, , o]) => n.t - ini >= o - 1e-3) || tr[0]; return s[0] + n.t - ini - s[2]; }, modos = [papel, n => n.t - ini]; let mejor = null;
  for (const f of ms) { const N = midi(path.join(w, f)), pr = new Map(), k = t => Math.round(t * 24); for (const n of N) { const q = k(n.t); (pr.get(q) || pr.set(q, new Set()).get(q)).add(n.p); }
    const deben = [...pr].reduce((a, [, s]) => a + s.size, 0); for (const modo of modos) { const mias = N0.map(n => ({ p: n.p, t: modo(n), g: c.duo ? n.m : 0 }));
      const busca = (l, oct, x) => { const us = new Set(); let ok = 0; for (const n of l) for (const e of [0, 1, -1]) { const q = k(n.t + x) + e; if (pr.get(q)?.has(n.p - oct)) { ok++; us.add(q + ':' + (n.p - oct)); break; } } return { ok, us }; };
      for (const x of [0, ...(ms.length > 1 || deben > N0.length * 1.5 ? new Set([0, -12, 12].flatMap(o => N.filter(n => n.p === mias[0].p - o).map(n => +(n.t - mias[0].t).toFixed(3)))) : [])]) {
        if (x && busca(mias.slice(0, 16), 0, x).ok + busca(mias.slice(0, 16), -12, x).ok < 12) continue;
        const par = [0, 1].map(g => mias.filter(n => n.g === g)).filter(l => l.length).map(l => [0, -12, 12].map(o => ({ ...busca(l, o, x), o })).sort((a, b) => b.ok - a.ok)[0]), ok = par.reduce((s, p) => s + p.ok, 0); const us = new Set(par.flatMap(p => [...p.us])).size; if (!mejor || ok > mejor.ok || (ok === mejor.ok && us > mejor.us)) mejor = { ok, us, deben, oct: par.map(p => p.o), x }; } } }
  const parte = mejor.x || ms.length > 1; T += N0.length; B += mejor.ok; X++; if (!parte) { R += Math.min(mejor.deben, mejor.us + ad); RT += mejor.deben; }
  console.log(`${(100 * mejor.ok / N0.length).toFixed(1).padStart(5)} % de mis notas están en el MIDI (${mejor.ok}/${N0.length})${parte ? '' : `; ${(100 * Math.min(1, (mejor.us + ad) / mejor.deben)).toFixed(1)} % del MIDI está en las mías`}${mejor.oct.some(o => o) ? `, octava ${mejor.oct}` : ''}  ${c.es}`);
}
console.log(`\n${X} piezas: ${B} de ${T} notas mías coinciden con el MIDI de LilyPond (${(100 * B / T).toFixed(2)} %); del MIDI están ${(100 * R / RT).toFixed(2)} %`);
