import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packagesIn, collectLicenses, licensesText } from '../scripts/licenses.mjs';

test('paquetes de un metafile de esbuild, sin repetir', () => {
  const inputs = { 'src/app.js': {}, 'node_modules/jspdf/dist/a.js': {}, 'node_modules/jspdf/dist/b.js': {}, 'node_modules/@babel/runtime/x.js': {} };
  assert.deepEqual(packagesIn(inputs), ['@babel/runtime', 'jspdf']);
});

test('cada paquete trae nombre, versión, licencia y su texto con el copyright', () => {
  const libs = collectLicenses(['jspdf', 'jszip', 'cssesc', 'pako']);
  for (const l of libs) {
    assert.ok(l.name && l.version && l.license, l.name);
    assert.match(l.text, /copyright/i, l.name);
  }
  assert.equal(libs.find(l => l.name === 'jszip').license, '(MIT OR GPL-3.0-or-later)');
});

test('texto plano de avisos: un bloque por paquete', () => {
  const s = licensesText(collectLicenses(['jspdf', 'svgpath']));
  assert.match(s, /== jspdf \d/);
  assert.match(s, /== svgpath \d/);
});
