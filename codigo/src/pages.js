// Guía y Acerca de (spec §7). Contenido estático escrito en i18n.js.
import { openDialog, t } from './app.js';
const page = (k) => openDialog((b) => { b.innerHTML = t(k); });
export const openGuide = () => page('guideBody');
export const openAbout = () => openDialog((b) => { b.innerHTML = t('aboutBody'); libsSection(b); });

// Componentes de terceros con sus licencias completas (avisos exigidos por MIT y otras).
function libsSection(b) {
  const libs = (typeof window !== 'undefined' && window.__LIBS) || [];
  const box = document.createElement('section'); box.id = 'libs';
  const h = document.createElement('h3'); h.textContent = t('libsTitle');
  const p = document.createElement('p'); p.textContent = t('libsIntro') + ' ' + libs.map(l => `${l.name} ${l.version} (${l.license})`).join(', ') + '.';
  const d = document.createElement('details'); const s = document.createElement('summary'); s.textContent = t('libsShow');
  const pre = document.createElement('pre'); pre.textContent = libs.map(l => `== ${l.name} ${l.version}\n\n${l.text}`).join('\n\n');
  d.append(s, pre); box.append(h, p, d); b.appendChild(box);
}
