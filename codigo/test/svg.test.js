import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseNetwork } from '../src/parse.js';
import { layoutNetwork } from '../src/layout.js';
import { FONTS, FALLBACK, makeMeasure, parseFont, missingChars } from '../src/fonts.js';
import { drawingToSVG } from '../src/svg.js';
import { fixture, fixtureJSON } from './helpers.js';

const load = (id) => {
  const f = FONTS.find(x => x.id === id);
  const rd = (n) => parseFont(readFileSync(new URL('../vendor/fonts/' + n, import.meta.url)).buffer.slice(0));
  return { regular: rd(f.regular), italic: rd(f.italic) };
};
const crimson = load('crimson');
const measure = makeMeasure(crimson);
const draw = (src, extra = {}) => layoutNetwork(parseNetwork(src).root, { measure, size: 12, spacing: 5, realizations: true, examples: false, ...extra });

test('catálogo de fuentes: siete fuentes con regular y cursiva', () => {
  assert.deepEqual(FONTS.map(f => f.id), ['crimson', 'liberation', 'literata', 'garamond', 'notoserif', 'opensans', 'inter']);
  for (const f of FONTS) assert.ok(f.family && f.label && f.regular.endsWith('.ttf') && f.italic.endsWith('.ttf'));
});

test('medida real con la fuente', () => {
  const w = measure('declarativo', 'feature', 16);
  assert.ok(w > 60 && w < 90, String(w));
});

test('SVG con texto: viewBox del dibujo y nombre del sistema', () => {
  const d = draw(fixture('modo.txt'));
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: false });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes(`viewBox="0 0 ${d.width.toFixed(2)} ${d.height.toFixed(2)}"`));
  assert.ok(svg.includes('>MODO<'));
  assert.ok(svg.includes('font-family'));
});

test('SVG en trazos: sin elementos de texto', () => {
  const d = draw(fixture('modo.txt'));
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: false, fonts: crimson });
  assert.ok(!svg.includes('<text'));
  assert.ok((svg.match(/<path/g) || []).length >= d.texts.length);
});

test('fondo blanco o transparente', () => {
  const d = draw('x\n  a\n  b');
  assert.ok(drawingToSVG(d, { family: 'Crimson Text', transparent: false }).includes('<rect'));
  assert.ok(!drawingToSVG(d, { family: 'Crimson Text', transparent: true }).includes('<rect'));
});

test('cada fuente tiene los símbolos de las realizaciones y los acentos', () => {
  for (const f of FONTS) {
    const ff = load(f.id);
    for (const c of '#^·/;:+-áéíóúñüçàèâêôœ¿¡()«»') {
      assert.ok(ff.regular.charToGlyph(c).index !== 0, `${f.id} regular sin «${c}»`);
      assert.ok(ff.italic.charToGlyph(c).index !== 0, `${f.id} cursiva sin «${c}»`);
    }
  }
});

test('escapa caracteres especiales en el SVG', () => {
  const d = draw('x\n  a<b & c');
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: true });
  assert.ok(svg.includes('a&lt;b &amp; c'));
});

test('compromiso se dibuja con llaves en el SVG', () => {
  const j = fixtureJSON('compromiso.json');
  const d = layoutNetwork(parseNetwork(j.src, { name: j.name }).root, { measure, size: 12, spacing: 5, realizations: true, examples: false });
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: false });
  assert.ok(svg.includes('data-kind="brace"'));
});

test('revisión: letras griegas y símbolos se dibujan con la fuente de reserva', () => {
  const fb = load(FALLBACK);
  const fonts = { ...crimson, fallback: fb };
  const m = makeMeasure(fonts);
  assert.ok(m('α', 'realization', 12) > 2);
  const d = layoutNetwork(parseNetwork('x\n  a\n    ↘ α ^ β; ∅ ≠ γ θ ↗').root, { measure: m, size: 12, spacing: 5, realizations: true, examples: false });
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: true, fonts });
  const t = d.texts.find(x => x.role === 'realization');
  const one = drawingToSVG({ ...d, texts: [t], lines: [], arrows: [], braces: [], realArrows: [] }, { family: 'Crimson Text', transparent: true, fonts });
  // cada carácter visible aporta un trazo: la ruta del texto tiene contenido para α, β, ∅, ≠, γ, θ y ↗
  for (const c of 'αβ∅≠γθ↗') assert.equal(missingChars(c, fonts).length, 0, c);
  assert.ok(one.length > 600);
  assert.ok(svg.includes('<path'));
});

test('revisión: caracteres sin glifo en ninguna fuente se informan', () => {
  const fonts = { ...crimson, fallback: load(FALLBACK) };
  assert.deepEqual(missingChars('a ☃ b', fonts), ['☃']);
  assert.deepEqual(missingChars('↘ +P: finito', fonts), []);
});

test('recursivo: el lazo se dibuja en el SVG', () => {
  const d = draw('complejo\n  TAXIS (recursivo)\n    parataxis\n    hipotaxis');
  const svg = drawingToSVG(d, { family: 'Crimson Text', transparent: true });
  assert.ok(svg.includes('data-kind="loop"'));
  assert.ok(svg.includes('‘seguir’'));
  const fb = load(FALLBACK);
  for (const f of FONTS) assert.equal(missingChars('‖‘’αβΔ∅≠≤≥→←', { ...load(f.id), fallback: fb }).length, 0, f.id);
});

test('llaves chicas: tramos rectos visibles, sin forma de paréntesis', async () => {
  const { braceRadius } = await import('../src/svg.js');
  const d = layoutNetwork(parseNetwork(readFileSync(new URL('../fixtures/valoracion.txt', import.meta.url), 'utf8')).root, { size: 12, spacing: 5, realizations: true, examples: false, measure: (t, r, s) => t.length * s * 0.5 });
  for (const b of d.braces) {
    const r = braceRadius(b, d.braceW), half = Math.min(b.ym - b.y1, b.y2 - b.ym);
    assert.ok(half - 2 * r >= 0.4 * half, `tramo recto ${half - 2 * r} de ${half}`);
  }
  const big = d.braces.reduce((a, c) => (c.y2 - c.y1 > a.y2 - a.y1 ? c : a));
  assert.equal(braceRadius(big, d.braceW), 1.2 * d.braceW);
});

test('Liberation Serif: compatible con Times New Roman, archivos sin modificar', async () => {
  const { fontReadme } = await import('../src/fonts.js');
  const f = FONTS.find(x => x.id === 'liberation');
  assert.equal(f.family, 'Liberation Serif');
  assert.match(f.note.es, /Times New Roman/);
  assert.equal(f.unmodified, true);
  const ff = load('liberation');
  assert.ok(ff.regular.numGlyphs > 2000, 'archivo completo, no un subconjunto');
  assert.match(JSON.stringify(ff.regular.names), /Version 2\.1\.5/);
  assert.doesNotMatch(fontReadme(f), /reducido|Subset/);
  assert.match(fontReadme(FONTS[0]), /reducido/);
});

test('ninguna fuente modificada tiene «Reserved Font Name»', () => {
  for (const f of FONTS) {
    const lic = readFileSync(new URL('../vendor/fonts/OFL-' + f.id + '.txt', import.meta.url), 'utf8');
    const rfn = /with Reserved Font Names?/i.test(lic);
    assert.ok(!rfn || f.unmodified, `${f.id} tiene nombre reservado y está modificada`);
  }
  assert.ok(!FONTS.some(f => /Source|Gentium/.test(f.family)));
});

test('trazos de texto sin valores inválidos (NaN), aunque una coordenada caiga casi en un entero', async () => {
  const { textPath, pathToD } = await import('../src/fonts.js');
  const fonts = { ...load('literata'), fallback: load(FALLBACK) };
  assert.doesNotMatch(textPath(fonts, 'imperativo', 0, 57.77, 12, false), /NaN/);
  for (const w of ['interrogativo', 'elemental', 'tenacidad', 'reacción'])
    for (let x = 0; x < 300; x += 7.31) assert.doesNotMatch(textPath(fonts, w, x, 57.77, 12, false), /NaN/, `${w} en x=${x}`);
  assert.equal(pathToD([{ type: 'M', x: 60.00000000000001, y: 1e-15 }, { type: 'Q', x1: 1.006, y1: 2.5, x: 3, y: -0.004 }, { type: 'Z' }]), 'M60 0Q1.01 2.5 3 0Z');
});

test('llave que mira a la derecha (dir -1): brazos a la izquierda, punta en x', async () => {
  const { bracePath } = await import('../src/svg.js');
  const { braceCmds } = await import('../src/svg.js');
  const b = { x: 100, y1: 0, y2: 40, ym: 20, dir: -1 };
  assert.match(bracePath(b, 10), /^M90 0/);
  assert.match(bracePath(b, 10), / 100 20Q/);
  assert.match(bracePath({ x: 100, y1: 0, y2: 40, ym: 20 }, 10), /^M110 0/);
  const cmds = braceCmds(b, 10);
  assert.deepEqual(cmds[0], { m: [90, 0] });
  assert.equal(cmds[cmds.length - 1].q[2], 90);
});

test('PowerPoint: una línea que sube se voltea verticalmente; las demás no', async () => {
  const { lineBox } = await import('../src/svg.js');
  assert.deepEqual(lineBox({ x1: 0, y1: 10, x2: 10, y2: 0 }), { x: 0, y: 0, w: 10, h: 10, flipV: true });
  assert.deepEqual(lineBox({ x1: 10, y1: 0, x2: 0, y2: 10 }), { x: 0, y: 0, w: 10, h: 10, flipV: true });
  assert.equal(lineBox({ x1: 0, y1: 0, x2: 10, y2: 10 }).flipV, false);
  assert.equal(lineBox({ x1: 0, y1: 5, x2: 10, y2: 5 }).flipV, false);
});
