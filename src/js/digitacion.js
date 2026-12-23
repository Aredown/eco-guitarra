// Elige cuerda, traste y dedo para cada nota. Busca el camino más cómodo de toda la pieza:
// mano quieta, cuerdas al aire, sin cortar notas que deben seguir sonando y respetando los dedos que ya trae la partitura.
export const ESTANDAR = [40, 45, 50, 55, 59, 64];
const MAXF = 19;

/** dedos para una postura. fr: [{s, f}] pisadas; pos: traste del índice. Devuelve {c, g:[dedo], cejilla} o null */
export function dedos(fr, pos) {
  if (!fr.length) return { c: 0, g: [], cej: 0 };
  const o = fr.map((x, i) => i).sort((a, b) => fr[a].f - fr[b].f || fr[a].s - fr[b].s), n = o.length;
  let best = null; const g = Array(n).fill(0);
  const rec = (k, ult, c, cej) => {
    if (best && c >= best.c) return;
    if (k === n) { best = { c, g: [...g], cej }; return; }
    const x = fr[o[k]], nat = x.f - pos + 1;
    for (let d = Math.max(1, ult); d <= 4; d++) {
      const pre = k ? fr[o[k - 1]] : null, igual = pre && d === ult;
      if (igual) { if (pre.f !== x.f || (d !== 1 && !(d >= 3 && n - k <= 1 && Math.abs(pre.s - x.s) === 1))) continue; }
      const dif = Math.abs(d - nat); let e = dif * (dif > 1 ? .9 : .5);
      if (igual) e += d === 1 ? .55 : 1.6;
      if (d === 4 && n === 1) e += .12;
      g[o[k]] = d; rec(k + 1, d, c + e, cej + (igual ? 1 : 0));
    }
  };
  rec(0, 0, 0, 0); return best;
}

function posturas(ps, afin, pista) {
  // ps: notas del golpe de aguda a grave; devuelve posturas posibles [{n:[{s,f,g}], pos, c}]
  const out = [], usa = Array(6).fill(false), sel = [];
  const rec = i => {
    if (out.length > 260) return;
    if (i === ps.length) {
      const fr = sel.filter(x => x.f > 0); let mn = 99, mx = 0; for (const x of fr) { mn = Math.min(mn, x.f); mx = Math.max(mx, x.f); }
      if (fr.length && mx - mn > (mn >= 7 ? 5 : 4)) return;
      const ls = sel.map(x => x.s), hueco = Math.max(...ls) - Math.min(...ls);
      let base = 0; for (const x of sel) base += x.f ? .12 + x.f * .07 + (x.f > 12 ? (x.f - 12) * .4 : 0) : -.05;
      if (fr.length && mx - mn > 3) base += 1.4 * (mx - mn - 3);
      for (let k = 0; k < sel.length; k++) if (pista?.[k]) { const q = pista[k]; if (q.s != null && q.s !== sel[k].s) base += 6; if (q.g === 0 && sel[k].f) base += 3; if (q.g > 0 && !sel[k].f) base += 3; }
      if (sel.length > 1) base += .04 * hueco;
      if (!fr.length) { out.push({ n: sel.map(x => ({ ...x, g: 0 })), pos: 0, c: base }); return; }
      for (let pos = Math.max(1, mx - 4); pos <= Math.min(mn + 1, 17); pos++) {
        const d = dedos(fr, pos); if (!d) continue; let j = 0, c = base + d.c;
        // una cejilla que tapa una cuerda al aire que debe sonar no se puede
        if (d.cej) { const b = fr.filter((x, i) => d.g[i] === 1), lo = Math.min(...b.map(x => x.s)); if (sel.some(x => !x.f && x.s > lo)) continue; }
        const n = sel.map(x => ({ ...x, g: x.f ? d.g[j++] : 0 }));
        for (let k = 0; k < n.length; k++) if (pista?.[k]?.g > 0 && n[k].f && n[k].g !== pista[k].g) c += 1.6;
        out.push({ n, pos, c, cej: d.cej });
      }
      return;
    }
    for (let s = 5; s >= 0; s--) { const f = ps[i] - afin[s]; if (usa[s] || f < 0 || f > MAXF) continue; usa[s] = true; sel.push({ s, f }); rec(i + 1); sel.pop(); usa[s] = false; }
  };
  rec(0); return out.sort((a, b) => a.c - b.c).slice(0, 48);
}

/** notas: [{t, d, p, s?, g?}] en negras. Les pone s (0 = sexta), f y g. Devuelve las que no caben. */
export function digita(notas, afin = ESTANDAR, haz = 40) {
  const l = [...notas].sort((a, b) => a.t - b.t || b.p - a.p), pasos = [], fuera = [];
  for (const n of l) { const u = pasos.at(-1); if (u && n.t - u.t < .02) u.n.push(n); else pasos.push({ t: n.t, n: [n] }); }
  let B = [{ c: 0, pos: 1, m: Array(6).fill(null), a: null, x: null }];
  const memo = new Map();
  for (const p of pasos) {
    // notas dobles (dos voces en la misma tecla): una sola cuerda
    p.u = []; for (const n of p.n.sort((a, b) => b.p - a.p)) { const y = p.u.at(-1); if (y && y.p === n.p) { y.dob.push(n); y.d = Math.max(y.d, n.d); y.s ??= n.s; y.g ??= n.g; } else p.u.push({ p: n.p, d: n.d, s: n.s, g: n.g, dob: [n] }); }
    let c;
    while (p.u.length) {
      const pista = p.u.some(n => n.s != null || n.g != null) ? p.u.map(n => ({ s: n.s, g: n.g })) : null, k = p.u.map(n => n.p + (pista ? ':' + (n.s ?? '') + ',' + (n.g ?? '') : '')).join(' ');
      c = memo.get(k); if (!c) memo.set(k, c = posturas(p.u.map(n => n.p), afin, pista)); if (c.length) break;
      const q = p.u.length > 2 ? 1 + ((p.u.length - 2) >> 1) : p.u.length - 1; fuera.push(...p.u.splice(q, 1)[0].dob);   // no se alcanza: suelta una voz de en medio
    }
    if (!p.u.length) continue;
    const R = [];
    for (const w of c) {
      let b = null, bc = 1e9;
      for (const e of B) {
        let k = e.c + w.c; if (k >= bc) continue; const dt = e.x ? p.t - e.t : 9;
        if (w.pos && e.pos && w.pos !== e.pos) { const q = Math.abs(w.pos - e.pos); k += (.7 + .28 * q) * (dt > 1.5 ? .6 : dt < .3 ? 1.4 : 1); }
        for (let i = 0; i < 6; i++) {
          const h = e.m[i]; if (!h) continue; const sigue = h.h > p.t + .05, y = w.n.find(z => z.s === i);
          if (y) { if (sigue && h.f !== y.f) k += 1.1 * Math.min(1, (h.h - p.t) / 1.0) + .25; if (h.f && y.f && h.f !== y.f && h.g === y.g && p.t - h.t < 1) k += .35; if (h.f === y.f && y.f && h.g !== y.g && p.t - h.t < 2) k += .5; }
          else if (sigue && h.f && w.pos) { const z = w.n.find(z => z.g === h.g && z.f); if (z && !(z.f === h.f && h.g === 1)) k += 1.2; else if (h.f < w.pos - 1 || h.f > w.pos + 4) k += 1.3; }
          else if (!sigue && h.f && p.t - h.t < 1) { const z = w.n.find(z => z.g === h.g && z.f); if (z && z.f !== h.f) k += .3; else if (z && z.s !== i && h.g !== 1) k += .25; }
        }
        // el mismo sonido repetido se queda en su lugar
        if (e.x) for (const y of w.n) for (const h of e.x.n) if (y.s + 0 !== h.s && afin[y.s] + y.f === afin[h.s] + h.f) k += .5;
        if (k < bc) { bc = k; b = e; }
      }
      if (!b) continue; const m = [...b.m]; for (const y of w.n) { const n = p.u.find(z => z.p === afin[y.s] + y.f); m[y.s] = { f: y.f, g: y.g, h: p.t + n.d * .98, t: p.t }; }
      R.push({ c: bc, pos: w.pos || b.pos, m, a: b, x: w, t: p.t, p });
    }
    R.sort((a, b) => a.c - b.c); B = R.slice(0, haz); if (B[0].c > 1e5) for (const e of B) e.c -= 1e5;
  }
  for (let e = B[0]; e && e.x; e = e.a) for (let i = 0; i < e.p.u.length; i++) for (const n of e.p.u[i].dob) { const y = e.x.n[i]; n.s = y.s; n.f = y.f; n.g = y.g; n.pos = e.pos; }
  return fuera;
}
