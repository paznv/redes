import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FONTS } from '../src/fonts.js';
import { STR, QUIROZ_REF } from '../src/i18n.js';

const keys = (o) => Object.keys(o).sort();
test('español e inglés tienen las mismas claves y ninguna vacía', () => {
  assert.deepEqual(keys(STR.es), keys(STR.en));
  for (const l of ['es', 'en']) for (const [k, v] of Object.entries(STR[l])) {
    assert.ok(Array.isArray(v) ? v.length : String(v).trim(), `${l}.${k} vacío`);
  }
});

const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
test('referencia de Quiroz (2016) exacta', () => {
  assert.ok(plain(QUIROZ_REF).startsWith('Quiroz, B. (2016). Convenciones de notación sistémica. Onomázein, 33, 412–426. https://doi.org/10.7764/onomazein.33.24'));
});

test('Acerca de: autora, Claude, referencia, aclaración sobre los ejemplos y fuentes', () => {
  const a = plain(STR.es.aboutBody);
  assert.ok(a.includes('Paz Navia Vidal'));
  assert.ok(a.includes('desarrollada con asistencia de Claude (Anthropic)'));
  assert.ok(a.includes('Los ejemplos junto a los rasgos no forman parte de las convenciones de Quiroz (2016), pero son una práctica habitual en las redes sistémicas publicadas.'));
  assert.ok(a.includes('GPL-3.0') && a.includes('CC BY 4.0') && a.includes('SIL Open Font License'));
  assert.ok(a.includes('Instancias'));
  for (const f of FONTS) assert.ok(a.includes(f.label), f.label);
  for (const f of ['Source Serif', 'Gentium', 'Source Sans']) assert.ok(!a.includes(f), f);
});

test('Guía: sintaxis explicada, sin anuncios de próximas versiones', () => {
  const g = plain(STR.es.guideBody);
  assert.ok(g.includes('condición de entrada compuesta') && g.includes('sistema recursivo'));
  for (const s of ['↘', 'ej.', '^T', 'MAYÚSCULAS']) assert.ok(g.includes(s), s);
});

test('Guía y tarjeta: sistema recursivo sin nombre con []', () => {
  for (const L of ['es', 'en']) {
    const g = plain(STR[L].guideBody);
    assert.ok(g.includes(L === 'es' ? '[] (recursivo)' : '[] (recursive)'), L);
    assert.ok(STR[L].how.some(([a]) => a.startsWith('[] (')), L);
  }
});

test('avisos de recursividad mal ubicada, en ambos idiomas', () => {
  for (const L of ['es', 'en']) {
    assert.ok(STR[L].warn_recursiveLeaf, L);
    assert.ok(STR[L].warn_recursiveMany, L);
  }
});

test('Guía: recursividad escrita en el rasgo', () => {
  assert.ok(plain(STR.es.guideBody).includes('señalizar (recursivo)'));
  assert.ok(plain(STR.en.guideBody).includes('signal (recursive)'));
});

test('avisos de la condición de entrada compuesta, en ambos idiomas', () => {
  for (const L of ['es', 'en']) for (const k of ['compoundMissing', 'compoundRepeated', 'compoundMixed', 'compoundOne', 'compoundEmpty', 'compoundParen']) assert.ok(STR[L]['warn_' + k], L + ' ' + k);
  assert.match(STR.es.warn_compoundMissing, /\{name\}/);
  assert.ok(!/encuentro/.test(STR.es.warn_compoundMissing), 'impersonal');
});

test('Guía y tarjeta: condición de entrada compuesta', () => {
  const es = plain(STR.es.guideBody), en = plain(STR.en.guideBody);
  assert.ok(es.includes('(3ra y singular)') && es.includes('(3ra o singular)') && es.includes('condición de entrada compuesta'));
  assert.ok(es.includes('poder > alto'));
  assert.ok(es.includes('(3ra o (1ra y plural))') && en.includes('(3rd or (1st and plural))'), 'grupo entre paréntesis');
  assert.ok(!/compleja/.test(es));
  assert.ok(!/próxima versión/.test(es) && !/future version/.test(en));
  assert.ok(en.includes('(3rd and singular)') && en.includes('(3rd or singular)'));
  assert.ok(STR.es.how.some(([a]) => a === '(a y b)') && STR.en.how.some(([a]) => a === '(a and b)'));
});

test('aviso de opciones del mismo sistema unidas por «y», en ambos idiomas', () => {
  for (const L of ['es', 'en']) assert.match(STR[L].warn_compoundSameSystem, /\{name\}.*\{name2\}/);
  assert.ok(!/encuentro|no puedo/.test(STR.es.warn_compoundSameSystem), 'impersonal');
});
