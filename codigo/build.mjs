// Arma dist/index.html: un solo archivo, sin conexiones externas.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { FONTS } from './src/fonts.js';
import { packagesIn, collectLicenses, licensesText } from './scripts/licenses.mjs';

const CSP = `<script>(function(){try{var h=location.hostname;if(/(^|\\.)(claude\\.ai|claudeusercontent\\.com|claude\\.site|anthropic\\.com)$/.test(h))return;var m=document.createElement('meta');m.httpEquiv='Content-Security-Policy';m.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'";document.head.appendChild(m)}catch(e){}})()</script>`;

const r = await build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', write: false, minify: true, metafile: true, legalComments: 'none', target: 'es2020', platform: 'browser', logLevel: 'warning', external: ['canvg', 'html2canvas', 'dompurify'] });
const js = r.outputFiles[0].text;
// Las librerías se comprimen sin sus comentarios: sus avisos de licencia van completos en «Acerca de».
const libs = collectLicenses(packagesIn(r.metafile.inputs));

const data = {};
let faces = '';
for (const f of FONTS) {
  for (const [file, style] of [[f.regular, 'normal'], [f.italic, 'italic']]) {
    const b64 = readFileSync('vendor/fonts/' + file).toString('base64');
    data[file] = b64;
    faces += `@font-face{font-family:"${f.family}";font-style:${style};font-weight:400;src:url(data:font/ttf;base64,${b64}) format("truetype")}`;
  }
}
const ofl = Object.fromEntries(FONTS.map(f => [f.id, readFileSync('vendor/fonts/OFL-' + f.id + '.txt', 'utf8')]));
const script = `window.__FONTDATA=${JSON.stringify(data)};window.__OFL=${JSON.stringify(ofl)};window.__LIBS=${JSON.stringify(libs)};\n${js}`.replace(/<\/script/gi, '<\\/script');
let html = readFileSync('src/ui.html', 'utf8');
html = html.replace('<!--CSP-->', () => CSP)
  .replace('<!--FONTFACES-->', () => faces)
  .replace('<!--STYLE-->', () => readFileSync('src/style.css', 'utf8'))
  .replace('<!--SCRIPT-->', () => script);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
writeFileSync('dist/licencias-terceros.txt', licensesText(libs));
// Archivos que se publican junto a la app (robots.txt, sitemap.xml).
for (const f of readdirSync('public')) copyFileSync(path.join('public', f), path.join('dist', f));
console.log('dist/index.html', (html.length / 1048576).toFixed(2), 'MB');
