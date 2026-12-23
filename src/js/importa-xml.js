// MusicXML (.musicxml .xml .mxl) -> pieza, con lector de XML propio (sirve igual en el navegador y en las pruebas).
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }, sinE = s => s.includes('&') ? s.replace(/&(#x?)?(\w+);/g, (m, n, x) => n ? String.fromCodePoint(parseInt(x, n === '#' ? 10 : 16)) : ENT[x] ?? m) : s;
class Nodo { constructor(n, a) { this.n = n; this.a = a; this.h = []; this.t = ''; } uno(r) { let x = this; for (const n of r.split('/')) { x = x.h.find(y => y.n === n); if (!x) return null; } return x; } todos(n) { return this.h.filter(y => y.n === n); } val(r) { return this.uno(r)?.t.trim() || ''; } num(r, d = 0) { const v = parseFloat(this.val(r)); return Number.isFinite(v) ? v : d; } }
export function xml(s) {
  const raiz = new Nodo('', {}), pila = [raiz], R = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^[>]*(?:\[[\s\S]*?\])?[^>]*>|<\/[^>]*>|<([^\s\/>!?]+)((?:\s+[^\s=>\/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of s.matchAll(R)) {
    if (m[2]) { const a = {}; for (const x of m[3].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = sinE(x[2] ?? x[3]); const x = new Nodo(m[2].replace(/^.*:/, ''), a); pila.at(-1).h.push(x); if (!m[4]) pila.push(x); }
    else if (m[1] != null || m[5]) pila.at(-1).t += m[1] ?? sinE(m[5]); else if (m[0][1] === '/' && pila.length > 1) pila.pop();
  } return raiz;
}
export function texto(b) { if (b[0] === 255 && b[1] === 254) return new TextDecoder('utf-16le').decode(b); if (b[0] === 254 && b[1] === 255) return new TextDecoder('utf-16be').decode(b); const c = /encoding=["']([\w-]+)/.exec(String.fromCharCode(...b.subarray(0, 120)))?.[1]; try { return new TextDecoder(/^utf-?16|^ucs/i.test(c) ? 'utf-8' : c || 'utf-8').decode(b); } catch { return new TextDecoder().decode(b); } }
/** abre un .mxl (zip) y devuelve los bytes de la partitura */
export async function mxl(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), F = new Map(); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error('zip roto');
  for (let i = 0, o = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true); i++) { const l = v.getUint16(o + 28, true); F.set(new TextDecoder().decode(b.subarray(o + 46, o + 46 + l)), [v.getUint16(o + 10, true), v.getUint32(o + 20, true), v.getUint32(o + 42, true)]); o += 46 + l + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); }
  const saca = async n => { const [me, c, o] = F.get(n), a = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = b.subarray(a, a + c); if (!me) return d; if (typeof DecompressionStream !== 'undefined') try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { if (!(e instanceof TypeError)) throw e; } const { ZipReader, ByteBuffer } = await import('./importa-alfatab.js'); return new ZipReader(ByteBuffer.fromBuffer(b), 64e6).read().find(x => x.fullName === n).data; };
  let n = null; if (F.has('META-INF/container.xml')) for (const m of texto(await saca('META-INF/container.xml')).matchAll(/full-path\s*=\s*["']([^"']+)["']/g)) if (!n && /xml$/i.test(m[1]) && F.has(m[1])) n = m[1]; n ||= [...F.keys()].find(k => /\.(musicxml|xml)$/i.test(k) && !k.startsWith('META-INF')); if (!n) throw Error('mxl sin partitura'); return saca(n);
}
const PASO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ALT = { '-2': 'bb', '-1': 'b', 1: '#', 2: '##' }, UNI = { breve: 8, whole: 4, half: 2, quarter: 1, eighth: .5, '16th': .25, '32nd': .125 }, STD = [40, 45, 50, 55, 59, 64], ARMO = { 5: 12, 7: 19, 24: 12 };
const CLASE = [[/^none$/, null], [/^maj.*(sev|nin|13|11)/, 'maj7'], [/^(min|m).*(sev|nin|13|11)/, 'm7'], [/^min/, 'm'], [/^half|^dim/, 'dim'], [/^dom/, '7'], [/fourth/, 'sus4'], [/^power/, '5']], cual = k => { for (const [r, q] of CLASE) if (r.test(k)) return q; return ''; };
const moda = l => { const c = new Map(); for (const x of l) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };
export function musicxml(s) {
  const D = xml(s), S = D.uno('score-partwise') || D.uno('score-timewise'); if (!S) throw Error('no es MusicXML'); const comp = [], pis = [], partes = [];
  for (const x of S.uno('part-list')?.todos('score-part') || []) { const m = x.uno('midi-instrument'), nom = x.val('part-name') || x.val('part-abbreviation'), prog = m ? m.num('midi-program', 1) - 1 : -1; partes.push({ id: x.a.id, nom, bat: m?.val('midi-channel') === '10', prog, gui: prog > 23 && prog < 32 || /guit|gtr|chitarr|gitar|violão|violao/i.test([nom, x.val('score-instrument/instrument-name'), x.val('score-instrument/instrument-sound')].join(' ')) }); }
  const med = id => S.n === 'score-partwise' ? S.todos('part').find(p => p.a.id === id)?.todos('measure') || [] : S.todos('measure').map(m => { const p = m.todos('part').find(p => p.a.id === id), y = new Nodo('measure', m.a); y.h = p?.h || []; return y; });
  if (!partes.length) for (const p of S.todos('part')) partes.push({ id: p.a.id, nom: '', prog: -1 });
  const haySon = /<sound[^>]*(dacapo|dalsegno|tocoda|fine)=/.test(s); let div = 1;
  for (const P of partes) {
    let sig = null; const tr = {}, clave = {}, tun = {}, cap = {}, lin = {}, N = [], ac = []; let casilla = 0;
    med(P.id).forEach((m, c) => {
      const C = comp[c] ||= { max: 0, sig: null, tp: [], ac: [], dir: [], imp: m.a.implicit === 'yes' }; let pos = 0, ult = 0, gr = []; const pon = (k, v) => { if (!C.dir.includes(k)) C.dir.push(k); };
      const suelta = (t, n = gr.length) => { gr.forEach((x, i) => { x.t = t - (n - x.gi) * .08; }); gr = []; };
      const sonido = (x, t) => { if (x.a.tempo > 0) C.tp.push([t, +x.a.tempo]); if (x.a.dacapo === 'yes') pon('dc'); if (x.a.dalsegno) pon('ds'); if (x.a.tocoda) pon('acoda'); if (x.a.fine) pon('fine'); if (x.a.segno) pon('segno'); if (x.a.coda) pon('coda'); };
      for (const x of m.h) {
        if (x.n === 'note') {
          if (x.uno('cue')) { if (!x.uno('chord')) pos += x.num('duration') / div; continue; } const g = x.uno('grace'), d = g ? .08 : x.num('duration') / div, t = x.uno('chord') ? ult : pos, te = x.uno('notations/technical'), pi = x.uno('pitch'); if (!x.uno('chord') && !g) { ult = pos; pos += d; } C.max = Math.max(C.max, t + (g ? 0 : d));
          const st = x.val('staff') || '1', muda = ['x', 'cross'].includes(x.val('notehead')); if (!pi || muda) { if (!g && !x.uno('chord')) suelta(t); continue; }
          const T = tr[st] ?? tr['*'] ?? 0, p = PASO[pi.val('step')] + Math.round(pi.num('alter')) + 12 * (pi.num('octave') + 1) + T, li = [...x.todos('tie'), ...(x.uno('notations')?.todos('tied') || [])].some(y => y.a.type === 'stop'), cu = te?.uno('string') ? te.num('string') : 0, fr = te?.uno('fret') ? te.num('fret') : null, de = parseInt(te?.val('fingering'));
          const n = { c, t, d, p, st, cu, f: fr, arm: !!te?.uno('harmonic/natural') || !!te?.uno('harmonic') && !te.uno('harmonic/artificial'), g: de > 0 && de < 5 ? de : null, gr: g ? 1 : 0, lig: li ? 1 : 0, T }; if (g) { n.gi = x.uno('chord') && gr.length ? gr.at(-1).gi : (gr.at(-1)?.gi ?? -1) + 1; gr.push(n); } else if (gr.length) suelta(t, gr.at(-1).gi + 1); N.push(n);
        } else if (x.n === 'backup') { if (gr.length) suelta(pos, gr.at(-1).gi + 1); pos = Math.max(0, pos - x.num('duration') / div); } else if (x.n === 'forward') { pos += x.num('duration') / div; C.max = Math.max(C.max, pos); }
        else if (x.n === 'attributes') {
          div = x.num('divisions', div) || div; const ti = x.uno('time'); if (ti) { const de = ti.num('beat-type', 0), nu = ti.val('beats').split('+').reduce((a, b) => a + (+b || 0), 0); sig = de && nu ? [nu, de] : null; C.libre = !sig; }
          for (const y of x.todos('transpose')) tr[y.a.number || '*'] = y.num('chromatic') + 12 * y.num('octave-change') + (y.uno('double') ? -12 : 0); for (const y of x.todos('clef')) clave[y.a.number || '1'] ??= [y.val('sign').toUpperCase(), y.num('clef-octave-change')];
          for (const y of x.todos('staff-details')) { const k = y.a.number || '1', l = y.todos('staff-tuning'); lin[k] = y.num('staff-lines', lin[k] || l.length); if (l.length) tun[k] = l.sort((a, b) => a.a.line - b.a.line).map(z => PASO[z.val('tuning-step')] + Math.round(z.num('tuning-alter')) + 12 * (z.num('tuning-octave') + 1)); if (y.uno('capo')) cap[k] = y.num('capo'); }
        } else if (x.n === 'harmony') { const r = x.val('root/root-step'), q = cual(x.val('kind')); if (r && q !== null) ac.push([c, pos + x.num('offset') / div, r + (ALT[Math.round(x.num('root/root-alter'))] || '') + q]); }
        else if (x.n === 'sound') sonido(x, pos);
        else if (x.n === 'direction') {
          const t = Math.max(0, pos + x.num('offset') / div), so = x.uno('sound'); if (so) sonido(so, t);
          for (const y of x.todos('direction-type')) { if (y.uno('segno')) pon('segno'); if (y.uno('coda')) pon('coda'); const me = y.uno('metronome'); if (me && !(so?.a.tempo > 0) && me.num('per-minute') > 0) C.tp.push([t, me.num('per-minute') * (UNI[me.val('beat-unit')] || 1) * (me.uno('beat-unit-dot') ? 1.5 : 1)]); if (!haySon) for (const w of y.todos('words')) { const q = w.t.trim(); if (/^d\.?\s*c\.?(\s|$)|da\s*capo/i.test(q)) pon('dc'); else if (/^d\.?\s*s\.?(\s|$)|dal\s*segno/i.test(q)) pon('ds'); else if (/^(to|al?)\s+coda/i.test(q)) pon('acoda'); else if (/^coda$/i.test(q)) pon('coda'); else if (/^fine$/i.test(q)) pon('fine'); } }
        } else if (x.n === 'barline') { const e = x.uno('ending'), r = x.uno('repeat'); if (e?.a.type === 'start') casilla = (e.a.number || '1').split(/[,\s]+/).reduce((a, k) => a | (+k ? 1 << (+k - 1) : 0), 0); if (casilla) C.alt = casilla; if (e && e.a.type !== 'start') casilla = 0; if (r?.a.direction === 'forward') C.ini = true; if (r?.a.direction === 'backward') C.fin = +r.a.times || 2; }
      }
      if (casilla) C.alt = casilla; if (gr.length) suelta(pos, gr.at(-1).gi + 1); C.sig ||= sig && [...sig];
    });
    if (P.bat || !N.length) continue; parte(P, N, ac, { clave, tun, cap, lin }, pis);
  }
  let sig = comp.find(c => c.sig)?.sig || [4, 4]; comp.forEach((c, i) => { sig = c.sig ||= sig; const L = sig[0] * 4 / sig[1], corto = c.imp || c.libre || !i || i === comp.length - 1 || c.fin || c.ini || comp[i + 1]?.ini; c.d = c.max > L + .01 || corto && c.max > .01 ? c.max : L; if (!(c.d > 0)) c.d = 4; c.tp = c.tp.filter((t, k) => !c.tp.some((u, j) => j < k && u[0] === t[0])); });
  // si la guitarra viene dos veces (partitura y tablatura), basta la tablatura
  for (const p of pis) p.hu ||= new Set(p.n.map(x => `${x.c}|${x.t.toFixed(2)}|${x.p % 12}`)); const una = pis.filter(p => p.tab || !pis.some(q => q.tab && q !== p && p.nivel && [...p.hu].filter(k => q.hu.has(k)).length > .9 * p.hu.size)); const conAc = una.find(p => p.ac.length); for (const p of una) { if (!p.ac.length && conAc) p.ac = conAc.ac; }
  const cre = S.uno('identification')?.todos('creator') || [], cw = S.todos('credit').map(c => c.uno('credit-words')).filter(Boolean); return { tit: S.val('work/work-title') || S.val('movement-title') || cw.filter(c => c.a.justify === 'center' || c.a.halign === 'center')[0]?.t.trim() || '', aut: (cre.find(c => c.a.type === 'composer') || cre.find(c => c.a.type === 'arranger') || cre[0])?.t.trim() || '', comp, pis: una };
}
/** de los pentagramas de una parte a notas con altura real, cuerda y dedo */
function parte(P, N, ac, { clave, tun, cap, lin }, pis) {
  const tabs = new Set(Object.keys(clave).filter(k => clave[k][0] === 'TAB')), T = N.filter(x => tabs.has(x.st)), O = N.filter(x => !tabs.has(x.st)), usaT = T.length && T.length > .6 * O.length, n = usaT ? T : O, gui = P.gui || tabs.size > 0 || n.filter(x => x.cu).length > n.length / 2;
  if (usaT && O.length) { const d = new Map(O.filter(x => x.g).map(x => [`${x.c}|${x.t.toFixed(2)}|${x.p % 12}`, x.g])); for (const x of n) x.g ??= d.get(`${x.c}|${x.t.toFixed(2)}|${x.p % 12}`) ?? null; } if (!gui) for (const x of n) x.g = null;
  const st = n[0].st, capo = cap[st] || 0, con = n.filter(x => x.cu > 0 && x.f !== null && x.f >= 0); let afin = tun[st]?.length >= 4 ? tun[st] : null;
  if (con.length > n.length * .8) { // tablatura: manda la cuerda y el traste; si el archivo no dice la afinación, se deduce de las alturas
    const mx = Math.max(...con.map(x => x.cu)), k = Math.max(afin?.length || lin[st] || 6, mx); for (const x of n) { x.s = x.cu ? k - x.cu : null; }
    if (!afin || afin.length !== k) { const d = Array.from({ length: k }, (_, s) => moda(con.filter(x => x.s === s).map(x => x.p - x.f - capo))), b = Array.from({ length: k }, (_, s) => STD[s + 6 - k] ?? null), dif = moda(d.map((x, s) => x == null || b[s] === null ? null : x - b[s]).filter(x => x !== null)) ?? 0, oc = k > 5 ? 12 * Math.round(dif / 12) : 0; afin = d.map((x, s) => x != null ? x - oc : b[s] !== null ? b[s] + dif - oc : 35); }
    for (const x of n) if (x.s !== null && x.f !== null) { if (x.arm) x.f = ARMO[x.f] ?? x.f; x.p = afin[x.s] + x.f + capo; } else x.s = null;
  } else {
    for (const x of n) x.s = x.cu > 0 && x.cu < 7 ? 6 - x.cu : null; afin = null;
    // guitarra escrita en clave de Sol normal sin avisar que suena una octava abajo
    if (gui && !n.some(x => x.T) && !usaT && (clave[st]?.[0] || 'G') === 'G' && !clave[st]?.[1] && Math.min(...n.map(x => x.p)) >= 52) for (const x of n) x.p -= 12;
  }
  pis.push({ nombre: P.nom, fam: P.prog >= 0 ? P.prog >> 3 : null, nivel: gui && !/bass|bajo/i.test(P.nom) ? 2 : 0, tab: usaT || con.length > n.length * .8, n, ac, afin: con.length > n.length * .8 ? afin : null, capo });
}
