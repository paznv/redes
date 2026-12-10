import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNetwork, isSystemName } from '../src/parse.js';
import { fixture, fixtureJSON, findFeature, allSystems } from './helpers.js';

test('modo: entrada, sistema, realizaciones y delicadeza', () => {
  const { root, errors } = parseNetwork(fixture('modo.txt'));
  assert.equal(root.name, 'cláusula');
  assert.equal(root.smallcaps, false);
  assert.equal(root.systems[0].name, 'MODO');
  assert.deepEqual(findFeature(root, 'mayor').realizations, ['+P: finito']);
  const imp = findFeature(root, 'imperativo');
  assert.equal(imp.systems.length, 1);
  assert.equal(imp.systems[0].name, null);
  assert.deepEqual(imp.systems[0].features.map(f => f.name), ['yusivo', 'hortativo', 'optativo']);
  assert.equal(errors.length, 0);
});

test('simultaneidad: dos sistemas bajo un rasgo', () => {
  const { root } = parseNetwork('x\n  AA\n    a\n    b\n  BB\n    c\n    d');
  assert.deepEqual(root.systems.map(s => s.name), ['AA', 'BB']);
});

test('mayúscula bajo mayúscula: raíz en versalitas con sistemas simultáneos', () => {
  const { root } = parseNetwork('GRADACIÓN\n  FUERZA\n    a\n  FOCO\n    b', { name: 'Gradación' });
  assert.equal(root.smallcaps, true);
  assert.equal(root.name, 'GRADACIÓN');
  assert.deepEqual(root.systems.map(s => s.name), ['FUERZA', 'FOCO']);
});

test('mayúscula bajo mayúscula dentro de la red: sistema con subsistemas', () => {
  const { root } = parseNetwork('x\n  ACTITUD\n    AFECTO\n      a\n    JUICIO\n      b');
  const s = root.systems[0];
  assert.equal(s.name, 'ACTITUD');
  assert.equal(s.features.length, 0);
  assert.deepEqual(s.systems.map(t => t.name), ['AFECTO', 'JUICIO']);
});

test('glosas con | y con dos puntos', () => {
  const { root } = parseNetwork('x\n  a | uno\n  b: dos');
  assert.equal(findFeature(root, 'a').gloss, 'uno');
  assert.equal(findFeature(root, 'b').gloss, 'dos');
});

test('realización con > no es glosa', () => {
  const { root } = parseNetwork('x\n  a\n    > +P: finito');
  const a = findFeature(root, 'a');
  assert.deepEqual(a.realizations, ['+P: finito']);
  assert.equal(a.gloss, '');
  assert.equal(a.systems.length, 0);
});

test('ejemplos y marcado condicional', () => {
  const { root } = parseNetwork('x\n  a ^T\n    ej. más orientada');
  const a = findFeature(root, 'a');
  assert.equal(a.mark, 'T');
  assert.deepEqual(a.examples, ['más orientada']);
});

test('[grupo] de Instancias es un sistema', () => {
  const o = fixtureJSON('actitud.json');
  const { root } = parseNetwork(o.src, { name: o.name });
  assert.ok(allSystems(root).some(s => s.name === 'carga'));
});

test('esquema sin condición de entrada: la entrada es el nombre', () => {
  const o = fixtureJSON('compromiso.json');
  const { root } = parseNetwork(o.src, { name: o.name });
  assert.equal(root.name, 'COMPROMISO');
  assert.equal(root.smallcaps, true);
  assert.equal(root.systems.length, 4);
});

test('sangría con tabulaciones y espacios no separables', () => {
  const ref = JSON.stringify(parseNetwork('x\n  a\n    b').root);
  assert.equal(JSON.stringify(parseNetwork('x\n\ta\n\t\tb').root), ref);
  assert.equal(JSON.stringify(parseNetwork('x\n  a\n    b').root), ref);
});

test('sangría impar: árbol correcto y aviso', () => {
  const { root, errors } = parseNetwork('x\n   a');
  assert.equal(root.systems[0].features[0].name, 'a');
  assert.equal(errors[0].code, 'indent');
  assert.equal(errors[0].line, 2);
});

test('texto vacío y realización huérfana', () => {
  assert.equal(parseNetwork('').errors[0].code, 'empty');
  assert.equal(parseNetwork('   \n').errors[0].code, 'empty');
  assert.equal(parseNetwork('↘ +P').errors[0].code, 'orphan');
});

test('isSystemName', () => {
  assert.ok(isSystemName('MODO'));
  assert.ok(isSystemName('TIPO DE VOZ'));
  assert.ok(isSystemName('[carga]'));
  assert.ok(!isSystemName('mayor'));
  assert.ok(!isSystemName('uno +'));
  assert.ok(!isSystemName('+'));
});

test('sistema recursivo: (recursivo) o (recursive) tras el nombre', () => {
  const { root, errors } = parseNetwork('complejo\n  TAXIS (recursivo)\n    parataxis\n    hipotaxis');
  const s = root.systems[0];
  assert.equal(s.name, 'TAXIS');
  assert.equal(s.recursive, 'es');
  assert.deepEqual(s.features.map(f => f.name), ['parataxis', 'hipotaxis']);
  assert.equal(errors.length, 0);
  assert.equal(parseNetwork('x\n  TAXIS (recursive)\n    a\n    b').root.systems[0].recursive, 'en');
  assert.equal(parseNetwork('x\n  MODO\n    a').root.systems[0].recursive, null);
});

test('detalles: cualquier espacio Unicode cuenta como sangría', () => {
  const ref = JSON.stringify(parseNetwork('x\n  a\n    b').root);
  assert.equal(JSON.stringify(parseNetwork('x\n  a\n　　　　b').root), ref);
  assert.equal(JSON.stringify(parseNetwork('x\n  a\n    b').root), ref);
});

test('detalles: ^T en una línea de sistema da un aviso; ^t en minúscula funciona', () => {
  const { root, errors } = parseNetwork('x\n  MODO ^T\n    a');
  assert.equal(root.systems[0].name, 'MODO');
  assert.deepEqual(errors.map(e => [e.code, e.line]), [['markOnSystem', 2]]);
  const a = findFeature(parseNetwork('x\n  a ^t').root, 'a');
  assert.equal(a.mark, 'T');
});
