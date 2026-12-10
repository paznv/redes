import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { open, setSrc, fixture } from './util.mjs';

async function exportAs(page, fmt, opts = {}) {
  await page.click('#btn-export');
  await page.check(`#fmt-${fmt}`);
  if (opts.transparent) await page.check('#ex-transp');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ex-go')]);
  return { name: dl.suggestedFilename(), path: await dl.path() };
}
const pngSize = (b) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

test('PNG a 300 ppp con su tamaño exacto y metadatos de resolución', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const W = await page.evaluate(() => window.__redes.drawing().width);
  const f = await exportAs(page, 'png');
  const b = readFileSync(f.path);
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(Math.abs(pngSize(b).w - Math.round(W * 300 / 72))).toBeLessThanOrEqual(2);
  const i = b.indexOf('pHYs');
  expect(i).toBeGreaterThan(0);
  expect(b.readUInt32BE(i + 4)).toBe(11811);
  expect(f.name).toMatch(/\.png$/);
});

test('PNG de una red ancha (Compromiso) sale completo', async ({ page }) => {
  await open(page);
  await page.setInputFiles('#file-open', path.resolve('fixtures/compromiso.json'));
  await page.waitForTimeout(300);
  const d = await page.evaluate(() => { const x = window.__redes.drawing(); return { w: x.width, h: x.height }; });
  const b = readFileSync((await exportAs(page, 'png')).path);
  const s = pngSize(b);
  expect(Math.abs(s.w - Math.round(d.w * 300 / 72))).toBeLessThanOrEqual(2);
  expect(Math.abs(s.h - Math.round(d.h * 300 / 72))).toBeLessThanOrEqual(2);
});

test('fondo transparente o blanco', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const alpha = async (file) => page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, 1, 1).data[3];
  }, readFileSync(file).toString('base64'));
  expect(await alpha((await exportAs(page, 'png')).path)).toBe(255);
  await page.keyboard.press('Escape');
  expect(await alpha((await exportAs(page, 'png', { transparent: true })).path)).toBe(0);
});

test('SVG con el texto en trazos', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const W = await page.evaluate(() => window.__redes.drawing().width);
  const s = readFileSync((await exportAs(page, 'svg')).path, 'utf8');
  expect(s.startsWith('<svg')).toBeTruthy();
  expect(s).not.toContain('<text');
  expect(s).toContain(`viewBox="0 0 ${W.toFixed(2)} `);
  expect(s).toContain('width="' + W.toFixed(2) + 'pt"');
});

test('PDF del tamaño del dibujo', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const d = await page.evaluate(() => { const x = window.__redes.drawing(); return { w: x.width, h: x.height }; });
  const b = readFileSync((await exportAs(page, 'pdf')).path);
  expect(b.subarray(0, 4).toString()).toBe('%PDF');
  const m = b.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  expect(Math.abs(Number(m[1]) - d.w)).toBeLessThan(1);
  expect(Math.abs(Number(m[2]) - d.h)).toBeLessThan(1);
});

test('PowerPoint editable con la fuente elegida', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  const f = await exportAs(page, 'pptx');
  expect(f.name).toMatch(/\.pptx$/);
  const xml = execFileSync('unzip', ['-p', f.path, 'ppt/slides/slide1.xml']).toString();
  expect(xml).toContain('declarativo');
  expect(xml).toContain('typeface="Crimson Text"');
  expect(xml).toContain('custGeom');
});

test('descargar la fuente para PowerPoint', async ({ page }) => {
  await open(page);
  await page.click('#btn-export');
  await page.check('#fmt-pptx');
  await expect(page.locator('#ex-font')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ex-font')]);
  expect(dl.suggestedFilename()).toBe('Crimson-Text.zip');
  const list = execFileSync('unzip', ['-l', await dl.path()]).toString();
  expect(list).toContain('crimson-Regular.ttf');
  expect(list).toContain('crimson-Italic.ttf');
  expect(list).toContain('OFL.txt');
});

test('con una fuente instalada: SVG con texto y PDF como imagen', async ({ page }) => {
  await open(page);
  await setSrc(page, fixture('modo.txt'));
  await page.selectOption('#opt-font', 'local');
  await page.fill('#opt-local', 'DejaVu Serif');
  await page.press('#opt-local', 'Enter');
  await page.locator('#opt-local').dispatchEvent('change');
  await page.click('#btn-export');
  await expect(page.locator('#ex-localnote')).toBeVisible();
  await page.keyboard.press('Escape');
  const s = readFileSync((await exportAs(page, 'svg')).path, 'utf8');
  expect(s).toContain('<text');
  expect(s).toContain('DejaVu Serif');
  await page.keyboard.press('Escape');
  const b = readFileSync((await exportAs(page, 'pdf')).path);
  expect(b.subarray(0, 4).toString()).toBe('%PDF');
  expect(b.toString('latin1')).toContain('/Subtype /Image');
});

test('mostrar ejemplos al exportar', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  a\n    ej. uno\n  b');
  await page.click('#btn-export');
  await page.check('#fmt-pptx');
  await page.check('#ex-ex');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ex-go')]);
  const xml = execFileSync('unzip', ['-p', await dl.path(), 'ppt/slides/slide1.xml']).toString();
  expect(xml).toContain('(uno)');
});

test('el botón Exportar se ve sin desplazarse en una pantalla de portátil', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 760 });
  await open(page);
  await page.click('#btn-export');
  await page.check('#fmt-pptx');
  await expect(page.locator('#ex-go')).toBeInViewport();
});

test('detalles: fuente instalada con & no daña el PowerPoint', async ({ page }) => {
  await open(page);
  await setSrc(page, 'x\n  a\n  b');
  await page.selectOption('#opt-font', 'local');
  await page.fill('#opt-local', 'A&B Serif');
  await page.locator('#opt-local').dispatchEvent('change');
  const f = await exportAs(page, 'pptx');
  const xml = execFileSync('unzip', ['-p', f.path, 'ppt/slides/slide1.xml']).toString();
  expect(xml).toContain('typeface="AB Serif"');
  execFileSync('python3', ['-c', 'import sys,xml.dom.minidom;xml.dom.minidom.parseString(sys.stdin.buffer.read())'], { input: xml });
});

test('detalles: red muy alta se exporta a PNG con menos resolución y aviso', async ({ page }) => {
  await open(page);
  const src = 'x\n' + Array.from({ length: 450 }, (_, i) => '  rasgo ' + i).join('\n');
  await setSrc(page, src);
  await page.waitForTimeout(500);
  const b = readFileSync((await exportAs(page, 'png')).path);
  const s = pngSize(b);
  expect(s.h).toBeLessThanOrEqual(16000);
  expect(s.h).toBeGreaterThan(8000);
  await expect(page.locator('#toast')).toContainText('ppp');
});

test('Liberation Serif: en el menú, en el PPTX y descargable sin modificar', async ({ page }) => {
  await open(page);
  await expect(page.locator('#opt-font option[value="liberation"]')).toHaveText('Liberation Serif (compatible con Times New Roman)');
  await page.selectOption('#opt-font', 'liberation');
  const f = await exportAs(page, 'pptx');
  const xml = execFileSync('unzip', ['-p', f.path, 'ppt/slides/slide1.xml']).toString();
  expect(xml).toContain('typeface="Liberation Serif"');
  await page.keyboard.press('Escape');
  await page.click('#btn-export');
  await page.check('#fmt-pptx');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ex-font')]);
  expect(dl.suggestedFilename()).toBe('Liberation-Serif.zip');
  const ttf = execFileSync('unzip', ['-p', await dl.path(), 'liberation-Regular.ttf']);
  expect(ttf.equals(readFileSync('vendor/fonts/liberation-Regular.ttf'))).toBe(true);
  expect(execFileSync('unzip', ['-p', await dl.path(), 'LEEME-README.txt']).toString()).toContain('sin modificar');
});
