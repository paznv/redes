// Interfaz de la app (spec §7).
import { parseNetwork } from './parse.js';
import { layoutNetwork } from './layout.js';
import { drawingToSVG } from './svg.js';
import { FONTS, FALLBACK, fontById, fontLabel, parseFont, makeMeasure, missingChars } from './fonts.js';
import { toFile, fromFile, cleanRed, DEFAULT_RED } from './io.js';
import { STR, QUIROZ_REF, INSTANCIAS_URL } from './i18n.js';
import { openExport } from './export-ui.js';
import { openGuide, openAbout } from './pages.js';

const $ = (s) => document.querySelector(s);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
let saveWarned = false;

export const EXAMPLE = { name: 'Ejemplo: MODO en español (Quiroz, 2017)', src: 'cláusula\n  MODO\n    mayor\n      ↘ +P: finito\n      indicativo\n        ↘ +P: abierto\n        informativo\n          declarativo\n          exclamativo\n        interrogativo\n          polar\n          elemental\n      imperativo\n        ↘ +P: restringido\n    menor' };

let state = { name: '', src: '', code: 'red', color: '#4aa3a0', ref: '', lv: null, red: { ...DEFAULT_RED } };
let lang = LS.get('redes.lang') === 'en' ? 'en' : 'es';
let zoom = 1;
const ZOOMS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2];
export const t = (k) => (STR[lang][k] ?? STR.es[k] ?? k);
export const getLang = () => lang;

// ---------- fuentes ----------
const fontCache = {};
function b64ToBuf(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
export function loadFonts(id) {
  if (!fontCache[id]) {
    const f = fontById(id);
    fontCache[id] = { regular: parseFont(b64ToBuf(window.__FONTDATA[f.regular])), italic: parseFont(b64ToBuf(window.__FONTDATA[f.italic])) };
    if (id !== FALLBACK) fontCache[id].fallback = loadFonts(FALLBACK);
  }
  return fontCache[id];
}
export const isLocal = (font) => /^local:/.test(font);
export const localName = (font) => font.slice(6);
function canvasMeasure(family) {
  const ctx = document.createElement('canvas').getContext('2d');
  return (text, role, size) => { ctx.font = `${role === 'example' ? 'italic ' : ''}${size}px "${family}"`; return ctx.measureText(String(text)).width; };
}
export function familyOf(font) { return isLocal(font) ? localName(font) : fontById(font).family; }
export function measureFor(font) { return isLocal(font) ? canvasMeasure(localName(font)) : makeMeasure(loadFonts(font)); }

// ---------- dibujo ----------
export function currentDrawing(over = {}) {
  const red = { ...state.red, ...over };
  const { root } = parseNetwork(state.src, { name: state.name });
  return layoutNetwork(root, { measure: measureFor(red.font), size: red.size, spacing: red.spacing, realizations: red.realizations, examples: red.examples });
}
export const getState = () => state;

function render() {
  try { draw(); }
  catch (e) {
    console.error(e);
    const li = document.createElement('li'); li.textContent = t('drawFail'); $('#warnings').appendChild(li);
  }
}

// ¿Hay alguna realización escrita en la red (también bajo una condición compuesta)?
function hasReal(f) {
  const sys = (s) => s.features.some(hasReal) || (s.systems || []).some(sys);
  return f.realizations.length > 0 || f.systems.some(sys) || (f.compounds || []).some(c => c.systems.some(sys));
}

function draw() {
  const { root, errors } = parseNetwork(state.src, { name: state.name });
  const cv = $('#canvas');
  const w = $('#warnings');
  w.innerHTML = '';
  errors.filter(e => e.code !== 'empty').forEach(e => { const li = document.createElement('li'); li.textContent = `${t('line')} ${e.line}: ${t('warn_' + e.code).replaceAll('{name2}', e.name2 || '').replaceAll('{name}', e.name || '')}`; w.appendChild(li); });
  if (!state.red.realizations && hasReal(root)) { const li = document.createElement('li'); li.textContent = t('realHidden'); w.appendChild(li); }
  if (!root.name && !root.systems.length) { cv.innerHTML = `<div class="empty"></div>`; cv.firstChild.textContent = t('empty'); return; }
  const d = currentDrawing();
  if (!isLocal(state.red.font)) {
    const miss = missingChars(d.texts.map(x => x.text).join(' '), loadFonts(state.red.font));
    if (miss.length) { const li = document.createElement('li'); li.textContent = t('warnGlyph') + ' ' + miss.join(' '); w.appendChild(li); }
  }
  cv.innerHTML = drawingToSVG(d, { family: familyOf(state.red.font), transparent: true });
  const svg = cv.querySelector('svg');
  const k = zoom * 96 / 72;
  svg.setAttribute('width', (d.width * k).toFixed(1));
  svg.setAttribute('height', (d.height * k).toFixed(1));
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', state.name || root.name);
}

let saveTimer = 0, drawTimer = 0;
function changed(redraw = true) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (LS.set('redes.actual', JSON.stringify(toFile(state)))) saveWarned = false;
    else if (!saveWarned) { saveWarned = true; toast(t('autosaveFail')); }
  }, 250);
  if (redraw) { clearTimeout(drawTimer); drawTimer = setTimeout(render, 150); }
}

// ---------- avisos ----------
let toastTimer = 0;
export function toast(msg, action) {
  const el = $('#toast');
  el.textContent = msg;
  if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { el.hidden = true; action.fn(); }; el.appendChild(b); }
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, action ? 8000 : 3500);
}

// ---------- archivos ----------
export function slug(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'red'; }
export function download(blob, name) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}
function load(s) { state = { ...state, ...s, red: { ...s.red } }; syncControls(); changed(true); render(); }

// ---------- controles ----------
function syncControls() {
  $('#name').value = state.name;
  $('#src').value = state.src;
  const r = state.red;
  $('#opt-font').value = isLocal(r.font) ? 'local' : r.font;
  $('#opt-local').hidden = !isLocal(r.font);
  $('#opt-local').value = isLocal(r.font) ? localName(r.font) : '';
  $('#opt-size').value = String(r.size);
  $('#opt-spacing').value = String(r.spacing);
  $('#opt-real').checked = r.realizations;
  $('#opt-ex').checked = r.examples;
  $('#zoom-val').textContent = Math.round(zoom * 100) + ' %';
}

function applyI18n() {
  document.documentElement.lang = lang;
  document.title = t('appName') + ': ' + t('appSub');
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-ph]').forEach(el => { el.placeholder = t(el.dataset.ph); });
  document.querySelectorAll('[data-title]').forEach(el => { el.title = t(el.dataset.title); });
  const how = $('#how'); how.innerHTML = '';
  t('how').forEach(([a, b]) => { const r = document.createElement('div'); r.className = 'row'; const c = document.createElement('code'); c.textContent = a; const s = document.createElement('span'); s.textContent = b; r.append(c, s); how.appendChild(r); });
  $('#ref-quiroz').innerHTML = QUIROZ_REF;
  $('#link-inst').href = INSTANCIAS_URL;
  const fo = $('#opt-font'); const cur = fo.value; fo.innerHTML = '';
  FONTS.forEach(f => fo.add(new Option(fontLabel(f, lang), f.id)));
  fo.add(new Option(t('localFont'), 'local'));
  fo.value = cur || 'crimson';
  $('#lang-es').setAttribute('aria-pressed', String(lang === 'es'));
  $('#lang-en').setAttribute('aria-pressed', String(lang === 'en'));
  render();
}

function setLang(l) { lang = l; LS.set('redes.lang', l); applyI18n(); }

function onSrcInput(e) {
  const ta = e.target;
  const pos = ta.selectionStart;
  const ls = ta.value.lastIndexOf('\n', pos - 1) + 1;
  const line = ta.value.slice(ls, pos);
  const m = line.match(/^([ \t ]*)>/);
  // «>» también después del rasgo («fem >»), salvo en una condición compuesta o un encabezado entre
  // corchetes, donde «poder > alto» es un camino, o si la línea ya tiene su ↘.
  const before = line.slice(0, -1);
  const inline = !m && line.endsWith('>') && /\S\s$/.test(before) && !/^\s*[([]/.test(before) && !before.includes('↘');
  if (m || inline) {
    // execCommand conserva el historial de deshacer (Ctrl+Z) del editor.
    const i = m ? ls + m[1].length : pos - 1;
    ta.setSelectionRange(i, i + 1);
    if (!document.execCommand('insertText', false, '↘')) ta.setRangeText('↘', i, i + 1, 'end');
    ta.setSelectionRange(pos, pos);
  }
  state.src = ta.value;
  changed();
}

function initResizer() {
  const side = LS.get('redes.side');
  if (side) document.documentElement.style.setProperty('--side', side);
  const rz = $('#resizer');
  rz.addEventListener('pointerdown', (e) => {
    rz.setPointerCapture(e.pointerId);
    const move = (ev) => { const w = Math.max(280, Math.min(window.innerWidth * 0.7, ev.clientX)); document.documentElement.style.setProperty('--side', w + 'px'); };
    const up = () => { rz.removeEventListener('pointermove', move); rz.removeEventListener('pointerup', up); LS.set('redes.side', getComputedStyle(document.documentElement).getPropertyValue('--side').trim()); };
    rz.addEventListener('pointermove', move); rz.addEventListener('pointerup', up);
  });
  rz.addEventListener('dblclick', () => { document.documentElement.style.setProperty('--side', '420px'); LS.set('redes.side', '420px'); });
}

function init() {
  const sz = $('#opt-size');
  for (let i = 9; i <= 18; i++) sz.add(new Option(i + ' pt', String(i)));
  const saved = LS.get('redes.actual');
  try {
    const o = saved ? JSON.parse(saved) : null;
    state = o && typeof o.src === 'string'
      ? { ...state, name: String(o.name || ''), src: o.src, code: o.code || 'red', color: o.color || '#4aa3a0', ref: String(o.ref || ''), lv: o.lv ?? null, red: cleanRed(o.red) }
      : { ...state, ...EXAMPLE, red: { ...DEFAULT_RED } };
  } catch { state = { ...state, ...EXAMPLE, red: { ...DEFAULT_RED } }; }
  applyI18n();
  syncControls();
  render();

  $('#name').addEventListener('input', (e) => { state.name = e.target.value; changed(); });
  $('#src').addEventListener('input', onSrcInput);
  // Esc y luego Tab sale del editor (accesibilidad con teclado); si no, Tab inserta dos espacios.
  let escaped = false;
  $('#src').addEventListener('blur', () => { escaped = false; });
  $('#src').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { escaped = true; return; }
    if (e.key === 'Tab' && escaped) { escaped = false; return; }
    escaped = false;
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const ta = e.target;
      if (!document.execCommand('insertText', false, '  ')) { ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); state.src = ta.value; changed(); }
    }
  });
  $('#opt-font').addEventListener('change', (e) => {
    if (e.target.value === 'local') { $('#opt-local').hidden = false; $('#opt-local').focus(); const v = $('#opt-local').value.trim(); if (v) { state.red.font = 'local:' + v; changed(); } return; }
    $('#opt-local').hidden = true; state.red.font = e.target.value; changed();
  });
  $('#opt-local').addEventListener('change', (e) => { const v = e.target.value.trim(); if (v) { state.red.font = 'local:' + v; changed(); } });
  $('#opt-size').addEventListener('change', (e) => { state.red.size = Number(e.target.value); changed(); });
  $('#opt-spacing').addEventListener('input', (e) => { state.red.spacing = Number(e.target.value); changed(); });
  $('#opt-real').addEventListener('change', (e) => { state.red.realizations = e.target.checked; changed(); });
  $('#opt-ex').addEventListener('change', (e) => { state.red.examples = e.target.checked; changed(); });
  const setZoom = (dir) => { const i = ZOOMS.findIndex(z => Math.abs(z - zoom) < 0.001); zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + dir))]; $('#zoom-val').textContent = Math.round(zoom * 100) + ' %'; render(); };
  $('#zoom-in').onclick = () => setZoom(1);
  $('#zoom-out').onclick = () => setZoom(-1);

  $('#btn-new').onclick = () => {
    const prev = { ...state, red: { ...state.red } };
    load({ name: '', src: '', code: 'red', color: '#4aa3a0', ref: '', lv: null, red: { ...state.red } });
    toast(t('newDone'), { label: t('undo'), fn: () => load(prev) });
  };
  $('#btn-open').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file-open').click(); } });
  $('#file-open').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const next = fromFile(JSON.parse(await f.text()));
      const prev = { ...state, red: { ...state.red } };
      load(next);
      toast(t('opened'), { label: t('undo'), fn: () => load(prev) });
    }
    catch { toast(t('invalid')); }
  });
  $('#btn-save').onclick = () => {
    const blob = new Blob([JSON.stringify(toFile({ ...state, name: state.name || 'red' }), null, 2)], { type: 'application/json' });
    download(blob, slug(state.name) + '.json');
    toast(t('saved'));
  };
  $('#btn-export').onclick = () => openExport();
  $('#btn-guide').onclick = () => openGuide();
  $('#btn-about').onclick = () => openAbout();
  $('#lang-es').onclick = () => setLang('es');
  $('#lang-en').onclick = () => setLang('en');
  $('#dlg-close').onclick = () => $('#dlg').close();
  initResizer();
  window.addEventListener('storage', (e) => { if (e.key === 'redes.actual') toast(t('otherTab')); });
  window.__redes = { drawing: (o) => currentDrawing(o), getState: () => state, setSrc: (s) => { state.src = s; syncControls(); render(); } };
}

export function openDialog(build) {
  const body = $('#dlg-body');
  body.innerHTML = '';
  $('#dlg-extra').innerHTML = '';
  build(body, $('#dlg-extra'));
  $('#dlg').showModal();
}

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);
