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

const PRON2 = 'pronombre\n  PERSONA\n    1ra\n    2da\n    3ra\n  NÚMERO\n    singular\n    plural\n';
const drawP = (src) => layoutNetwork(parseNetwork(src).root, { size: 12, spacing: 5, realizations: true, examples: false, measure: (t, r, s) => t.length * s * 0.5 });
const txt = (d, t) => d.texts.find(x => x.text === t);

test('entrada compuesta conjuntiva: llave hacia la derecha entre «3ra» y «singular», a la derecha de lo que hay a esa altura', () => {
  const d = drawP(PRON2 + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  for (const t of ['GÉNERO', 'fem', 'masc']) assert.ok(txt(d, t), t);
  const rb = d.braces.filter(b => b.dir === -1);
  assert.equal(rb.length, 1);
  const y3 = txt(d, '3ra').y, ys = txt(d, 'singular').y;
  assert.ok(rb[0].ym > Math.min(y3, ys) && rb[0].ym < Math.max(y3, ys));
  const lo = Math.min(y3, ys) - 12, hi = Math.max(y3, ys) + 12;
  const rightMost = Math.max(...d.texts.filter(t => t.y > lo && t.y < hi && !['GÉNERO', 'fem', 'masc'].includes(t.text)).map(t => t.x + t.text.length * t.size * 0.5));
  assert.ok(rb[0].x - d.braceW > rightMost, 'la llave queda a la derecha del texto a esa altura');
  assert.ok(txt(d, 'fem').x > rb[0].x && txt(d, 'GÉNERO').x > rb[0].x);
});

test('entrada compuesta disyuntiva: barra vertical de «3ra» a «singular», sin llave invertida', () => {
  const d = drawP(PRON2 + '(3ra o singular)\n  GÉNERO\n    fem\n    masc');
  assert.equal(d.braces.filter(b => b.dir === -1).length, 0);
  const y3 = txt(d, '3ra').y, ys = txt(d, 'singular').y;
  const near = (a, b) => Math.abs(a - b) < 6;
  assert.ok(d.lines.some(l => l.x1 === l.x2 && near(Math.min(l.y1, l.y2), Math.min(y3, ys) - 3.84) && near(Math.max(l.y1, l.y2), Math.max(y3, ys) - 3.84)));
});

test('entrada compuesta: un rasgo referido con su propio subsistema no rompe el dibujo', () => {
  const d = drawP('x\n  A\n    a\n      p\n      q\n    b\n  B\n    c\n    d\n(a y c)\n  m\n  n');
  assert.ok(txt(d, 'm') && txt(d, 'n'));
  assert.ok(Number.isFinite(d.width) && Number.isFinite(d.height));
  assert.ok(txt(d, 'm').x > txt(d, 'q').x);
});

test('entrada compuesta conjuntiva como en Quiroz: llave alta, casi de un rasgo al otro', () => {
  const d = drawP(PRON2 + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  const b = d.braces.find(x => x.dir === -1);
  const yA = txt(d, '3ra').y - 3.84, yB = txt(d, 'singular').y - 3.84;
  assert.ok(b.y1 > yA && b.y1 <= yA + 0.3 * 12, `extremo superior ${b.y1} casi a la altura de «3ra» ${yA}`);
  assert.ok(b.y2 < yB && b.y2 >= yB - 0.3 * 12, `extremo inferior ${b.y2} casi a la altura de «singular» ${yB}`);
});

test('entrada compuesta conjuntiva: de cada rasgo sale un solo trazo inclinado que no toca la llave', () => {
  const d = drawP(PRON2 + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  const b = d.braces.find(x => x.dir === -1);
  const arms = b.x - d.braceW;
  for (const [name, toward] of [['3ra', b.y1], ['singular', b.y2]]) {
    const t = txt(d, name), y = t.y - 3.84, end = t.x + name.length * 6;
    const from = d.lines.filter(l => l.y1 === y && l.x1 >= end && l.x1 <= end + 6);
    assert.equal(from.length, 1, `un solo trazo desde «${name}»`);
    const l = from[0];
    assert.ok(Math.abs(l.y2 - y) >= 0.4 * 12, `«${name}»: trazo inclinado`);
    assert.ok(Math.sign(l.y2 - y) === Math.sign(toward - y), `«${name}»: apunta al extremo de la llave`);
    assert.ok(l.x2 < arms - 0.15 * 12, `«${name}»: queda separado de la llave`);
  }
});

test('entrada compuesta conjuntiva: la llave queda cerca de los rasgos', () => {
  const d = drawP(PRON2 + '(3ra y singular)\n  GÉNERO\n    fem\n    masc');
  const b = d.braces.find(x => x.dir === -1);
  const s = txt(d, 'singular');
  assert.ok(b.x - d.braceW - (s.x + 'singular'.length * 6) <= 1.3 * 12, 'poca distancia entre «singular» y la llave');
});

const PRON3 = 'pronombre\n  PERSONA\n    1era\n    2da\n    3era\n  NÚMERO\n    singular\n    plural\n(2da y singular)\n  REVERENCIA\n    coloquial\n    reverencial\n';
// ¿Cruza el segmento el rectángulo del texto?
function hitsText(l, t) {
  const w = t.text.length * t.size * 0.5, x1 = t.x, x2 = t.x + w, y1 = t.y - 0.8 * t.size, y2 = t.y + 0.3 * t.size;
  for (let i = 1; i < 40; i++) {
    const x = l.x1 + (l.x2 - l.x1) * i / 40, y = l.y1 + (l.y2 - l.y1) * i / 40;
    if (x > x1 && x < x2 && y > y1 && y < y2) return true;
  }
  return false;
}
for (const [nombre, extra] of [['disyuntiva', '(3era o plural)\n  GÉNERO\n    fem\n    masc'], ['conjuntiva de tres', '(3era y singular y plural)\n  GÉNERO\n    fem\n    masc']]) {
  test(`dos condiciones compuestas (${nombre}): ninguna línea pasa sobre un texto y las llaves no se tapan`, () => {
    const d = drawP(PRON3 + extra);
    for (const l of d.lines) for (const t of d.texts) assert.ok(!hitsText(l, t), `línea ${JSON.stringify(l)} sobre «${t.text}»`);
    const bs = d.braces.filter(b => b.dir === -1).sort((a, b) => a.y1 - b.y1);
    for (let i = 1; i < bs.length; i++) if (Math.abs(bs[i].x - bs[i - 1].x) < d.braceW) assert.ok(bs[i].y1 > bs[i - 1].y2, 'llaves sin taparse');
    for (const t of ['REVERENCIA', 'GÉNERO', 'coloquial', 'fem']) assert.ok(txt(d, t), t);
  });
}

test('dos condiciones compuestas: la barra o llave no se alarga más allá de los rasgos que une', () => {
  for (const extra of ['(3era o plural)\n  GÉNERO\n    fem\n    masc', '(3era y plural)\n  GÉNERO\n    fem\n    masc']) {
    const d = drawP(PRON3 + extra);
    const y3 = txt(d, '3era').y - 3.84, yp = txt(d, 'plural').y - 3.84;
    const bars = d.lines.filter(l => l.x1 === l.x2 && l.y2 > l.y1 && l.x1 > txt(d, 'plural').x + 40 && l.x1 < txt(d, 'GÉNERO').x);
    const braces = d.braces.filter(b => b.dir === -1 && b.ym > (y3 + yp) / 2);
    for (const k of [...bars.map(l => [l.y1, l.y2]), ...braces.map(b => [b.y1, b.y2])]) {
      assert.ok(k[0] >= y3 - 0.6 * 12 - 0.01 && k[1] <= yp + 1.0 * 12 + 0.01, `extensión ${k} dentro de «3era» ${y3} – «plural» ${yp}`);
    }
  }
});

// ¿Pasa el segmento por dentro de una llave o atraviesa una barra?
function crossesJoint(d, l) {
  for (const b of d.braces.filter(b => b.dir === -1)) {
    for (let i = 1; i < 40; i++) {
      const x = l.x1 + (l.x2 - l.x1) * i / 40, y = l.y1 + (l.y2 - l.y1) * i / 40;
      if (x > b.x - d.braceW + 0.5 && x < b.x - 0.5 && y > b.y1 + 0.5 && y < b.y2 - 0.5) return 'llave';
    }
  }
  for (const v of d.lines.filter(v => v.x1 === v.x2 && v !== l)) {
    if (l.x1 === l.x2) continue;
    const [a, b] = l.x1 < l.x2 ? [l, null] : [{ x1: l.x2, y1: l.y2, x2: l.x1, y2: l.y1 }, null];
    if (a.x1 < v.x1 - 0.5 && a.x2 > v.x1 + 0.5) {
      const y = a.y1 + (a.y2 - a.y1) * (v.x1 - a.x1) / (a.x2 - a.x1);
      if (y > Math.min(v.y1, v.y2) + 0.5 && y < Math.max(v.y1, v.y2) - 0.5) return 'barra';
    }
  }
  return false;
}
const BASE = 'pronombre\n  PERSONA\n    1era\n    2da\n    3era\n  NÚMERO\n    singular\n    plural\n';
for (const [nombre, src] of [
  ['español de Chile, con REVERENCIA', PRON3 + '(3era o (1era y plural))\n  GÉNERO\n    fem\n    masc'],
  ['sola', BASE + '(3era o (1era y plural))\n  GÉNERO\n    fem\n    masc'],
  ['grupo primero', BASE + '((1era y plural) o 3era)\n  GÉNERO\n    fem\n    masc'],
  ['conjuntiva con grupo disyuntivo', BASE + '(plural y (1era o 3era))\n  GÉNERO\n    fem\n    masc'],
]) {
  test(`condición compuesta anidada (${nombre}): se dibuja sin pasar sobre textos, llaves ni barras`, () => {
    const d = drawP(src);
    for (const t of ['GÉNERO', 'fem', 'masc']) assert.ok(txt(d, t), t);
    for (const l of d.lines) {
      for (const t of d.texts) assert.ok(!hitsText(l, t), `línea ${JSON.stringify(l)} sobre «${t.text}»`);
      assert.ok(!crossesJoint(d, l), `línea ${JSON.stringify(l)} cruza una ${crossesJoint(d, l)}`);
    }
    const bs = d.braces.filter(b => b.dir === -1).sort((a, b) => a.y1 - b.y1);
    for (let i = 1; i < bs.length; i++) if (Math.abs(bs[i].x - bs[i - 1].x) < d.braceW) assert.ok(bs[i].y1 > bs[i - 1].y2, 'llaves sin taparse');
    // el grupo interior (llave o barra) queda a la izquierda de la unión exterior
    const gen = txt(d, 'GÉNERO');
    const joints = [...bs.map(b => b.x), ...d.lines.filter(l => l.x1 === l.x2 && l.x1 > txt(d, 'singular').x + 40 && l.x1 < gen.x).map(l => l.x1)];
    assert.ok(new Set(joints.map(x => Math.round(x))).size >= 2, 'dos columnas: grupo y unión exterior');
  });
}

test('las líneas de una condición compuesta rodean los textos de la red (pronombres con REVERENCIA bajo 2da)', () => {
  const src = 'pronombre\n  PERSONA\n    1era\n    2da\n      REVERENCIA\n        coloquial\n        reverencial\n    3era\n  NÚMERO\n    singular\n    plural\n(3era o (1era y plural) o (coloquial y plural))\n  GÉNERO\n    fem\n    masc\n    incl/n.b.';
  for (const k of [0.5, 0.62]) {
    const measure = (t, r, s) => t.length * s * k;
    const d = layoutNetwork(parseNetwork(src).root, { size: 12, spacing: 5, realizations: true, examples: false, measure });
    const hit = (l, t) => {
      const x1 = t.x, x2 = t.x + measure(t.text, t.role, t.size), y1 = t.y - 0.8 * t.size, y2 = t.y + 0.3 * t.size;
      for (let i = 1; i < 60; i++) { const x = l.x1 + (l.x2 - l.x1) * i / 60, y = l.y1 + (l.y2 - l.y1) * i / 60; if (x > x1 && x < x2 && y > y1 && y < y2) return true; }
      return false;
    };
    for (const l of d.lines) for (const t of d.texts) assert.ok(!hit(l, t), `(${k}) línea ${JSON.stringify(l)} sobre «${t.text}»`);
  }
});
