// Catálogo de fuentes incluidas (OFL) y medición de texto con opentype.js.
import opentype from 'opentype.js';

export const FONTS = [
  { id: 'crimson', label: 'Crimson Text', family: 'Crimson Text', serif: true, regular: 'crimson-Regular.ttf', italic: 'crimson-Italic.ttf' },
  // Liberation Serif 2.1.5: misma métrica que Times New Roman. Archivos sin modificar
  // (tiene «Reserved Font Name», así que no se reduce ni se renombra).
  { id: 'liberation', label: 'Liberation Serif', family: 'Liberation Serif', serif: true, regular: 'liberation-Regular.ttf', italic: 'liberation-Italic.ttf', unmodified: true, note: { es: 'compatible con Times New Roman', en: 'Times New Roman compatible' } },
  { id: 'literata', label: 'Literata', family: 'Literata 12pt', serif: true, regular: 'literata-Regular.ttf', italic: 'literata-Italic.ttf' },
  { id: 'garamond', label: 'EB Garamond', family: 'EB Garamond', serif: true, regular: 'garamond-Regular.ttf', italic: 'garamond-Italic.ttf' },
  { id: 'notoserif', label: 'Noto Serif', family: 'Noto Serif', serif: true, regular: 'notoserif-Regular.ttf', italic: 'notoserif-Italic.ttf' },
  { id: 'opensans', label: 'Open Sans', family: 'Open Sans', serif: false, regular: 'opensans-Regular.ttf', italic: 'opensans-Italic.ttf' },
  { id: 'inter', label: 'Inter', family: 'Inter', serif: false, regular: 'inter-Regular.ttf', italic: 'inter-Italic.ttf' },
];

// Fuente de reserva para los caracteres que falten (griego, ∅, ≠, ‖, flechas).
export const FALLBACK = 'garamond';

// Etiqueta en el selector, con su nota en el idioma de la interfaz.
export const fontLabel = (f, lang) => f.note ? `${f.label} (${f.note[lang] || f.note.es})` : f.label;

// Texto LEEME del .zip de la fuente.
export function fontReadme(f) {
  const sub = f.unmodified
    ? 'Archivos originales, sin modificar / Original, unmodified files.'
    : 'Archivo reducido a los caracteres latinos / Subset to Latin characters.';
  return `${f.label}\n\nES: Para instalar la fuente, abre cada archivo .ttf y elige «Instalar». Luego cierra y vuelve a abrir PowerPoint.\nEN: To install the font, open each .ttf file and choose “Install”. Then close and reopen PowerPoint.\n\nLicencia / License: SIL Open Font License 1.1 (OFL.txt). ${sub}\n`;
}

export const fontById = (id) => FONTS.find(f => f.id === id) || FONTS[0];

export function parseFont(arrayBuffer) { return opentype.parse(arrayBuffer); }

// fonts: {regular, italic, fallback?: {regular, italic}} (opentype.Font).
// Los caracteres que la fuente no tiene (p. ej. griego en Crimson Text) se toman de la fuente de reserva.
function pick(fonts, ch, italic) {
  const f = italic ? fonts.italic : fonts.regular;
  if (f.charToGlyphIndex(ch)) return f;
  const fb = fonts.fallback && (italic ? fonts.fallback.italic : fonts.fallback.regular);
  if (fb && fb.charToGlyphIndex(ch)) return fb;
  return f;
}
export function runs(fonts, text, italic) {
  const out = [];
  for (const ch of String(text)) {
    const f = /\s/.test(ch) ? (out.length ? out[out.length - 1].font : (italic ? fonts.italic : fonts.regular)) : pick(fonts, ch, italic);
    if (out.length && out[out.length - 1].font === f) out[out.length - 1].text += ch;
    else out.push({ font: f, text: ch });
  }
  return out;
}

// Devuelve (texto, rol, tamaño) → ancho en pt.
export function makeMeasure(fonts) {
  return (text, role, size) => runs(fonts, text, role === 'example').reduce((w, r) => w + r.font.getAdvanceWidth(r.text, size, { kerning: true }), 0);
}

// Contorno del texto (datos de ruta SVG) en la posición dada (y = línea de base).
// Trazos SVG con 2 decimales. No se usa toPathData de opentype.js: su redondeo devuelve NaN
// cuando una coordenada cae casi en un entero (p. ej. 60.00000000000001), y el navegador
// deja de dibujar la palabra desde ese punto.
const num = (v) => { const n = Math.round(v * 100) / 100; return String(n === 0 ? 0 : n); };
export function pathToD(commands) {
  let d = '';
  for (const c of commands) {
    if (c.type === 'Z') d += 'Z';
    else if (c.type === 'M' || c.type === 'L') d += c.type + num(c.x) + ' ' + num(c.y);
    else if (c.type === 'Q') d += 'Q' + num(c.x1) + ' ' + num(c.y1) + ' ' + num(c.x) + ' ' + num(c.y);
    else if (c.type === 'C') d += 'C' + num(c.x1) + ' ' + num(c.y1) + ' ' + num(c.x2) + ' ' + num(c.y2) + ' ' + num(c.x) + ' ' + num(c.y);
  }
  return d;
}

export function textPath(fonts, text, x, y, size, italic) {
  let d = '';
  for (const r of runs(fonts, text, italic)) {
    d += pathToD(r.font.getPath(r.text, x, y, size, { kerning: true }).commands);
    x += r.font.getAdvanceWidth(r.text, size, { kerning: true });
  }
  return d;
}

// Caracteres que ni la fuente ni la de reserva pueden dibujar.
export function missingChars(text, fonts) {
  const miss = new Set();
  for (const ch of String(text)) {
    if (/\s/.test(ch) || fonts.regular.charToGlyphIndex(ch)) continue;
    if (fonts.fallback && fonts.fallback.regular.charToGlyphIndex(ch)) continue;
    miss.add(ch);
  }
  return [...miss];
}
