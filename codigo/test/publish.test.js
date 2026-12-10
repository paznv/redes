import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STR, VERSION, APP_URL } from '../src/i18n.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const plain = (h) => h.replace(/<[^>]+>/g, '');

test('versión 1.0 en package.json y en la app', () => {
  assert.equal(VERSION, '1.0');
  assert.equal(pkg.version, '1.0.0');
  assert.equal(APP_URL, 'https://paznv.github.io/redes/');
});

test('Cómo citar: versión, año y dirección', () => {
  assert.ok(plain(STR.es.aboutBody).includes('Navia Vidal, P. (2026). Redes: diagramación para lingüística sistémico-funcional (versión 1.0) [Software]. https://paznv.github.io/redes/'));
  assert.ok(plain(STR.en.aboutBody).includes('(version 1.0) [Software]. https://paznv.github.io/redes/'));
  for (const L of ['es', 'en']) assert.ok(!/0\.3/.test(STR[L].aboutBody), L);
});

test('package.json: licencia como Instancias y dependencias declaradas', () => {
  assert.equal(pkg.license, 'GPL-3.0-only');
  for (const d of ['jspdf', 'jszip', 'opentype.js', 'pptxgenjs', 'svg2pdf.js']) assert.ok(pkg.dependencies[d], d);
  for (const d of ['esbuild', '@playwright/test']) assert.ok(pkg.devDependencies?.[d] && !pkg.dependencies[d], d);
});

test('la página trae descripción y vista previa para compartir el enlace', () => {
  const ui = readFileSync(new URL('../src/ui.html', import.meta.url), 'utf8');
  assert.match(ui, /<meta name="description" content="[^"]+">/);
  assert.match(ui, /<meta property="og:image" content="https:\/\/paznv\.github\.io\/redes\/vista-previa\.png">/);
  assert.match(ui, /<meta property="og:title" content="Redes: diagramación para lingüística sistémico-funcional">/);
});

test('los scripts no dependen de rutas de un computador en particular', () => {
  for (const f of ['scripts/export-sample.mjs', 'scripts/shot.mjs', 'playwright.config.mjs']) {
    const s = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(!/['"]\/opt\/|['"]\/tmp\//.test(s), f);
  }
});
