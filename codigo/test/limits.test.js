import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pngDpi, safeFontName } from '../src/limits.js';

test('detalles: resolución del PNG se reduce en redes muy grandes', () => {
  assert.equal(pngDpi(800, 500), 300);
  const d = pngDpi(800, 9000);
  assert.ok(d < 300 && d >= 72);
  assert.ok(9000 * d / 72 <= 16000);
  assert.ok((800 * d / 72) * (9000 * d / 72) <= 2.5e8);
  const e = pngDpi(6000, 6000);
  assert.ok((6000 * e / 72) ** 2 <= 2.5e8);
});

test('detalles: nombre de fuente seguro para PowerPoint', () => {
  assert.equal(safeFontName('Times New Roman'), 'Times New Roman');
  assert.equal(safeFontName('A&B <x> "y"'), 'AB x y');
});
