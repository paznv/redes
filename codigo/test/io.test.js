import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toFile, fromFile, DEFAULT_RED } from '../src/io.js';
import { fixture, fixtureJSON } from './helpers.js';

test('ida y vuelta conserva nombre, texto y presentación', () => {
  const s = { name: 'Modo', src: fixture('modo.txt') + '\n    ej. algo', red: { ...DEFAULT_RED, font: 'inter', size: 14, examples: true } };
  const r = fromFile(JSON.parse(JSON.stringify(toFile(s))));
  assert.equal(r.name, 'Modo');
  assert.equal(r.src, s.src);
  assert.deepEqual(r.red, s.red);
});

test('formato de esquema de Instancias con valores por defecto', () => {
  const o = toFile({ name: 'Modo en español', src: 'x\n  a', red: DEFAULT_RED });
  assert.equal(o.instancias, 'esquema');
  assert.equal(o.v, 1);
  assert.equal(typeof o.src, 'string');
  assert.equal(o.code, 'red');
  assert.equal(o.color, '#4aa3a0');
  assert.equal(o.ref, '');
});

test('conserva code, color, ref y lv de un esquema de Instancias', () => {
  const j = fixtureJSON('compromiso.json');
  const r = fromFile(j);
  const o = toFile(r);
  assert.equal(o.code, j.code);
  assert.equal(o.color, j.color);
  assert.equal(o.ref, j.ref);
  assert.deepEqual(r.red, DEFAULT_RED);
});

test('presentación incompleta o dañada usa valores por defecto', () => {
  const r = fromFile({ instancias: 'esquema', v: 1, name: 'x', src: 'x', red: { size: 'grande', font: 'comic' } });
  assert.deepEqual(r.red, DEFAULT_RED);
  assert.equal(fromFile({ instancias: 'esquema', v: 1, name: 'x', src: 'x', red: { size: 40 } }).red.size, 18);
});

test('rechaza archivos que no son esquemas', () => {
  for (const bad of [{}, null, 3, { instancias: 'proyecto', src: 'x', name: 'x' }, { instancias: 'esquema', src: 3, name: 'x' }, { instancias: 'esquema', src: 'x' }])
    assert.throws(() => fromFile(bad), /invalid/);
});

test('DEFAULT_RED', () => {
  assert.deepEqual(DEFAULT_RED, { font: 'crimson', size: 12, spacing: 5, realizations: true, examples: false });
});

test('una red guardada con una fuente retirada vuelve a la fuente por defecto', () => {
  for (const font of ['gentium', 'sourcesans', 'sourceserif']) {
    const r = fromFile({ instancias: 'esquema', v: 1, name: 'x', src: 'x', red: { font } });
    assert.equal(r.red.font, 'crimson');
  }
});
