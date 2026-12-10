// Exporta la red de ejemplo en los cuatro formatos (verificación visual).
import { chromium } from 'playwright';
import { readFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
const out = process.argv[2] || '.';
const src = process.argv[3] ? readFileSync(process.argv[3], 'utf8') : null;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const p = await (await b.newContext({ acceptDownloads: true })).newPage();
await p.goto('file://' + path.resolve('dist/index.html'));
if (src) { await p.fill('#src', src); await p.waitForTimeout(300); }
for (const f of ['png', 'svg', 'pdf', 'pptx']) {
  await p.click('#btn-export'); await p.check('#fmt-' + f);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#ex-go')]);
  copyFileSync(await dl.path(), `${out}/muestra.${f}`);
  await p.keyboard.press('Escape');
}
await b.close();
