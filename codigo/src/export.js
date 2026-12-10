// Exportar a PNG, SVG, PDF y PPTX, y descargar la fuente (spec §2.3, §8).
import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import { drawingToSVG, INK, braceRadius } from './svg.js';
import { fontById, fontReadme } from './fonts.js';
import { safeFontName, pngDpi } from './limits.js';

const PT = 1 / 72; // pulgadas por punto

// ---------- PNG ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xffffffff; for (const b of u8) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
// Inserta un bloque pHYs (resolución) tras IHDR para que Word y otros programas usen el tamaño real.
export function withDpi(u8, dpi) {
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // pHYs
  dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  const end = 33; // firma (8) + IHDR (25)
  const out = new Uint8Array(u8.length + 21);
  out.set(u8.subarray(0, end)); out.set(chunk, end); out.set(u8.subarray(end), end + 21);
  return out;
}

function svgToImage(svg) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(u); res(img); };
    img.onerror = (e) => { URL.revokeObjectURL(u); rej(e); };
    img.src = u;
  });
}

export async function exportPNG(svg, wPt, hPt, { dpi = 300, transparent = false } = {}) {
  const img = await svgToImage(svg);
  const c = document.createElement('canvas');
  c.width = Math.round(wPt * dpi / 72); c.height = Math.round(hPt * dpi / 72);
  const ctx = c.getContext('2d');
  if (!transparent) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return new Blob([withDpi(new Uint8Array(await blob.arrayBuffer()), dpi)], { type: 'image/png' });
}

// ---------- SVG ----------
// Con `fonts` el texto va en trazos; sin ellos (fuente instalada) va como texto.
export function exportSVG(d, { fonts, family, transparent }) {
  const s = drawingToSVG(d, { fonts, family, transparent });
  return s.replace(/ width="([\d.]+)" height="([\d.]+)"/, ' width="$1pt" height="$2pt"');
}

// ---------- PDF ----------
export async function exportPDF(d, { fonts, family, transparent }) {
  const doc = new jsPDF({ unit: 'pt', format: [d.width, d.height], orientation: d.width > d.height ? 'landscape' : 'portrait', compress: true });
  if (fonts) {
    const el = new DOMParser().parseFromString(drawingToSVG(d, { fonts, family, transparent }), 'image/svg+xml').documentElement;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-99999px;top:0';
    box.appendChild(el); document.body.appendChild(box);
    try { await doc.svg(el, { x: 0, y: 0, width: d.width, height: d.height }); } finally { box.remove(); }
  } else {
    const png = await exportPNG(drawingToSVG(d, { family, transparent }), d.width, d.height, { dpi: pngDpi(d.width, d.height), transparent });
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(png); });
    doc.addImage(url, 'PNG', 0, 0, d.width, d.height);
  }
  return doc.output('blob');
}

// ---------- PPTX ----------
// Formas en coordenadas relativas a su caja (pulgadas).
function shapePoints(cmds) {
  // cmds: [{m:[x,y]}|{l:[x,y]}|{q:[cx,cy,x,y]}] en pt absolutos.
  const xs = [], ys = [];
  cmds.forEach(c => { const v = c.m || c.l || c.q; for (let i = 0; i < v.length; i += 2) { xs.push(v[i]); ys.push(v[i + 1]); } });
  const pad = 1;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, x1 = Math.max(...xs) + pad, y1 = Math.max(...ys) + pad;
  const r = (x, y) => ({ x: (x - x0) * PT, y: (y - y0) * PT });
  const points = cmds.map(c => c.m ? { ...r(c.m[0], c.m[1]), moveTo: true } : c.l ? r(c.l[0], c.l[1]) : { ...r(c.q[2], c.q[3]), curve: { type: 'quadratic', x1: (c.q[0] - x0) * PT, y1: (c.q[1] - y0) * PT } });
  return { x: x0 * PT, y: y0 * PT, w: (x1 - x0) * PT, h: (y1 - y0) * PT, points };
}
export function braceCmds(b, w) {
  const { x, y1, y2, ym } = b;
  const r = braceRadius(b, w);
  const m = x + w / 2;
  return [{ m: [x + w, y1] }, { q: [m, y1, m, y1 + r] }, { l: [m, ym - r] }, { q: [m, ym, x, ym] }, { q: [m, ym, m, ym + r] }, { l: [m, y2 - r] }, { q: [m, y2, x + w, y2] }];
}
export function loopCmds(l) {
  const { x1, y1, xb, yb, ybot, r } = l, xr = x1 + r;
  return [{ m: [x1, y1] }, { q: [xr, y1, xr, y1 + r] }, { l: [xr, ybot - r] }, { q: [xr, ybot, x1, ybot] }, { l: [xb + r, ybot] }, { q: [xb, ybot, xb, ybot - r] }, { l: [xb, yb] }];
}
const arrowCmds = (a, s) => [{ m: [a.x - 0.42 * s, a.y - 0.19 * s] }, { l: [a.x, a.y] }, { l: [a.x - 0.42 * s, a.y + 0.19 * s] }];
function realCmds(a) {
  const k = a.size, x0 = a.x, y0 = a.y - 0.72 * k, x1 = a.x + 0.55 * k, y1 = a.y - 0.17 * k;
  return [{ m: [x0, y0] }, { l: [x1, y1] }, { m: [x1 - 0.3 * k, y1] }, { l: [x1, y1] }, { l: [x1, y1 - 0.3 * k] }];
}

export async function exportPPTX(d, { family, fonts, measure }) {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'RED', width: d.width * PT, height: d.height * PT });
  pptx.layout = 'RED';
  const slide = pptx.addSlide();
  const color = INK.slice(1).toUpperCase();
  const lw = Math.max(0.5, 0.06 * (d.size || 12));
  const line = { color, width: lw };
  d.lines.forEach(l => slide.addShape(pptx.ShapeType.line, { x: Math.min(l.x1, l.x2) * PT, y: Math.min(l.y1, l.y2) * PT, w: Math.abs(l.x2 - l.x1) * PT, h: Math.abs(l.y2 - l.y1) * PT, line }));
  const geo = [...d.arrows.map(a => arrowCmds(a, d.size || 12)), ...d.braces.map(b => braceCmds(b, d.braceW)), ...d.realArrows.map(realCmds), ...(d.loops || []).map(loopCmds)];
  geo.forEach(cmds => slide.addShape(pptx.ShapeType.custGeom, { ...shapePoints(cmds), line, fill: { type: 'none' } }));
  // Línea de base → borde superior del cuadro de texto según las métricas de la fuente.
  const asc = (role) => { const f = fonts && (role === 'example' ? fonts.italic : fonts.regular); return f ? f.tables.os2.usWinAscent / f.unitsPerEm : 0.9; };
  const desc = (role) => { const f = fonts && (role === 'example' ? fonts.italic : fonts.regular); return f ? f.tables.os2.usWinDescent / f.unitsPerEm : 0.25; };
  d.texts.forEach(t => {
    const wPt = measure(t.text, t.role, t.size) * 1.08 + 2;
    slide.addText(t.text, {
      x: t.x * PT, y: (t.y - asc(t.role) * t.size) * PT, w: wPt * PT, h: (asc(t.role) + desc(t.role)) * t.size * PT,
      fontFace: safeFontName(family), fontSize: t.size, color, italic: t.role === 'example', margin: 0, valign: 'top', align: 'left', wrap: false, fit: 'none',
    });
  });
  return pptx.write({ outputType: 'blob' });
}

// ---------- fuente para instalar ----------
export async function fontZip(id) {
  const f = fontById(id);
  const z = new JSZip();
  const bin = (b64) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  z.file(f.regular, bin(window.__FONTDATA[f.regular]));
  z.file(f.italic, bin(window.__FONTDATA[f.italic]));
  z.file('OFL.txt', window.__OFL[f.id]);
  z.file('LEEME-README.txt', fontReadme(f));
  return z.generateAsync({ type: 'blob' });
}
