// Diapasón completo para practicar: marcas con letrero en cualquier cuerda y traste, y qué se tocó con el dedo o el ratón.
import { lienzo } from './dibujo.js';
export const PAPEL = ['#f2b04a', '#5cc4d6', '#b79cf0', '#f08fa8', '#7bd88f'];
/** marcas: [{s, f, t, c, tenue, aro}]; devuelve (x, y) -> {s, f} */
export function mastil(cv, { marcas = [], nf = 12, zurdo } = {}) {
  const { g, W, H } = lienzo(cv), col = Math.min(34, W * .08), pie = 18, fw = (W - col - 6) / nf, sep = (H - pie - 6) / 6, Y = s => 4 + (5 - s + .5) * sep, X = v => zurdo ? W - v : v, FX = f => X(f ? col + (f - .5) * fw : col / 2), r = Math.min(sep * .46, fw * .46, 17), txt = (s, x, y, t, c, p = 700) => { g.font = `${p} ${t}px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
  g.clearRect(0, 0, W, H); const a = X(col), b = X(W - 6), x0 = Math.min(a, b), al = sep * 6; g.fillStyle = '#2a211c'; g.fillRect(x0, 4, Math.abs(b - a), al);
  for (let f = 0; f <= nf; f++) { g.fillStyle = f ? '#857c70' : '#e6dfcd'; const x = X(col + f * fw); g.fillRect(x - (f ? 1 : 2.5), 4, f ? 2 : 5, al); if (f) { for (const y of f === 12 ? [sep * 2, sep * 4] : [3, 5, 7, 9].includes(f) ? [sep * 3] : []) { g.fillStyle = '#ffffff1c'; g.beginPath(); g.arc(FX(f), 4 + y, Math.min(6, sep * .25), 0, 7); g.fill(); } txt(f, FX(f), 4 + al + pie * .55, 12, '#8b92a4', 500); } }
  for (let s = 0; s < 6; s++) { g.strokeStyle = s < 3 ? '#b99f74' : '#c9ced8'; g.lineWidth = 2.8 - s * .36; g.beginPath(); g.moveTo(X(col - 3), Y(s)); g.lineTo(b, Y(s)); g.stroke(); }
  for (const m of marcas) { const x = FX(m.f), y = Y(m.s); if (m.f > nf) continue; g.globalAlpha = m.tenue ? .38 : 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = m.c || '#1b1e26'; g.fill(); if (m.aro) { g.globalAlpha = 1; g.strokeStyle = m.aro; g.lineWidth = 3; g.stroke(); } if (m.t) { g.globalAlpha = m.tenue ? .8 : 1; txt(m.t, x, y + .5, r * (m.t.length > 2 ? .78 : m.t.length > 1 ? .98 : 1.2), m.c ? '#1c1503' : '#eceae4'); } g.globalAlpha = 1; }
  return (x, y) => { const v = zurdo ? W - x : x, s = 5 - Math.floor((y - 4) / sep), f = v < col ? 0 : Math.floor((v - col) / fw) + 1; return s < 0 || s > 5 || f > nf ? null : { s, f }; };
}
