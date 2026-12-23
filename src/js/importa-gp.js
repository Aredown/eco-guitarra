// Guitar Pro (.gp3 .gp4 .gp5 .gpx .gp) -> pieza. Lo lee alphaTab (solo la parte que abre archivos, ver importa-alfatab.js).
import { ByteBuffer, Gp3To5Importer, GpxImporter, Gp7To8Importer, MidiPlaybackController } from './importa-alfatab.js';
const Q = 960, AJ = { importer: { encoding: 'utf-8', gp3To5encoding: 'windows-1252', maxDecodingBufferSize: 64e6, beatTextAsLyrics: false }, notation: { notationMode: 0, elements: new Map(), transpositionPitches: [], displayTranspositionPitches: [] }, display: { startBar: 1, barCount: -1 }, core: {} };
/** armónico natural: el traste donde se toca -> el traste pisado que da ese mismo sonido (o una octava abajo) */
const ARMO = { 5: 12, 7: 19, 24: 12 };
export function gp(b, cual) {
  const I = new ({ gp5: Gp3To5Importer, gpx: GpxImporter, gp7: Gp7To8Importer })[cual](); I.init(ByteBuffer.fromBuffer(b), AJ); const S = I.readScore();
  const M = S.masterBars, ini = M.map(m => m.start), orden = [], K = new MidiPlaybackController(S); while (!K.finished && orden.length < 6000) { const i = K.index; K.processCurrent(); if (K.shouldPlay) orden.push(i); K.moveNext(); }
  const comp = M.map((m, i) => ({ d: m.calculateDuration() / Q, sig: [m.timeSignatureNumerator, m.timeSignatureDenominator], tp: m.tempoAutomations.map(a => [a.ratioPosition * m.calculateDuration() / Q, a.value]), ac: [] })); if (S.tempo > 0 && !comp[0]?.tp.some(t => t[0] < .01)) comp[0]?.tp.unshift([0, S.tempo]);
  const pis = []; for (const t of S.tracks) {
    if (t.isPercussion) continue; const n = [], ac = [], E = t.staves.filter(e => !e.isPercussion), afs = new Set();
    for (const e of E) for (const bar of e.bars) for (const v of bar.voices) for (const g of v.beats) {
      const c = bar.index, t0 = (g.absolutePlaybackStart - ini[c]) / Q, afin = e.tuning.length ? [...e.tuning].reverse() : null; if (g.hasChord && g.chord?.name) ac.push([c, t0, g.chord.name]);
      for (const x of g.notes) {
        if (x.isDead || x.isPercussion) continue; const cu = x.isStringed && afin ? x.string - 1 : null, na = x.harmonicType === 1; let f = cu === null ? null : x.fret; if (na && f !== null) f = ARMO[Math.round(x.harmonicValue || f)] ?? f;
        n.push({ c, t: t0, d: g.playbackDuration / Q + suena(x, g), p: cu === null ? x.realValueWithoutHarmonic : x.realValueWithoutHarmonic - x.fret + f, s: cu, f, g: x.leftHandFinger > 0 && x.leftHandFinger < 5 ? x.leftHandFinger : null, gr: g.graceType === 1 || g.graceType === 2 ? 1 : 0, lig: x.isTieDestination ? 1 : 0 }); if (cu !== null) afs.add(JSON.stringify(afin));
      }
    }
    const afin = afs.size === 1 ? JSON.parse([...afs][0]) : null, prog = t.playbackInfo.program; if (n.some(x => !x.lig)) pis.push({ nombre: t.name.trim(), n, ac, afin, capo: E[0].capo, nivel: afin?.length >= 6 ? prog > 23 && prog < 32 ? 2 : 1 : 0 });
  }
  return { tit: S.title, aut: S.artist || S.music || S.words, comp, orden, pis };
}
/** "let ring": la nota sigue sonando mientras lo diga la partitura y nadie más use su cuerda (máximo un compás) */
function suena(x, g) { let d = 0; if (!x.isLetRing) return 0; for (let b = g.nextBeat; b && d < 4 * Q; b = b.nextBeat) { if (!b.isLetRing && !b.isRest || b.voice.bar.index > g.voice.bar.index + 1 || b.notes.some(y => y.string === x.string)) break; d += b.playbackDuration; } return d / Q; }
