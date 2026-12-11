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

const ui = () => readFileSync(new URL('../src/ui.html', import.meta.url), 'utf8');

test('ícono de la pestaña: el dibujo se lee completo', () => {
  const href = ui().match(/<link rel="icon" href="([^"]*)"/)[1];
  assert.ok(href.startsWith('data:image/svg+xml,'));
  const svg = decodeURIComponent(href.slice('data:image/svg+xml,'.length));
  assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<\/svg>$/);
  assert.ok(svg.includes('#f6d55c') && svg.includes('#a8c5e6'), 'colores del logo');
});

test('buscadores: dirección canónica, ficha de software y título principal', () => {
  const h = ui();
  assert.match(h, /<link rel="canonical" href="https:\/\/paznv\.github\.io\/redes\/">/);
  assert.match(h, /<meta name="twitter:card" content="summary_large_image">/);
  const ld = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld['@type'], 'SoftwareApplication');
  assert.equal(ld.url, 'https://paznv.github.io/redes/');
  assert.equal(ld.offers.price, '0');
  assert.equal(ld.author.name, 'Paz Navia Vidal');
  assert.ok(ld.keywords.includes('redes sistémicas') && ld.keywords.includes('system networks'));
  assert.match(h, /<h1 class="brand"><span class="bname" data-t="appName">Redes<\/span><span class="bsub" data-t="appSub">diagramación para lingüística sistémico-funcional<\/span><\/h1>/);
});

test('robots.txt y sitemap.xml para publicar', () => {
  const r = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.match(r, /Sitemap: https:\/\/paznv\.github\.io\/redes\/sitemap\.xml/);
  const s = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  assert.match(s, /<loc>https:\/\/paznv\.github\.io\/redes\/<\/loc>/);
});
