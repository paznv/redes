// Motor de diagramación (spec §6). Todas las medidas en puntos (pt).
// Árbol de izquierda a derecha: rasgos terminales con separación fija, rasgo padre
// centrado respecto de su corchete o llave. Los rasgos hermanos (y sus subsistemas) se alinean entre sí;
// cada sistema simultáneo ocupa solo el ancho que necesita, para que las flechas no se estiren de más.

export const K = {
  real: 0.82, sys: 0.78, ex: 0.9, mark: 0.6, markUp: 0.45, rootSys: 0.85,
  arrow: 1.4, stub: 0.55, brace: 1.4, gapName: 0.3, up: 0.62,
};

const upper = (t) => t.toLocaleUpperCase('es');

// Conector desde un rasgo: corchete (sistema con rasgos) o llave (sistemas simultáneos).
// Los sistemas todavía vacíos (p. ej. mientras se escribe un nombre en MAYÚSCULAS) no se dibujan.
function connector(f) {
  const cs = f.systems.map(sysC).filter(Boolean);
  if (!cs.length) return null;
  if (cs.length === 1) return cs[0];
  return { label: null, kind: 'brace', children: cs };
}
function sysC(s) {
  const subs = (s.systems || []).map(sysC).filter(Boolean);
  if (subs.length) return { label: s.name, kind: 'brace', children: subs };
  if (!s.features.length) return null;
  const br = { label: s.name, kind: 'bracket', features: s.features };
  if (!s.recursive) return br;
  // Sistema recursivo (Quiroz, 2016, tabla 1): el sistema y, simultáneo, [‖ / ‘seguir’] con un lazo de vuelta.
  const leaf = (name) => ({ type: 'feature', name, smallcaps: false, mark: null, gloss: '', realizations: [], examples: [], systems: [], line: 0 });
  const go = leaf(s.recursive === 'en' ? '‘go’' : '‘seguir’');
  return { label: null, kind: 'brace', recursive: true, go, children: [br, { label: null, kind: 'bracket', features: [leaf('‖'), go] }] };
}

export function layoutNetwork(root, o) {
  const s = o.size;
  const rs = K.real * s, ss = K.sys * s;
  const gap = s * (0.35 + 0.08 * o.spacing);
  const ARW = K.arrow * s, STUB = K.stub * s, BR = K.brace * s;
  // Las ramas salen justo a la derecha de la llave; la llave sobresale un poco de la primera y la última rama.
  const BGAP = 0.12 * s, BEXT = 0.45 * s;
  const out = { width: 0, height: 0, texts: [], lines: [], arrows: [], braces: [], realArrows: [], loops: [] };
  if (!root || !root.name && !root.systems.length) return out;

  const real = (f) => (o.realizations ? f.realizations : []);
  const nameW = (f) => f === root && f.smallcaps ? o.measure(upper(f.name), 'system', K.rootSys * s) : o.measure(f.name, 'feature', s);
  const exText = (f) => (o.examples && f.examples.length ? '(' + f.examples.join('; ') + ')' : '');
  // Ancho de la línea del rasgo: nombre + marca + ejemplo.
  const headW = (f) => {
    let w = nameW(f);
    if (f.mark) w += 0.08 * s + o.measure(f.mark, 'mark', K.mark * s);
    const e = exText(f);
    if (e) w += 0.4 * s + o.measure(e, 'example', K.ex * s);
    return w;
  };
  const realW = (t) => 0.95 * rs + o.measure(t, 'realization', rs);
  const colW = (f) => Math.max(headW(f), ...real(f).map(t => realW(t) + 0.3 * s));
  const blockH = (f) => 1.25 * s + real(f).length * 1.45 * rs;
  const UP = K.up * s;
  const labelW = (l) => (l ? o.measure(upper(l), 'system', ss) + 1.6 * s : 0);
  // Ancho mínimo de un conector antes de su corchete.
  // Una llave recursiva necesita un tramo más largo antes de la llave, donde vuelve el lazo.
  const segW = (c) => (c.label ? Math.max(ARW, labelW(c.label)) : c.recursive ? 2.2 * s : (c.kind === 'brace' ? 0.6 * ARW : ARW));
  const connW = (c) => segW(c) + (c.kind === 'brace' ? BR + BGAP + Math.max(...c.children.map(connW)) : 0);

  // --- vertical ---
  const shift = (f, d) => { f._y += d; const c = f._c; if (c) shiftC(c, d); };
  const shiftC = (c, d) => { c._a += d; if (c._loopY !== undefined) c._loopY += d; if (c._top !== undefined) { c._top += d; c._bot += d; } if (c.kind === 'bracket') c.features.forEach(x => shift(x, d)); else c.children.forEach(x => shiftC(x, d)); };
  function layF(f) {
    f._c = connector(f);
    if (!f._c) { f._y = 0; return { top: -UP, bottom: blockH(f) - UP }; }
    const r = layC(f._c);
    f._y = r.anchor;
    return { top: Math.min(r.top, f._y - UP), bottom: Math.max(r.bottom, f._y + blockH(f) - UP) };
  }
  function layC(c) {
    const items = c.kind === 'bracket' ? c.features : c.children;
    const g = c.kind === 'bracket' ? gap : 2 * gap;
    let prev = null, first = null, top = 0, bottom = 0;
    for (const it of items) {
      const r = c.kind === 'bracket' ? layF(it) : layC(it);
      const d = prev === null ? 0 : prev + g - r.top;
      if (c.kind === 'bracket') shift(it, d); else { it._top = r.top; it._bot = r.bottom; shiftC(it, d); }
      if (first === null) { first = r.top + d; top = first; }
      bottom = r.bottom + d; prev = bottom;
    }
    const ya = (it) => (c.kind === 'bracket' ? it._y : it._a);
    c._a = (ya(items[0]) + ya(items[items.length - 1])) / 2;
    if (c.recursive) { c._loopY = bottom + 0.9 * gap; bottom = c._loopY + 0.2 * s; }
    return { anchor: c._a, top, bottom };
  }
  layF(root);

  // --- dibujo ---
  const T = (x, y, text, role, size) => out.texts.push({ x, y, text, role, size });
  const L = (x1, y1, x2, y2) => out.lines.push({ x1, y1, x2, y2 });
  const base = (y) => y + 0.32 * s;
  const lead = (f) => (f._c && f._c.kind === 'brace' ? colW(f) : headW(f)) + K.gapName * s;
  // Rasgos hermanos en x = fx: dónde empiezan sus conectores (cx) y cuánto miden (cw), iguales para todos.
  // Un corchete nunca queda antes del final de las realizaciones de su rasgo.
  function align(fs, fx) {
    const withC = fs.filter(f => f._c);
    if (!withC.length) return { cx: 0, cw: 0 };
    const cx = fx + Math.max(...withC.map(lead));
    let cw = Math.max(...withC.map(f => connW(f._c)));
    const minEnd = Math.max(0, ...withC.filter(f => f._c.kind === 'bracket').map(f => fx + colW(f) + 0.4 * s));
    cw = Math.max(cw, minEnd - cx);
    return { cx, cw };
  }
  // Ancho que ocupa un conector cuando sus hermanos lo obligan a alinearse (W ≥ connW).
  function drawC(c, x0, W) {
    if (c.kind === 'bracket') {
      const bx = x0 + W;
      L(x0, c._a, bx, c._a); out.arrows.push({ x: bx, y: c._a });
      if (c.label) T(x0 + (bx - x0 - o.measure(upper(c.label), 'system', ss)) / 2, c._a - 0.3 * s, upper(c.label), 'system', ss);
      const ys = c.features.map(f => f._y);
      L(bx, Math.min(...ys), bx, Math.max(...ys));
      const fx = bx + STUB;
      c.features.forEach(f => L(bx, f._y, fx - 0.15 * s, f._y));
      // Hermanos: mismo x; sus subsistemas empiezan y terminan alineados.
      const { cx, cw } = align(c.features, fx);
      c.features.forEach(f => drawF(f, fx, cx, cw));
      return;
    }
    const sw = segW(c) + (W - connW(c));
    const tip = x0 + sw;
    L(x0, c._a, tip, c._a);
    if (c.label) T(x0 + (sw - o.measure(upper(c.label), 'system', ss)) / 2, c._a - 0.3 * s, upper(c.label), 'system', ss);
    const ys = c.children.map(k => k._a);
    // La llave abarca sus sistemas completos, desde lo más alto del primero hasta lo más bajo del último.
    const first = c.children[0], last = c.children[c.children.length - 1];
    out.braces.push({ x: tip, y1: Math.min(first._top + 0.1 * s, Math.min(...ys) - BEXT), y2: Math.max(last._bot - 0.1 * s, Math.max(...ys) + BEXT), ym: c._a });
    c.children.forEach(k => drawC(k, tip + BR + BGAP, connW(k)));
    if (c.recursive) {
      const g = c.go, y1 = g._y, ybot = c._loopY;
      out.loops.push({ x1: g._x + nameW(g) + 0.25 * s, y1, xb: x0 + 0.3 * sw, yb: c._a, ybot, r: Math.min(0.6 * s, (ybot - y1) / 2) });
    }
  }
  function drawF(f, x, cx, cw) {
    const y = f._y;
    f._x = x;
    if (f === root && f.smallcaps) T(x, base(y) - 0.05 * s, upper(f.name), 'system', K.rootSys * s);
    else T(x, base(y), f.name, f === root ? 'entry' : 'feature', s);
    let xe = x + nameW(f);
    if (f.mark) { T(xe + 0.08 * s, base(y) - K.markUp * s, f.mark, 'mark', K.mark * s); xe += 0.08 * s + o.measure(f.mark, 'mark', K.mark * s); }
    const e = exText(f);
    if (e) { T(xe + 0.4 * s, base(y), e, 'example', K.ex * s); }
    real(f).forEach((t, i) => {
      const by = y + UP + rs * (1.05 + 1.45 * i);
      out.realArrows.push({ x: x + 0.1 * s, y: by, size: rs });
      T(x + 0.1 * s + 0.95 * rs, by, t, 'realization', rs);
    });
    // El conector empieza después del nombre o, si la llave abarca las realizaciones, después de ellas.
    // Cada flecha empieza junto a su rasgo y termina alineada con las de sus hermanos (cx + cw).
    if (f._c) { const x0 = x + lead(f); drawC(f._c, x0, cx + cw - x0); }
  }
  { const a = align([root], 0); drawF(root, 0, a.cx, a.cw); }

  // --- encuadre ---
  const pad = s;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const grow = (a, b, c, d) => { x1 = Math.min(x1, a); y1 = Math.min(y1, b); x2 = Math.max(x2, c); y2 = Math.max(y2, d); };
  out.texts.forEach(t => grow(t.x, t.y - 0.8 * t.size, t.x + o.measure(t.text, t.role, t.size), t.y + 0.3 * t.size));
  out.lines.forEach(l => grow(Math.min(l.x1, l.x2), Math.min(l.y1, l.y2), Math.max(l.x1, l.x2), Math.max(l.y1, l.y2)));
  out.braces.forEach(b => grow(b.x, b.y1, b.x + BR, b.y2));
  out.loops.forEach(l => grow(l.xb, l.yb, l.x1 + l.r, l.ybot));
  const dx = pad - x1, dy = pad - y1;
  out.texts.forEach(t => { t.x += dx; t.y += dy; });
  out.lines.forEach(l => { l.x1 += dx; l.x2 += dx; l.y1 += dy; l.y2 += dy; });
  out.arrows.forEach(a => { a.x += dx; a.y += dy; });
  out.braces.forEach(b => { b.x += dx; b.y1 += dy; b.y2 += dy; b.ym += dy; });
  out.realArrows.forEach(a => { a.x += dx; a.y += dy; });
  out.loops.forEach(l => { l.x1 += dx; l.xb += dx; l.y1 += dy; l.yb += dy; l.ybot += dy; });
  out.width = x2 - x1 + 2 * pad;
  out.height = y2 - y1 + 2 * pad;
  out.braceW = BR;
  out.size = s;
  return out;
}
