import { readFileSync } from 'node:fs';
import path from 'node:path';
export const URL_APP = 'file://' + path.resolve('dist/index.html');
export const fixture = (f) => readFileSync(path.resolve('fixtures', f), 'utf8');
export async function open(page) {
  const bad = [];
  page.on('request', r => { const u = r.url(); if (!/^(file|data|blob):/.test(u)) bad.push(u); });
  await page.goto(URL_APP);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  return bad;
}
export async function setSrc(page, text) {
  await page.fill('#src', text);
  await page.waitForTimeout(350);
}
