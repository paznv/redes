import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { open, setSrc, fixture } from './util.mjs';

test('dibuja la red al escribir', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  await expect(page.locator('#canvas svg')).toContainText('declarativo');
  await expect(page.locator('#canvas svg')).toContainText('MODO');
});

test('interruptor de realizaciones', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  await expect(page.locator('#canvas svg')).toContainText('tono descendente');
  await page.uncheck('#opt-real');
  await expect(page.locator('#canvas svg')).not.toContainText('tono descendente');
});

test('> al inicio de línea se convierte en ↘', async ({ page }) => {
  await open(page);
  await page.fill('#src', 'x\n  a\n');
  await page.focus('#src');
  await page.keyboard.press('End');
  await page.evaluate(() => { const t = document.querySelector('#src'); t.selectionStart = t.selectionEnd = t.value.length; });
  await page.keyboard.type('    > +P');
  await expect(page.locator('#src')).toHaveValue('x\n  a\n    ↘ +P');
});

test('guardar y abrir un .json de Instancias', async ({ page }) => {
  await open(page);
  await page.fill('#name', 'Modo en español');
  await setSrc(page, fixture('modo.txt'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-save')]);
  expect(dl.suggestedFilename()).toBe('modo-en-espanol.json');
  const p = await dl.path();
  const o = JSON.parse(readFileSync(p, 'utf8'));
  expect(o.instancias).toBe('esquema');
  expect(o.src).toBe(fixture('modo.txt'));
  await setSrc(page, 'otra\n  cosa');
  await page.setInputFiles('#file-open', p);
  await expect(page.locator('#src')).toHaveValue(fixture('modo.txt'));
  await expect(page.locator('#name')).toHaveValue('Modo en español');
});

test('abrir un esquema de Instancias sin condición de entrada', async ({ page }) => {
  await open(page);
  await page.setInputFiles('#file-open', path.resolve('fixtures/compromiso.json'));
  await expect(page.locator('#canvas svg')).toContainText('COMPROMISO');
  await expect(page.locator('#canvas svg')).toContainText('heteroglosia');
});

test('archivo no válido: aviso y el texto no cambia', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  a');
  await page.setInputFiles('#file-open', path.resolve('package.json'));
  await expect(page.locator('#toast')).toContainText('Archivo no válido');
  await expect(page.locator('#src')).toHaveValue('x\n  a');
});

test('editor vacío: mensaje y sin errores', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await open(page);
  await setSrc(page, '');
  await expect(page.locator('#canvas')).toContainText('Escribe tu red a la izquierda');
  expect(errs).toEqual([]);
});

test('avisos por línea', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n   a');
  await expect(page.locator('#warnings')).toContainText('2');
});

test('guardado automático', async ({ page }) => {
  await open(page);
  await setSrc(page, 'guardada\n  sí');
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.locator('#src')).toHaveValue('guardada\n  sí');
});

test('nueva red y deshacer', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  a');
  await page.click('#btn-new');
  await expect(page.locator('#src')).toHaveValue('');
  await page.click('#toast button');
  await expect(page.locator('#src')).toHaveValue('x\n  a');
});

test('cambio de idioma', async ({ page }) => {
  await open(page);
  await expect(page.locator('#btn-export')).toHaveText('Exportar…');
  await page.click('#lang-en');
  await expect(page.locator('#btn-export')).toHaveText('Export…');
});

test('cambiar fuente y tamaño redibuja', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const w1 = await page.locator('#canvas svg').getAttribute('width');
  await page.selectOption('#opt-size', '16');
  await page.waitForTimeout(200);
  const w2 = await page.locator('#canvas svg').getAttribute('width');
  expect(Number(w2)).toBeGreaterThan(Number(w1));
  await page.selectOption('#opt-font', 'inter');
  await expect(page.locator('#canvas svg g[font-family]')).toHaveAttribute('font-family', 'Inter');
});

test('ninguna conexión externa', async ({ page }) => {
  const bad = await open(page);
  await setSrc(page, fixture('modo.txt'));
  await page.selectOption('#opt-font', 'garamond');
  await page.waitForTimeout(300);
  expect(bad).toEqual([]);
});

test('el aviso flotante está oculto al abrir', async ({ page }) => {
  await open(page);
  await expect(page.locator('#toast')).toBeHidden();
});

test('Guía y Acerca de se abren', async ({ page }) => {
  await open(page);
  await page.click('#btn-guide');
  await expect(page.locator('#dlg')).toContainText('Condición de entrada compuesta');
  await page.click('#dlg-close');
  await page.click('#btn-about');
  await expect(page.locator('#dlg')).toContainText('práctica habitual');
  await expect(page.locator('#dlg')).toContainText('Paz Navia Vidal');
});

test('revisión: la app arranca aunque lo guardado no se pueda dibujar', async ({ page }) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await open(page);
  await page.evaluate(() => localStorage.setItem('redes.actual', JSON.stringify({ instancias: 'esquema', v: 1, name: 'x', src: 'cláusula\n  MODO', red: { size: 12 } })));
  await page.reload();
  await expect(page.locator('#src')).toHaveValue('cláusula\n  MODO');
  await page.focus('#src');
  await page.keyboard.press('End');
  await page.keyboard.type('\n    mayor');
  await expect(page.locator('#canvas svg')).toContainText('mayor');
  await page.click('#lang-en');
  await expect(page.locator('#btn-export')).toHaveText('Export…');
  expect(errs).toEqual([]);
});

test('revisión: Ctrl+Z deshace después de Tab y de ↘', async ({ page }) => {
  await open(page);
  await setSrc(page, '');
  await page.focus('#src');
  await page.keyboard.type('x\n');
  await page.keyboard.press('Tab');
  await page.keyboard.type('a\n');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.type('> b');
  await expect(page.locator('#src')).toHaveValue('x\n  a\n    ↘ b');
  const seen = [];
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Control+z'); seen.push(await page.inputValue('#src')); }
  expect(seen.some(v => v.endsWith('>'))).toBeTruthy();
  expect(seen).toContain('');
});

test('revisión: abrir un archivo se puede deshacer', async ({ page }) => {
  await open(page);
  await setSrc(page, 'mi red\n  sin guardar');
  await page.setInputFiles('#file-open', path.resolve('fixtures/compromiso.json'));
  await expect(page.locator('#canvas svg')).toContainText('COMPROMISO');
  await page.click('#toast button');
  await expect(page.locator('#src')).toHaveValue('mi red\n  sin guardar');
});

test('revisión: avisa de caracteres que la fuente no puede dibujar', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  a ☃\n  α');
  await expect(page.locator('#warnings')).toContainText('☃');
  await expect(page.locator('#warnings')).not.toContainText('α');
});

test('sistema recursivo en la app y en la ayuda', async ({ page }) => {
  await open(page);
  await setSrc(page, 'complejo de cláusulas\n  TAXIS (recursivo)\n    parataxis\n    hipotaxis');
  await expect(page.locator('#canvas svg')).toContainText('‘seguir’');
  await expect(page.locator('#canvas svg path[data-kind="loop"]')).toHaveCount(1);
  await expect(page.locator('#how')).toContainText('(recursivo)');
  await page.click('#btn-guide');
  await expect(page.locator('#dlg')).toContainText('TAXIS (recursivo)');
});

test('detalles: aviso si el guardado automático falla', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = function () { throw new Error('lleno'); }; });
  await open(page);
  await setSrc(page, 'x\n  a');
  await page.waitForTimeout(400);
  await expect(page.locator('#toast')).toContainText('No se pudo guardar automáticamente');
});

test('detalles: aviso si otra pestaña edita una red', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await other.fill('#src', 'otra\n  pestaña');
  await other.waitForTimeout(500);
  await expect(page.locator('#toast')).toContainText('otra pestaña');
});

test('detalles: Esc y luego Tab sale del editor', async ({ page }) => {
  await open(page);
  await page.focus('#src');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.id)).not.toBe('src');
  await page.focus('#src');
  const v = await page.inputValue('#src');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.id)).toBe('src');
  expect((await page.inputValue('#src')).length).toBe(v.length + 2);
});

test('detalles: aviso de ^T en una línea de sistema', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  MODO ^T\n    a');
  await expect(page.locator('#warnings')).toContainText('rasgo');
});

test('nombre y logo: Redes, diagramación para lingüística sistémico-funcional', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle('Redes: diagramación para lingüística sistémico-funcional');
  await expect(page.locator('.bname')).toHaveText('Redes');
  await expect(page.locator('.bsub')).toHaveText('diagramación para lingüística sistémico-funcional');
  await expect(page.locator('header .logo rect[fill="#f6d55c"]')).toHaveCount(1);
  await page.click('#btn-about');
  await expect(page.locator('#dlg')).toContainText('Redes: diagramación para lingüística sistémico-funcional');
  await expect(page.locator('#dlg')).not.toContainText('nombre provisional');
  await page.click('#dlg-close');
  await page.click('#lang-en');
  await expect(page.locator('.bsub')).toHaveText('diagramming for systemic functional linguistics');
});

test('el logo de la barra se ve del alto del nombre y el descriptor', async ({ page }) => {
  await open(page);
  const logo = await page.locator('header .logo').boundingBox();
  const brand = await page.locator('header .brand').boundingBox();
  expect(logo.height).toBeGreaterThanOrEqual(38);
  expect(logo.height).toBeGreaterThanOrEqual(brand.height - 2);
});

for (const width of [1100, 900, 700, 420]) {
  test(`pantalla angosta (${width} px): la barra no tapa el contenido`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const top = await page.locator('header.top').boundingBox();
    for (const sel of ['#side', 'main']) {
      const b = await page.locator(sel).boundingBox();
      expect(b.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
    }
    for (const sel of ['#lang-en', '#btn-about', '#btn-export']) {
      const b = await page.locator(sel).boundingBox();
      expect(b.y + b.height).toBeLessThanOrEqual(top.y + top.height + 1);
    }
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollW).toBeLessThanOrEqual(width + 1);
  });
}

test('Acerca de: avisos de licencia de las librerías incluidas', async ({ page }) => {
  await open(page);
  await page.click('#btn-about');
  for (const n of ['jspdf', 'opentype.js', 'pptxgenjs', 'svg2pdf.js', 'jszip']) await expect(page.locator('#libs')).toContainText(n);
  await page.click('#libs summary');
  await expect(page.locator('#libs pre')).toContainText('Permission is hereby granted');
});

test('encabezado: logo y nombre a buen tamaño', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const logo = await page.locator('header .logo').boundingBox();
  expect(logo.height).toBeGreaterThanOrEqual(52);
  const fs = (sel) => page.locator(sel).evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  expect(await fs('.bname')).toBeGreaterThanOrEqual(22);
  expect(await fs('.bsub')).toBeGreaterThanOrEqual(14);
});

test('«rasgo (recursivo)»: dibuja ‖ / ‘seguir’ y el lazo; avisa si el rasgo no tiene opciones', async ({ page }) => {
  await open(page);
  await page.fill('#name', '');
  await page.fill('#src', 'invitar\n  señalizar (recursivo)\n    actitud anidada\n    por compromiso\n  posibilitar');
  await expect(page.locator('#canvas svg path[data-kind="loop"]')).toHaveCount(1);
  await expect(page.locator('#canvas')).not.toContainText('(recursivo)');
  await page.fill('#src', 'invitar\n  señalizar (recursivo)\n  posibilitar');
  await expect(page.locator('#warnings')).toContainText('«(recursivo)» va en un rasgo');
});

test('condición de entrada compuesta: se dibuja la red del pronombre y avisa si un rasgo no está', async ({ page }) => {
  await open(page);
  await page.fill('#name', '');
  const P = 'pronombre\n  PERSONA\n    1ra\n    2da\n    3ra\n  NÚMERO\n    singular\n    plural\n';
  await page.fill('#src', P + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  await expect(page.locator('#warnings li')).toHaveCount(0);
  await expect(page.locator('#canvas svg path[data-kind="brace"]')).toHaveCount(2);
  await page.fill('#src', P + '(3era y singular)\n  GÉNERO\n    fem\n    masc');
  await expect(page.locator('#warnings')).toContainText('el rasgo «3era» no está en la red');
});

test('condición compuesta: avisa si «y» une opciones del mismo sistema; acepta un grupo entre paréntesis', async ({ page }) => {
  await open(page);
  await page.fill('#name', '');
  const P = 'pronombre\n  PERSONA\n    1ra ↘yo\n    2da\n    3ra\n  NÚMERO\n    singular\n    plural\n';
  await page.fill('#src', P + '(3ra y singular y plural)\n  GÉNERO\n    fem\n    masc');
  await expect(page.locator('#warnings')).toContainText('«singular» y «plural» son opciones del mismo sistema');
  await page.fill('#src', P + '(3ra o (1ra y plural))\n  GÉNERO\n    fem\n    masc');
  await expect(page.locator('#warnings li')).toHaveCount(0);
  await expect(page.locator('#canvas svg')).toContainText('GÉNERO');
});

test('> después del rasgo también se convierte en ↘; no dentro de una condición compuesta', async ({ page }) => {
  await open(page);
  await page.fill('#src', 'x\n  B\n');
  await page.focus('#src');
  await page.evaluate(() => { const t = document.querySelector('#src'); t.selectionStart = t.selectionEnd = t.value.length; });
  await page.keyboard.type('    fem >ella');
  await expect(page.locator('#src')).toHaveValue('x\n  B\n    fem ↘ella');
  await page.keyboard.type('\n(poder > alto');
  await expect(page.locator('#src')).toHaveValue('x\n  B\n    fem ↘ella\n(poder > alto');
});

test('si hay realizaciones y están ocultas, se avisa', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  B\n    a ↘uno\n    b');
  await expect(page.locator('#warnings li')).toHaveCount(0);
  await page.uncheck('#opt-real');
  await expect(page.locator('#warnings')).toContainText('Realizaciones');
  await page.check('#opt-real');
  await expect(page.locator('#warnings li')).toHaveCount(0);
});
