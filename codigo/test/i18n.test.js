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

const plain = (h) => h.replace(/<[^>]+>/g, '');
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

test('Guía: versión 2 anunciada y sintaxis explicada', () => {
  const g = plain(STR.es.guideBody);
  assert.ok(g.includes('condición de entrada compuesta') && g.includes('sistema recursivo') && g.includes('próxima versión'));
  for (const s of ['↘', 'ej.', '^T', 'MAYÚSCULAS']) assert.ok(g.includes(s), s);
});

test('Guía y tarjeta: sistema recursivo sin nombre con []', () => {
  for (const L of ['es', 'en']) {
    const g = plain(STR[L].guideBody);
    assert.ok(g.includes(L === 'es' ? '[] (recursivo)' : '[] (recursive)'), L);
    assert.ok(STR[L].how.some(([a]) => a.startsWith('[] (')), L);
  }
});
