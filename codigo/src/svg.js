import { textPath } from './fonts.js';
// Dibujo → SVG. Con `fonts`, el texto se convierte en trazos (se ve igual en cualquier programa).
export const INK = '#1d1d1f';
const n = (v) => (Math.round(v * 100) / 100).toString();
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Radio de las curvas de una llave. En llaves chicas se limita a 0,3 de cada
// mitad, para que queden tramos rectos y no parezca un paréntesis.
export function braceRadius(b, w) {
  const { y1, y2, ym } = b;
  return Math.max(0.01, Math.min(1.2 * w, 0.3 * Math.min(ym - y1, y2 - ym)));
}
// x es la punta de la llave; con dir -1 (condición de entrada conjuntiva) la llave mira a la derecha.
export function bracePath(b, w) {
  const { x, y1, y2, ym } = b;
  const r = braceRadius(b, w);
  const k = b.dir === -1 ? -w : w, m = x + k / 2;
  return `M${n(x + k)} ${n(y1)}Q${n(m)} ${n(y1)} ${n(m)} ${n(y1 + r)}L${n(m)} ${n(ym - r)}Q${n(m)} ${n(ym)} ${n(x)} ${n(ym)}Q${n(m)} ${n(ym)} ${n(m)} ${n(ym + r)}L${n(m)} ${n(y2 - r)}Q${n(m)} ${n(y2)} ${n(x + k)} ${n(y2)}`;
}
// Las mismas curvas, como órdenes para las formas de PowerPoint.
export function braceCmds(b, w) {
  const { x, y1, y2, ym } = b;
  const r = braceRadius(b, w);
  const k = b.dir === -1 ? -w : w, m = x + k / 2;
  return [{ m: [x + k, y1] }, { q: [m, y1, m, y1 + r] }, { l: [m, ym - r] }, { q: [m, ym, x, ym] }, { q: [m, ym, m, ym + r] }, { l: [m, y2 - r] }, { q: [m, y2, x + k, y2] }];
}
// Caja de una línea para PowerPoint: dibuja la diagonal de arriba-izquierda a abajo-derecha,
// así que una línea que sube (p. ej. desde un rasgo hacia una condición de entrada compuesta) se voltea.
export function lineBox(l) {
  return { x: Math.min(l.x1, l.x2), y: Math.min(l.y1, l.y2), w: Math.abs(l.x2 - l.x1), h: Math.abs(l.y2 - l.y1), flipV: (l.x2 - l.x1) * (l.y2 - l.y1) < 0 };
}
export function loopPath(l) {
  const { x1, y1, xb, yb, ybot, r } = l, xr = x1 + r;
  return `M${n(x1)} ${n(y1)}Q${n(xr)} ${n(y1)} ${n(xr)} ${n(y1 + r)}L${n(xr)} ${n(ybot - r)}Q${n(xr)} ${n(ybot)} ${n(x1)} ${n(ybot)}L${n(xb + r)} ${n(ybot)}Q${n(xb)} ${n(ybot)} ${n(xb)} ${n(ybot - r)}L${n(xb)} ${n(yb)}`;
}
export const arrowPath = (a, s) => `M${n(a.x - 0.42 * s)} ${n(a.y - 0.19 * s)}L${n(a.x)} ${n(a.y)}L${n(a.x - 0.42 * s)} ${n(a.y + 0.19 * s)}`;
export function realArrowPath(a) {
  const k = a.size, x0 = a.x, y0 = a.y - 0.72 * k, x1 = a.x + 0.55 * k, y1 = a.y - 0.17 * k;
  return `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}M${n(x1 - 0.3 * k)} ${n(y1)}L${n(x1)} ${n(y1)}L${n(x1)} ${n(y1 - 0.3 * k)}`;
}

export function drawingToSVG(d, o) {
  const s = d.size || 12;
  const sw = n(Math.max(0.5, 0.06 * s));
  const W = d.width.toFixed(2), H = d.height.toFixed(2);
  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  if (!o.transparent) p.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
  p.push(`<g fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">`);
  d.lines.forEach(l => p.push(`<path d="M${n(l.x1)} ${n(l.y1)}L${n(l.x2)} ${n(l.y2)}"/>`));
  d.arrows.forEach(a => p.push(`<path d="${arrowPath(a, s)}"/>`));
  d.braces.forEach(b => p.push(`<path data-kind="brace" d="${bracePath(b, d.braceW || 0.5 * s)}"/>`));
  d.realArrows.forEach(a => p.push(`<path d="${realArrowPath(a)}"/>`));
  (d.loops || []).forEach(l => p.push(`<path data-kind="loop" d="${loopPath(l)}"/>`));
  p.push('</g>');
  if (o.fonts) {
    p.push(`<g fill="${INK}">`);
    d.texts.forEach(t => p.push(`<path d="${textPath(o.fonts, t.text, t.x, t.y, t.size, t.role === 'example')}"/>`));
    p.push('</g>');
  } else {
    p.push(`<g fill="${INK}" font-family="${esc(o.family)}">`);
    d.texts.forEach(t => p.push(`<text x="${n(t.x)}" y="${n(t.y)}" font-size="${n(t.size)}"${t.role === 'example' ? ' font-style="italic"' : ''} xml:space="preserve">${esc(t.text)}</text>`));
    p.push('</g>');
  }
  p.push('</svg>');
  return p.join('');
}
