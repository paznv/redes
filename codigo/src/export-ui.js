// Ventana Exportar (spec §7).
import { openDialog, t, getState, currentDrawing, loadFonts, isLocal, localName, familyOf, measureFor, download, slug, toast } from './app.js';
import { exportPNG, exportSVG, exportPDF, exportPPTX, fontZip } from './export.js';
import { drawingToSVG } from './svg.js';
import { fontById } from './fonts.js';
import { pngDpi } from './limits.js';

const FORMATS = ['png', 'svg', 'pdf', 'pptx'];

export function openExport() {
  const st = getState();
  const local = isLocal(st.red.font);
  openDialog((b, foot) => {
    const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); Object.assign(e, attrs); if (text != null) e.textContent = text; return e; };
    b.appendChild(el('h2', {}, t('exTitle')));
    b.appendChild(el('p', { className: 'exsub' }, st.name || ''));
    const list = el('div', { className: 'exlist' });
    FORMATS.forEach((f, i) => {
      const lab = el('label', { className: 'exopt' });
      const r = el('input', { type: 'radio', name: 'fmt', id: 'fmt-' + f, value: f, checked: i === 0 });
      const txt = el('span');
      txt.append(el('b', {}, t('ex_' + f)), el('small', {}, t('ex_' + f + '_d')));
      lab.append(r, txt);
      list.appendChild(lab);
    });
    b.appendChild(list);
    const opts = el('div', { className: 'card exchecks' });
    const chk = (id, key, val) => { const l = el('label'); const c = el('input', { type: 'checkbox', id, checked: val }); l.append(c, el('span', {}, t(key))); opts.appendChild(l); };
    chk('ex-real', 'exReal', st.red.realizations);
    chk('ex-ex', 'exEx', st.red.examples);
    chk('ex-transp', 'exTransp', false);
    b.appendChild(opts);
    const fontBox = el('div', { className: 'exfont', hidden: true });
    const fb = el('button', { id: 'ex-font', type: 'button' }, t('exFontBtn') + ' (' + (local ? localName(st.red.font) : fontById(st.red.font).label) + ')');
    fontBox.append(el('p', {}, t('exFontHint')), fb);
    if (local) fb.disabled = true;
    b.appendChild(fontBox);
    if (local) b.appendChild(el('p', { id: 'ex-localnote', className: 'note' }, t('exLocalNote')));
    b.appendChild(el('p', { className: 'note' }, t('exFontsIncluded')));
    const goBtn = el('button', { id: 'ex-go', className: 'pri', type: 'button' }, t('exGo'));
    foot.appendChild(goBtn);
    const sync = () => { fontBox.hidden = b.querySelector('input[name=fmt]:checked').value !== 'pptx'; };
    list.addEventListener('change', sync);
    sync();
    fb.onclick = async () => { const f = fontById(st.red.font); download(await fontZip(f.id), f.label.replace(/\s+/g, '-') + '.zip'); };
    goBtn.onclick = async () => {
      const fmt = b.querySelector('input[name=fmt]:checked').value;
      const over = { realizations: document.querySelector('#ex-real').checked, examples: b.querySelector('#ex-ex').checked };
      const transparent = b.querySelector('#ex-transp').checked;
      goBtn.disabled = true;
      try { await doExport(fmt, over, transparent); }
      catch (e) { console.error(e); toast(t('exFail')); }
      finally { goBtn.disabled = false; }
    };
  });
}

async function doExport(fmt, over, transparent) {
  const st = getState();
  const d = currentDrawing(over);
  const local = isLocal(st.red.font);
  const fonts = local ? null : loadFonts(st.red.font);
  const family = familyOf(st.red.font);
  const name = slug(st.name);
  if (fmt === 'png') {
    const svg = drawingToSVG(d, { fonts, family, transparent });
    const dpi = pngDpi(d.width, d.height);
    download(await exportPNG(svg, d.width, d.height, { dpi, transparent }), name + '.png');
    if (dpi < 300) toast(t('exBigPng').replace('{dpi}', dpi));
  } else if (fmt === 'svg') {
    download(new Blob([exportSVG(d, { fonts, family, transparent })], { type: 'image/svg+xml' }), name + '.svg');
  } else if (fmt === 'pdf') {
    download(await exportPDF(d, { fonts, family, transparent }), name + '.pdf');
  } else {
    download(await exportPPTX(d, { family, fonts, measure: measureFor(st.red.font) }), name + '.pptx');
  }
}
