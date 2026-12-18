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

test('(recursivo) en un rasgo: el sistema que sale de ese rasgo es recursivo', () => {
  const { root, errors } = parseNetwork('invitar\n  señalizar (recursivo)\n    actitud anidada\n    por compromiso\n  posibilitar');
  assert.deepEqual(errors, []);
  const senal = root.systems[0].features[0];
  assert.equal(senal.name, 'señalizar');
  assert.equal(senal.systems.length, 1);
  assert.equal(senal.systems[0].recursive, 'es');
  assert.equal(parseNetwork('x\n  a (recursive)\n    b\n    c').root.systems[0].features[0].systems[0].recursive, 'en');
});

test('(recursivo) en un rasgo sin opciones debajo, o con varios sistemas, avisa', () => {
  assert.deepEqual(parseNetwork('x\n  a (recursivo)\n  b').errors, [{ line: 2, code: 'recursiveLeaf' }]);
  const many = parseNetwork('x\n  a (recursivo)\n    TAXIS\n      p\n      h\n    TIPO\n      e\n      f\n  b');
  assert.deepEqual(many.errors, [{ line: 2, code: 'recursiveMany' }]);
});

test('variantes del marcador: (recursiva), mayúsculas y espacios de más', () => {
  for (const m of ['(recursiva)', '(Recursivo)', '( recursivo )', '(recursivo) ']) {
    const s = parseNetwork('x\n  TAXIS ' + m + '\n    p\n    h').root.systems[0];
    assert.equal(s.name, 'TAXIS', m);
    assert.equal(s.recursive, 'es', m);
  }
});

const PRON = 'pronombre\n  PERSONA\n    1ra\n    2da\n    3ra\n  NÚMERO\n    singular\n    plural\n';
const allFeatures = (f, out = []) => { out.push(f); for (const s of f.systems) walkS(s, out); return out; };
const walkS = (s, out) => { s.features.forEach(f => allFeatures(f, out)); (s.systems || []).forEach(x => walkS(x, out)); };
const feat = (root, name) => allFeatures(root).find(f => f.name === name);

test('condición de entrada compuesta conjuntiva: (3ra y singular)', () => {
  const { root, errors } = parseNetwork(PRON + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  assert.deepEqual(errors, []);
  assert.equal(root.compounds.length, 1);
  const c = root.compounds[0];
  assert.equal(c.kind, 'and');
  assert.equal(c.refs[0], feat(root, '3ra'));
  assert.equal(c.refs[1], feat(root, 'singular'));
  assert.equal(c.systems[0].name, 'GÉNERO');
  assert.deepEqual(c.systems[0].features.map(f => f.name), ['fem', 'masc']);
  assert.equal(root.systems.length, 2, 'el bloque no entra en la red principal');
});

test('condición compuesta disyuntiva y con más de dos rasgos', () => {
  assert.equal(parseNetwork(PRON + '(3ra o singular)\n  fem\n  masc').root.compounds[0].kind, 'or');
  const r = parseNetwork(PRON + '(1ra y 3ra y plural)\n  x\n  y').root.compounds[0];
  assert.deepEqual(r.refs.map(f => f.name), ['1ra', '3ra', 'plural']);
});

test('condición compuesta: avisos de rasgo inexistente, repetido, mezcla y uno solo', () => {
  const miss = parseNetwork(PRON + '(3era y singular)\n  fem\n  masc');
  assert.deepEqual(miss.errors, [{ line: 9, code: 'compoundMissing', name: '3era' }]);
  assert.deepEqual(miss.root.compounds, []);
  const rep = 'A\n  poder\n    alto\n    bajo\n  impacto\n    alto\n    bajo\n';
  assert.deepEqual(parseNetwork(rep + '(alto y bajo)\n  x\n  y').errors.map(e => [e.code, e.name]), [['compoundRepeated', 'alto'], ['compoundRepeated', 'bajo']]);
  const ok = parseNetwork(rep + '(poder > alto y impacto > bajo)\n  x\n  y');
  assert.deepEqual(ok.errors, []);
  const poder = ok.root.systems[0].features[0];
  assert.equal(ok.root.compounds[0].refs[0], poder.systems[0].features[0]);
  assert.deepEqual(parseNetwork(PRON + '(1ra y 2da o 3ra)\n  x\n  y').errors.map(e => e.code), ['compoundMixed']);
});

test('condición compuesta: el bloque puede ir antes; «(nota)» sigue siendo un rasgo; solo se busca en la red principal', () => {
  const before = parseNetwork('(3ra y singular)\n  GÉNERO\n    fem\n    masc\n' + PRON);
  assert.deepEqual(before.errors, []);
  assert.equal(before.root.name, 'pronombre');
  const multi = parseNetwork('PERSONA\n  1ra\n  3ra\nNÚMERO\n  singular\n  plural\n(3ra y singular)\n  fem\n  masc', { name: 'pronombre' });
  assert.deepEqual(multi.errors, []);
  assert.equal(multi.root.systems.length, 2);
  assert.equal(multi.root.compounds.length, 1);
  assert.equal(parseNetwork('x\n  (nota)\n  b').root.systems[0].features[0].name, '(nota)');
  const inner = parseNetwork(PRON + '(3ra y singular)\n  fem\n  masc\n(fem y plural)\n  a\n  b');
  assert.deepEqual(inner.errors.map(e => [e.code, e.name]), [['compoundMissing', 'fem']]);
});

test('condición compuesta sin nada debajo: avisa', () => {
  const r = parseNetwork(PRON + '(3ra y singular)');
  assert.deepEqual(r.errors, [{ line: 9, code: 'compoundEmpty' }]);
  assert.deepEqual(r.root.compounds, []);
});

test('condición compuesta anidada: (3ra o (1ra y plural)) y en el otro orden', () => {
  const { root, errors } = parseNetwork(PRON + '(3ra o (1ra y plural))\n  GÉNERO\n    fem\n    masc');
  assert.deepEqual(errors, []);
  const c = root.compounds[0];
  assert.equal(c.kind, 'or');
  assert.equal(c.refs[0], feat(root, '3ra'));
  assert.equal(c.refs[1].group, true);
  assert.equal(c.refs[1].kind, 'and');
  assert.deepEqual(c.refs[1].refs, [feat(root, '1ra'), feat(root, 'plural')]);
  const r = parseNetwork(PRON + '((1ra y plural) o 3ra)\n  x\n  y').root.compounds[0];
  assert.equal(r.refs[0].group, true);
  assert.equal(r.refs[1].name, '3ra');
  assert.deepEqual(parseNetwork(PRON + '(3ra o(1ra y plural))\n  x\n  y').errors, [], 'sin espacio antes del paréntesis');
});

test('condición compuesta anidada: avisos de paréntesis y de rasgo inexistente dentro', () => {
  const codes = (s) => parseNetwork(PRON + s + '\n  x\n  y').errors.map(e => [e.code, e.name]);
  assert.deepEqual(codes('(3ra o (1ra y plural)'), [['compoundParen', undefined]]);
  assert.deepEqual(codes('(3ra o (1ra y (plural o singular)))'), [['compoundParen', undefined]]);
  assert.deepEqual(codes('(3ra (1ra y plural))'), [['compoundParen', undefined]]);
  assert.deepEqual(codes('(3ra o (1era y plural))'), [['compoundMissing', '1era']]);
  assert.deepEqual(codes('(3ra o (plural))'), [['compoundOne', undefined]]);
  assert.deepEqual(codes('(3ra o (1ra y plural o singular))'), [['compoundMixed', undefined]]);
});

test('realización en la misma línea del rasgo: «2da ↘tú»', () => {
  const { root, errors } = parseNetwork('pronombre\n  PERSONA\n    1era ↘yo\n    2da ↘tú ↘vos\n    3era ^I\n    4ta ↘x ^T\n  NÚMERO\n    singular\n    plural\n(2da y singular)\n  REVERENCIA\n    coloquial\n    reverencial');
  assert.deepEqual(errors, []);
  const fs = root.systems[0].features;
  assert.deepEqual(fs.map(f => [f.name, f.realizations, f.mark]), [['1era', ['yo'], null], ['2da', ['tú', 'vos'], null], ['3era', [], 'I'], ['4ta', ['x'], 'T']]);
  assert.equal(root.compounds[0].refs[0], fs[1]);
  const both = parseNetwork('a\n  B\n    c ↘uno\n      ↘dos\n    d').root.systems[0].features[0];
  assert.deepEqual(both.realizations, ['uno', 'dos']);
});

test('condición compuesta: avisa si «y» une opciones del mismo sistema, pero igual la dibuja', () => {
  const r = parseNetwork(PRON + '(3ra y singular y plural)\n  GÉNERO\n    fem\n    masc');
  assert.deepEqual(r.errors, [{ line: 9, code: 'compoundSameSystem', name: 'singular', name2: 'plural' }]);
  assert.equal(r.root.compounds.length, 1);
  const g = parseNetwork(PRON + '(2da o (1ra y 3ra))\n  x\n  y');
  assert.deepEqual(g.errors, [{ line: 9, code: 'compoundSameSystem', name: '1ra', name2: '3ra' }], 'también dentro de un grupo');
  assert.deepEqual(parseNetwork(PRON + '(singular o plural)\n  x\n  y').errors, [], 'con «o» no hay problema');
  assert.deepEqual(parseNetwork(PRON + '(3ra o (1ra y plural))\n  x\n  y').errors, []);
});

test('realización con «>» después del rasgo: «fem > ella»; en una condición compuesta «>» sigue siendo camino', () => {
  const fs = parseNetwork('a\n  B\n    fem > ella\n    masc >\n    neutro').root.systems[0].features;
  assert.deepEqual(fs.map(f => [f.name, f.realizations]), [['fem', ['ella']], ['masc', []], ['neutro', []]]);
  const rep = 'A\n  poder\n    alto\n    bajo\n  impacto\n    alto\n    bajo\n';
  assert.deepEqual(parseNetwork(rep + '(poder > alto y impacto > bajo)\n  x\n  y').errors, []);
});

test('realización en la línea del rasgo con dos puntos, con glosa y con encabezado entre corchetes', () => {
  const fs = parseNetwork('c\n  MODO\n    mayor ↘ +P: finito\n    menor | sin finito\n    otro > +Q | glosa').root.systems[0].features;
  assert.deepEqual(fs.map(f => [f.name, f.realizations, f.gloss]), [['mayor', ['+P: finito'], ''], ['menor', [], 'sin finito'], ['otro', ['+Q'], 'glosa']]);
  assert.equal(parseNetwork('c\n  [a > b]\n    x\n    y').root.systems[0].name, 'a > b');
});
