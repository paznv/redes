import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNetwork } from '../src/parse.js';
import { layoutNetwork } from '../src/layout.js';
import { fixture, fixtureJSON } from './helpers.js';

const measure = (t, r, s) => t.length * s * 0.5;
const O = { measure, size: 12, spacing: 5, realizations: true, examples: false };
const modo = () => layoutNetwork(parseNetwork(fixture('modo.txt')).root, O);
const comp = (o = O) => { const j = fixtureJSON('compromiso.json'); return layoutNetwork(parseNetwork(j.src, { name: j.name }).root, o); };
const T = (d, name, role = 'feature') => d.texts.find(t => t.text === name && t.role === role);

test('espaciado parejo entre rasgos hermanos equivalentes', () => {
  const d = modo();
  const a = T(d, 'exclamativo').y - T(d, 'declarativo').y;
  const b = T(d, 'elemental').y - T(d, 'polar').y;
  assert.ok(a > 0);
  assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);
});

test('rasgo padre centrado respecto de su corchete', () => {
  const d = modo();
  const mid = (T(d, 'informativo').y + T(d, 'interrogativo').y) / 2;
  assert.ok(Math.abs(T(d, 'indicativo').y - mid) < 0.01);
});

test('columnas alineadas por nivel de delicadeza', () => {
  const d = modo();
  const xs = ['informativo', 'interrogativo', 'yusivo', 'hortativo', 'optativo'].map(n => T(d, n).x);
  assert.ok(xs.every(x => Math.abs(x - xs[0]) < 0.01), xs.join(','));
});

function boxes(d) {
  return d.texts.map(t => ({ t, x1: t.x, x2: t.x + measure(t.text, t.role, t.size), y1: t.y - 0.75 * t.size, y2: t.y + 0.25 * t.size }));
}
const overlap = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
function segHitsBox(l, b) {
  const e = 0.01;
  if (Math.abs(l.x1 - l.x2) < e) return l.x1 > b.x1 && l.x1 < b.x2 && Math.max(l.y1, l.y2) > b.y1 && Math.min(l.y1, l.y2) < b.y2;
  if (Math.abs(l.y1 - l.y2) < e) return l.y1 > b.y1 && l.y1 < b.y2 && Math.max(l.x1, l.x2) > b.x1 && Math.min(l.x1, l.x2) < b.x2;
  return false;
}
function assertNoCollisions(d) {
  const B = boxes(d);
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++)
    assert.ok(!overlap(B[i], B[j]), `textos superpuestos: «${B[i].t.text}» y «${B[j].t.text}»`);
  for (const b of B) for (const l of d.lines)
    assert.ok(!segHitsBox(l, b), `línea cruza «${b.t.text}»`);
  for (const b of B) for (const br of d.braces)
    assert.ok(!overlap(b, { x1: br.x, x2: br.x + 0.7 * 12, y1: br.y1, y2: br.y2 }), `llave cruza «${b.t.text}»`);
}

test('modo: ningún texto choca con otro ni con una línea', () => assertNoCollisions(modo()));
test('compromiso (red ancha): ningún texto choca', () => assertNoCollisions(comp()));
test('compromiso con ejemplos: ningún texto choca', () => assertNoCollisions(comp({ ...O, examples: true })));

test('interruptor de realizaciones', () => {
  const con = modo();
  const sin = layoutNetwork(parseNetwork(fixture('modo.txt')).root, { ...O, realizations: false });
  assert.ok(con.texts.some(t => t.role === 'realization'));
  assert.ok(!sin.texts.some(t => t.role === 'realization'));
  assert.equal(sin.realArrows.length, 0);
  assert.ok(sin.height < con.height);
});

test('interruptor de ejemplos', () => {
  const src = 'x\n  a\n    ej. uno\n  b';
  const r = parseNetwork(src).root;
  assert.ok(!layoutNetwork(r, O).texts.some(t => t.role === 'example'));
  const e = layoutNetwork(r, { ...O, examples: true }).texts.find(t => t.role === 'example');
  assert.equal(e.text, '(uno)');
});

test('llave para sistemas simultáneos con sus nombres', () => {
  const d = comp();
  assert.ok(d.braces.length >= 1);
  for (const n of ['TIPO DE VOZ', 'FUNCIÓN RETÓRICA', 'NATURALEZA', 'MEDIACIÓN']) assert.ok(T(d, n, 'system'), n);
});

test('marcado condicional como superíndice', () => {
  const d = layoutNetwork(parseNetwork('x\n  a ^T\n  b').root, O);
  const m = d.texts.find(t => t.role === 'mark');
  assert.equal(m.text, 'T');
  assert.ok(m.y < T(d, 'a').y);
  assert.ok(m.size < 12);
});

test('separación mayor agranda la red', () => {
  const a = layoutNetwork(parseNetwork(fixture('modo.txt')).root, { ...O, spacing: 0 });
  const b = layoutNetwork(parseNetwork(fixture('modo.txt')).root, { ...O, spacing: 10 });
  assert.ok(b.height > a.height);
});

test('todo dentro del lienzo', () => {
  const d = comp();
  for (const b of boxes(d)) assert.ok(b.x1 >= 0 && b.y1 >= 0 && b.x2 <= d.width && b.y2 <= d.height, b.t.text);
});

test('red vacía no falla', () => {
  const d = layoutNetwork(parseNetwork('').root, O);
  assert.equal(d.texts.length, 0);
});

test('revisión: un sistema en MAYÚSCULAS sin rasgos no rompe el dibujo', () => {
  for (const src of ['cláusula\n  MODO', 'cláusula\n  P', 'x\n  MODO\n    a\n    SUB', 'x\n  a\n  B']) {
    const d = layoutNetwork(parseNetwork(src).root, O);
    assert.ok(d.texts.some(t => t.text === src.split('\n')[0]), src);
  }
});

test('revisión: realización bajo un rasgo con sistemas simultáneos no choca', () => {
  for (const src of [
    'cláusula\n  ↘ +Predicador; Sujeto ^ Finito largo\n  MODO\n    a\n    b\n  POLARIDAD\n    c\n    d',
    'x\n  y\n    ↘ +Predicador; Sujeto ^ Finito largo\n    AA\n      a\n      b\n    BB\n      c\n      d\n  z',
    'cláusula\n  ↘ +Predicador; Sujeto ^ Finito largo\n  MODO\n    a\n  POLARIDAD\n    c',
  ]) assertNoCollisions(layoutNetwork(parseNetwork(src).root, O));
});

const REC = 'complejo de cláusulas\n  TAXIS (recursivo)\n    parataxis\n    hipotaxis';
test('recursivo: ‖ y ‘seguir’ con un lazo de vuelta (Quiroz, 2016, tabla 1)', () => {
  const d = layoutNetwork(parseNetwork(REC).root, O);
  assert.ok(T(d, '‖'));
  assert.ok(T(d, '‘seguir’'));
  assert.equal(d.loops.length, 1);
  const L = d.loops[0];
  const go = T(d, '‘seguir’');
  assert.ok(Math.abs(L.y1 - (go.y - 0.32 * 12)) < 0.5, 'el lazo sale de ‘seguir’');
  assert.ok(L.x1 > go.x + measure('‘seguir’', 'feature', 12));
  assert.ok(Math.abs(L.yb - (T(d, 'complejo de cláusulas', 'entry').y - 0.32 * 12)) < 0.5, 'vuelve a la línea de la entrada');
  assert.ok(L.xb > T(d, 'complejo de cláusulas', 'entry').x + measure('complejo de cláusulas', 'feature', 12));
  assert.ok(d.braces.length >= 1);
  assert.ok(L.ybot > Math.max(...d.texts.map(t => t.y)), 'el lazo pasa por debajo de todo');
  assert.ok(L.ybot < d.height && L.x1 + L.r < d.width);
});

test('recursivo con (recursive): ‘go’', () => {
  const d = layoutNetwork(parseNetwork('clause complex\n  TAXIS (recursive)\n    a\n    b').root, O);
  assert.ok(T(d, '‘go’'));
});

test('recursivo junto a otro sistema simultáneo y con rasgos debajo: nada choca', () => {
  for (const src of [REC, 'x\n  ↘ +algo largo de realización\n  AA\n    a\n    b\n  BB (recursivo)\n    c\n    d\n', 'x\n  y\n    TAXIS (recursivo)\n      a\n      b\n  z', 'x\n  T (recursivo)\n    a\n      MM\n        m\n        n\n    b']) {
    const d = layoutNetwork(parseNetwork(src).root, O);
    assertNoCollisions(d);
    const L = d.loops[0];
    for (const b of boxes(d)) {
      assert.ok(!segHitsBox({ x1: L.xb, y1: L.ybot, x2: L.x1 + L.r, y2: L.ybot }, b), `lazo cruza «${b.t.text}»`);
      assert.ok(!segHitsBox({ x1: L.xb, y1: L.yb, x2: L.xb, y2: L.ybot }, b), `lazo cruza «${b.t.text}»`);
      assert.ok(!segHitsBox({ x1: L.x1 + L.r, y1: L.y1, x2: L.x1 + L.r, y2: L.ybot }, b), `lazo cruza «${b.t.text}»`);
    }
  }
});

test('el nombre del sistema no toca la punta de la flecha', () => {
  for (const src of [REC, fixture('modo.txt')]) {
    const d = layoutNetwork(parseNetwork(src).root, O);
    for (const t of d.texts.filter(x => x.role === 'system')) {
      const a = d.arrows.find(a => Math.abs(a.y - (t.y + 0.3 * 12)) < 0.01 && a.x > t.x);
      if (!a) continue;
      assert.ok(t.x + measure(t.text, 'system', t.size) < a.x - 0.42 * 12 - 2, `«${t.text}» toca la flecha`);
    }
  }
});

test('llaves: cada sistema simultáneo, también los del medio, sale junto a la llave', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  assert.ok(d.braces.length >= 3);
  for (const b of d.braces) {
    const starts = d.lines.filter(l => Math.abs(l.y1 - l.y2) < 0.01 && l.x1 >= b.x && l.x1 <= b.x + d.braceW + 0.6 * 12 && l.y1 > b.y1 && l.y1 < b.y2);
    assert.ok(starts.length >= 2, 'ramas de la llave');
    assert.ok(starts.every(l => Math.abs(l.x1 - starts[0].x1) < 0.01), 'todas las ramas parten a la misma distancia de la llave');
    const ys = starts.map(l => l.y1);
    assert.ok(b.y1 < Math.min(...ys) - 0.2 * 12 && b.y2 > Math.max(...ys) + 0.2 * 12, 'la llave sobresale de sus ramas, como una llave');
  }
  const top = d.braces.reduce((a, b) => (a.x < b.x ? a : b));
  const branches = d.lines.filter(l => Math.abs(l.y1 - l.y2) < 0.01 && l.x1 > top.x && l.x1 <= top.x + d.braceW + 0.6 * 12 && l.y1 > top.y1 && l.y1 < top.y2);
  assert.equal(branches.length, 3, 'COMPROMISO, ACTITUD y GRADACIÓN salen de la llave de VALORACIÓN');
});

test('valoración: nada choca', () => assertNoCollisions(layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O)));

test('flechas cortas: un sistema no se estira hasta la columna de otro sistema simultáneo', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  const comp = T(d, 'COMPROMISO', 'system');
  const arrow = d.lines.find(l => Math.abs(l.y1 - l.y2) < 0.01 && Math.abs(l.y1 - (comp.y + 0.3 * 12)) < 0.01 && l.x1 < comp.x && l.x2 > comp.x);
  assert.ok(arrow, 'flecha de COMPROMISO');
  assert.ok(arrow.x2 - arrow.x1 <= measure('COMPROMISO', 'system', comp.size) + 2 * 12, `flecha de ${arrow.x2 - arrow.x1} pt`);
  assert.ok(T(d, 'monoglosia').x < T(d, 'in/felicidad').x);
});

test('flechas cortas: una flecha sin nombre de sistema mide alrededor de 1,4 veces el tamaño de letra', () => {
  const d = layoutNetwork(parseNetwork('x\n  a\n  b').root, O);
  const l = d.lines.find(l => Math.abs(l.y1 - l.y2) < 0.01 && d.arrows.some(a => Math.abs(a.x - l.x2) < 0.01 && Math.abs(a.y - l.y1) < 0.01));
  assert.ok(l.x2 - l.x1 <= 1.5 * 12, String(l.x2 - l.x1));
});

test('llaves más anchas y curvas más marcadas', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  assert.ok(d.braceW >= 1.0 * 12);
});

test('cada flecha empieza junto a su rasgo, aunque los hermanos tengan nombres más largos', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  for (const name of ['reacción', 'composición', 'estima social']) {
    const t = T(d, name);
    const end = t.x + measure(name, 'feature', 12);
    const l = d.lines.find(l => Math.abs(l.y1 - l.y2) < 0.01 && Math.abs(l.y1 - (t.y - 0.32 * 12)) < 0.01 && l.x1 > t.x);
    assert.ok(l, name);
    assert.ok(l.x1 - end <= 0.5 * 12, `«${name}»: la flecha empieza ${l.x1 - end} pt después del nombre`);
  }
});

test('la llave cubre todos sus sistemas, de arriba abajo', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  const top = d.braces.reduce((a, b) => (a.x < b.x ? a : b));
  assert.ok(top.y1 <= T(d, 'COMPROMISO', 'system').y - 0.6 * 12, 'arriba de COMPROMISO');
  assert.ok(top.y1 <= T(d, 'monoglosia').y - 0.5 * 12, 'hasta monoglosia');
  assert.ok(top.y2 >= T(d, 'suavizar').y - 0.3 * 12, 'hasta suavizar');
});

test('llaves con curvas pronunciadas', () => {
  const d = layoutNetwork(parseNetwork(fixture('valoracion.txt')).root, O);
  assert.ok(d.braceW >= 1.4 * 12);
});

test('recursivo: el lazo vuelve a la línea antes de la llave, sin tocarla', () => {
  for (const src of [REC, 'x\n  AA\n    a\n    b\n  BB (recursivo)\n    c\n    d']) {
    const d = layoutNetwork(parseNetwork(src).root, O);
    const L = d.loops[0];
    const b = d.braces.filter(b => b.x > L.xb).reduce((a, c) => (a.x < c.x ? a : c));
    assert.ok(b.x - L.xb >= 0.8 * 12, `${b.x - L.xb}`);
  }
});
