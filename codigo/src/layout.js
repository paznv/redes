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

  // --- condición de entrada compuesta (Quiroz, 2016, tabla 1) ---
  // El sistema compartido va a media altura entre los rasgos que lo originan y a la derecha
  // de todo lo que ya está dibujado a esa altura, para no chocar con el resto de la red.
  const rightIn = (lo, hi) => {
    let r = -Infinity;
    const hit = (a, b) => a <= hi && b >= lo;
    out.texts.forEach(t => { if (hit(t.y - 0.8 * t.size, t.y + 0.3 * t.size)) r = Math.max(r, t.x + o.measure(t.text, t.role, t.size)); });
    out.lines.forEach(l => { if (hit(Math.min(l.y1, l.y2), Math.max(l.y1, l.y2))) r = Math.max(r, l.x1, l.x2); });
    out.braces.forEach(b => { if (hit(b.y1, b.y2)) r = Math.max(r, b.dir === -1 ? b.x : b.x + BR); });
    out.loops.forEach(l => { if (hit(l.y1, l.ybot)) r = Math.max(r, l.x1 + l.r); });
    return r;
  };
  // Todas las condiciones compuestas van en una misma columna, a la derecha de la red, apiladas sin
  // taparse: las líneas se cruzan solo en el espacio vacío entre la red y la columna, nunca sobre textos.
  // Con una sola, la llave es alta, casi de un rasgo al otro (Quiroz, 2016, tabla 1); con varias,
  // cada llave se acorta lo necesario para no chocar con la siguiente.
  // Un grupo entre paréntesis, «(3era o (1era y plural))», se dibuja en una columna propia, a la
  // izquierda de la unión exterior: una llave (o barra) corta que junta sus rasgos, y de ella una línea
  // a la unión exterior, como un rasgo más.
  const endOf = (f) => f._x + headW(f) + 0.25 * s;
  // Las líneas que llegan a una condición compuesta no pasan sobre los textos de la red: si la recta
  // tocaría uno, la línea sale horizontal desde el rasgo y se inclina recién cuando ya no hay textos.
  const boxes = out.texts.map(t => [t.x - 0.15 * s, t.y - 0.8 * t.size - 0.15 * s, t.x + o.measure(t.text, t.role, t.size) + 0.15 * s, t.y + 0.3 * t.size + 0.15 * s]);
  const clearSeg = (ax, ay, bx, by) => boxes.every(([x1, y1, x2, y2]) => {
    for (let i = 1; i < 60; i++) {
      const x = ax + (bx - ax) * i / 60, y = ay + (by - ay) * i / 60;
      if (x > x1 && x < x2 && y > y1 && y < y2) return false;
    }
    return true;
  });
  const route = (ax, ay, bx, by) => {
    if (clearSeg(ax, ay, bx, by)) return [[ax, ay], [bx, by]];
    for (let xk = ax + 0.5 * s; xk < bx - 0.75 * s; xk += 0.25 * s) {
      if (clearSeg(ax, ay, xk, ay) && clearSeg(xk, ay, bx, by)) return [[ax, ay], [xk, ay], [bx, by]];
    }
    return [[ax, ay], [bx, by]];
  };
  const poly = (ps) => { for (let i = 1; i < ps.length; i++) L(ps[i - 1][0], ps[i - 1][1], ps[i][0], ps[i][1]); };
  const placed = (f) => f._y !== undefined && f._x !== undefined;
  const blocks = [];
  for (const cp of root.compounds || []) {
    const feats = cp.refs.flatMap(it => (it.group ? it.refs : [it]));
    if (!feats.every(placed)) continue;
    const c = connector({ systems: cp.systems });
    if (!c) continue;
    const r = layC(c);
    const items = cp.refs.map(it => {
      if (!it.group) return { y: it._y, end: endOf(it) };
      const ys = it.refs.map(f => f._y);
      const gy = (Math.min(...ys) + Math.max(...ys)) / 2;
      return { group: true, conj: it.kind === 'and', ys, ends: it.refs.map(endOf), ideal: gy, y: gy };
    });
    blocks.push({ c, conj: cp.kind === 'and', items, st: r.top - r.anchor, sb: r.bottom - r.anchor,
      allYs: feats.map(f => f._y), allEnds: feats.map(endOf) });
  }
  const minB = 0.6 * s;
  const top = (k) => k.ym + Math.min(k.bt, k.st), bot = (k) => k.ym + Math.max(k.bb, k.sb);
  // Altura de la unión exterior según dónde están sus rasgos (y grupos); luego se apilan sin taparse.
  const pack = () => {
    for (const k of blocks) {
      const ys = k.items.map(it => it.y);
      const yA = Math.min(...ys), yB = Math.max(...ys);
      const half = k.conj ? (yB - yA < 1.6 * s ? 0.6 * s : (yB - yA) / 2 - 0.15 * s) : Math.max((yB - yA) / 2, 0.6 * s);
      k.ym = (yA + yB) / 2; k.bt = -half; k.bb = half;
    }
    blocks.sort((p, q) => p.ym - q.ym);
    for (let i = 1; i < blocks.length; i++) {
      const p = blocks[i - 1], q = blocks[i];
      let over = bot(p) + 2 * gap - top(q);
      if (over > 0) { const cut = Math.min(over, Math.max(0, p.bb - Math.max(minB, p.sb))); p.bb -= cut; }
      over = bot(p) + 2 * gap - top(q);
      if (over > 0) { const cut = Math.min(over, Math.max(0, -q.bt - Math.max(minB, -q.st))); q.bt += cut; }
      over = bot(p) + 2 * gap - top(q);
      if (over > 0) q.ym += over;
    }
  };
  pack();
  if (blocks.length) {
    const groups = blocks.flatMap(k => k.items.filter(it => it.group));
    const lo = Math.min(...blocks.map(k => Math.min(top(k), ...k.allYs))) - UP;
    const hi = Math.max(...blocks.map(k => Math.max(bot(k), ...k.allYs))) + UP;
    const gutter = blocks.length > 1 || groups.length ? 2.5 * s : blocks[0].conj ? 1.0 * s : 1.5 * s;
    const X = Math.max(rightIn(lo, hi), ...blocks.flatMap(k => k.allEnds)) + gutter;
    // Columna de los grupos [X, X + BR]; la unión exterior de todas las condiciones va en Xo.
    const Xo = groups.length ? X + BR + 1.5 * s : X;
    groups.forEach(g => { g.tip = g.conj ? X + BR : X; });
    // Geometría de la unión exterior de un bloque: extremos de la llave o barra y de cada línea.
    const outer = (k) => {
      const ys = k.items.map(it => it.y);
      const rA = Math.min(...ys), rB = Math.max(...ys);
      const m = k.conj ? minB : 0;
      const y1 = Math.max(k.ym + k.bt, Math.min(rA, k.ym - m)), y2 = Math.min(k.ym + k.bb, Math.max(rB, k.ym + m));
      const from = (it) => [it.group ? it.tip : it.end, it.y];
      if (k.conj) {
        // Conjuntiva: llave que mira a la derecha; de cada rasgo sale un trazo inclinado hacia la parte
        // curva de la llave, que se detiene antes de tocarla.
        const off = y2 - y1 < 1.6 * s ? 0 : Math.min(0.55 * s, (y2 - y1) / 4);
        const t1 = y1 + off, t2 = y2 - off;
        const order = k.items.map((_, i) => i).sort((a, b) => k.items[a].y - k.items[b].y);
        const segs = [];
        order.forEach((i, n) => segs.push({ it: k.items[i], a: from(k.items[i]), b: [Xo - 0.25 * s, order.length === 1 ? k.ym : t1 + (n * (t2 - t1)) / (order.length - 1)] }));
        return { y1, y2, tip: Xo + BR, segs };
      }
      // Disyuntiva: barra vertical; cada rasgo llega a ella a su altura (o al extremo más cercano).
      return { y1, y2, tip: Xo, segs: k.items.map(it => ({ it, a: from(it), b: [Xo, Math.min(y2, Math.max(y1, it.y))] })) };
    };
    // Los grupos se ubican cerca de la mitad de sus rasgos, sin quedar donde pasa la línea de otro rasgo
    // ni encima de otro grupo.
    if (groups.length) {
      const clear = 1.0 * s;
      for (let pass = 0; pass < 3; pass++) {
        if (pass) pack();
        const busy = [];
        for (const k of blocks) for (const sg of outer(k).segs) {
          if (sg.it.group) continue;
          const ps = route(sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
          const [ax, ay] = ps[ps.length - 2], [bx, by] = ps[ps.length - 1];
          const at = (x) => ay + (by - ay) * Math.min(1, Math.max(0, (x - ax) / (bx - ax)));
          const u = at(X - 0.5), v = at(X + BR + 0.5);
          busy.push([Math.min(u, v), Math.max(u, v)]);
        }
        const free = (y, h) => busy.every(([p, q]) => y + h + clear < p || y - h - clear > q);
        for (const g of [...groups].sort((p, q) => p.ideal - q.ideal)) {
          // Si hay espacio, el grupo abarca sus rasgos, como una condición sola; si no, va corto.
          const span = Math.max(...g.ys) - Math.min(...g.ys);
          const tall = Math.max(minB, g.conj ? span / 2 - 0.15 * s : span / 2);
          if (free(g.ideal, tall)) { g.y = g.ideal; g.h = tall; }
          else {
            g.h = minB;
            const cands = [g.ideal, ...busy.flatMap(([p, q]) => [p - minB - clear - 0.01, q + minB + clear + 0.01])];
            const ok = cands.filter(y => free(y, minB)).sort((p, q) => Math.abs(p - g.ideal) - Math.abs(q - g.ideal));
            g.y = ok.length ? ok[0] : g.ideal;
          }
          busy.push([g.y - g.h, g.y + g.h]);
        }
      }
      pack();
    }
    for (const k of blocks) {
      shiftC(k.c, k.ym - k.c._a);
      const j = outer(k);
      if (k.conj) out.braces.push({ x: j.tip, y1: j.y1, y2: j.y2, ym: k.ym, dir: -1 });
      else L(Xo, j.y1, Xo, j.y2);
      for (const sg of j.segs) poly(sg.it.group ? [sg.a, sg.b] : route(sg.a[0], sg.a[1], sg.b[0], sg.b[1]));
      // Grupos: llave o barra corta en la columna X, con trazos desde sus rasgos.
      for (const g of k.items.filter(it => it.group)) {
        const y1 = g.y - g.h, y2 = g.y + g.h;
        if (g.conj) {
          out.braces.push({ x: X + BR, y1, y2, ym: g.y, dir: -1 });
          const off = y2 - y1 < 1.6 * s ? 0 : Math.min(0.55 * s, (y2 - y1) / 4);
          const order = g.ys.map((_, i) => i).sort((a, b) => g.ys[a] - g.ys[b]);
          order.forEach((i, n) => poly(route(g.ends[i], g.ys[i], X - 0.25 * s, y1 + off + (n * (y2 - y1 - 2 * off)) / (order.length - 1))));
        } else {
          L(X, y1, X, y2);
          g.ys.forEach((y, i) => poly(route(g.ends[i], y, X, Math.min(y2, Math.max(y1, y)))));
        }
      }
      drawC(k.c, j.tip, connW(k.c));
    }
  }

  // --- encuadre ---
  const pad = s;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const grow = (a, b, c, d) => { x1 = Math.min(x1, a); y1 = Math.min(y1, b); x2 = Math.max(x2, c); y2 = Math.max(y2, d); };
  out.texts.forEach(t => grow(t.x, t.y - 0.8 * t.size, t.x + o.measure(t.text, t.role, t.size), t.y + 0.3 * t.size));
  out.lines.forEach(l => grow(Math.min(l.x1, l.x2), Math.min(l.y1, l.y2), Math.max(l.x1, l.x2), Math.max(l.y1, l.y2)));
  out.braces.forEach(b => grow(b.dir === -1 ? b.x - BR : b.x, b.y1, b.dir === -1 ? b.x : b.x + BR, b.y2));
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
