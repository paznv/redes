// Archivos .json compatibles con los esquemas de Instancias (spec §9).
import { FONTS } from './fonts.js';

export const DEFAULT_RED = { font: 'crimson', size: 12, spacing: 5, realizations: true, examples: false };

const clamp = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const validFont = (f) => typeof f === 'string' && (FONTS.some(x => x.id === f) || /^local:.+/.test(f));

export function cleanRed(r) {
  r = r && typeof r === 'object' ? r : {};
  return {
    font: validFont(r.font) ? r.font : DEFAULT_RED.font,
    size: clamp(r.size, 9, 18, DEFAULT_RED.size),
    spacing: clamp(r.spacing, 0, 10, DEFAULT_RED.spacing),
    realizations: typeof r.realizations === 'boolean' ? r.realizations : DEFAULT_RED.realizations,
    examples: typeof r.examples === 'boolean' ? r.examples : DEFAULT_RED.examples,
  };
}

export function toFile(s) {
  return {
    instancias: 'esquema', v: 1,
    name: String(s.name || ''),
    code: String(s.code || 'red').slice(0, 6),
    color: s.color || '#4aa3a0',
    ref: String(s.ref || ''),
    lv: s.lv ?? null,
    src: String(s.src || ''),
    red: cleanRed(s.red),
  };
}

export function fromFile(o) {
  if (!o || typeof o !== 'object' || o.instancias !== 'esquema' || typeof o.src !== 'string' || !o.name) throw new Error('invalid');
  return {
    name: String(o.name), src: o.src,
    code: String(o.code || 'red').slice(0, 6), color: o.color || '#4aa3a0',
    ref: String(o.ref || ''), lv: o.lv ?? null,
    red: cleanRed(o.red),
  };
}
