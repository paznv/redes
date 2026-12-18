// Analizador de la sintaxis de redes (spec §5).
// Basado en parseTree de Instancias: un elemento por línea, dos espacios por nivel.

const HEADER = /^\[(.*)\]$/;
const REAL = /^(?:↘|>)\s*(.*)$/;
const EXAMPLE = /^ej\.\s+(.*)$/i;
const MARK = /\s\^([IT])$/i;
const COLON_GLOSS = /^([^:]+?)\s*:\s+(.+)$/;
const RECUR = /\s*\(\s*(recursiv[oa]|recursive)\s*\)$/i;

export function isSystemName(s) {
  const t = String(s).trim();
  if (HEADER.test(t)) return true;
  if (!/\p{L}/u.test(t)) return false;
  return t === t.toLocaleUpperCase('es') && t !== t.toLocaleLowerCase('es');
}

// Sangría: el tabulador vale dos espacios; cualquier otro espacio (también los que se pegan desde Word o PDF) vale uno.
const LEAD = /^[^\S\n]*/;
function normIndent(line) {
  return line.match(LEAD)[0].replace(/\t/g, '  ').length;
}

// Primera pasada: árbol crudo por sangría.
function rawTree(src, errors) {
  const root = { kids: [], d: -1 };
  const stack = [root];
  const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  lines.forEach((line, i) => {
    const text = line.replace(/\s+$/, '').replace(LEAD, '');
    if (!text) return;
    const ln = i + 1;
    const d = normIndent(line);
    if (d % 2 !== 0) errors.push({ line: ln, code: 'indent' });
    while (stack.length > 1 && stack[stack.length - 1].d >= d) stack.pop();
    const parent = stack[stack.length - 1];
    let m;
    if ((m = text.match(REAL))) {
      if (parent === root || parent.sys) errors.push({ line: ln, code: 'orphan' });
      else parent.real.push(m[1].trim());
      return;
    }
    if ((m = text.match(EXAMPLE))) {
      if (parent === root || parent.sys) errors.push({ line: ln, code: 'orphan' });
      else parent.ex.push(m[1].trim());
      return;
    }
    const node = { d, line: ln, kids: [], real: [], ex: [], gloss: '', mark: null };
    let name = text;
    // Realización en la misma línea: «2da ↘tú», «2da > tú» (también varias: «2da ↘tú ↘vos»). No en una
    // condición compuesta, donde «poder > alto» es un camino. «^I», «^T» y «(recursivo)» siguen valiendo al final.
    const k0 = name.indexOf(' | ');
    const head = k0 >= 0 ? name.slice(0, k0) : name, tail = k0 >= 0 ? name.slice(k0) : '';
    const inl = /^[([]/.test(name) ? null : head.match(/^(.*?\S)\s*(?:↘|\s>)(.*)$/);
    if (inl) {
      let rest = inl[2];
      const mk0 = rest.match(MARK);
      if (mk0) { node.mark = mk0[1].toUpperCase(); rest = rest.replace(MARK, ''); }
      const rc0 = rest.match(RECUR);
      if (rc0) { node.recursive = rc0[1].toLowerCase() === 'recursive' ? 'en' : 'es'; rest = rest.replace(RECUR, ''); }
      node.real.push(...rest.split('↘').map(t => t.trim()).filter(Boolean));
      name = inl[1] + tail;
    }
    const k = name.indexOf(' | ');
    if (k >= 0) { node.gloss = name.slice(k + 3).trim(); name = name.slice(0, k).trim(); }
    else if (!HEADER.test(name)) {
      const c = name.match(COLON_GLOSS);
      if (c) { name = c[1].trim(); node.gloss = c[2].trim(); }
    }
    const mk = name.match(MARK);
    if (mk) { node.mark = mk[1].toUpperCase(); name = name.replace(MARK, '').trim(); }
    const rc = name.match(RECUR);
    node.recursive = node.recursive || null;
    if (rc) { node.recursive = rc[1].toLowerCase() === 'recursive' ? 'en' : 'es'; name = name.replace(RECUR, '').trim(); }
    node.sys = isSystemName(name);
    if (node.sys && node.mark) errors.push({ line: ln, code: 'markOnSystem' });
    const h = name.match(HEADER);
    node.name = h ? h[1].trim() : name;
    parent.kids.push(node);
    stack.push(node);
  });
  return root.kids;
}

function feature(raw, smallcaps = false) {
  return {
    type: 'feature', name: raw.name, smallcaps, mark: raw.mark, gloss: raw.gloss,
    realizations: raw.real, examples: raw.ex, systems: group(raw.kids), line: raw.line,
    recursive: raw.recursive || null,
  };
}

function system(raw) {
  const subs = raw.kids.filter(k => k.sys);
  const feats = raw.kids.filter(k => !k.sys);
  if (subs.length && feats.length) {
    // Sistema con rasgos y subsistemas: los rasgos forman un sistema sin nombre simultáneo.
    return { type: 'system', name: raw.name, recursive: raw.recursive, features: [], systems: group(raw.kids), line: raw.line };
  }
  if (subs.length) return { type: 'system', name: raw.name, recursive: raw.recursive, features: [], systems: subs.map(system), line: raw.line };
  return { type: 'system', name: raw.name, recursive: raw.recursive, features: feats.map(f => feature(f)), systems: [], line: raw.line };
}

// Hijos de un rasgo: rasgos consecutivos = un sistema sin nombre; cada MAYÚSCULA o [x] = un sistema.
function group(kids) {
  const out = [];
  let run = null;
  for (const k of kids) {
    if (k.sys) { run = null; out.push(system(k)); }
    else {
      if (!run) { run = { type: 'system', name: null, recursive: null, features: [], systems: [], line: k.line }; out.push(run); }
      run.features.push(feature(k));
    }
  }
  return out;
}

// Condición de entrada compuesta (Quiroz, 2016, tabla 1): línea sin sangría «(a y b)» o «(a o b)».
const COMPOUND = /^\((.+)\)$/;
const SEP = / (y|o|and|or) /;
const isCompound = (raw) => { const m = raw.name.match(COMPOUND); return !!m && SEP.test(m[1]); };

export function parseNetwork(src, opts = {}) {
  const errors = [];
  const all = rawTree(src, errors);
  const roots = all.filter(r => !isCompound(r));
  const blocks = all.filter(isCompound);
  const empty = { type: 'feature', name: '', smallcaps: false, mark: null, gloss: '', realizations: [], examples: [], systems: [], line: 0 };
  if (!roots.length) {
    if (!errors.length) errors.push({ line: 1, code: 'empty' });
    return { root: empty, errors };
  }
  let root;
  if (roots.length === 1 && !roots[0].sys) root = feature(roots[0]);
  else if (roots.length === 1 && roots[0].kids.length && roots[0].kids.every(k => k.sys)) {
    root = feature(roots[0], true);
    root.name = root.name.toLocaleUpperCase('es');
  } else {
    root = { ...empty, name: String(opts.name || '').toLocaleUpperCase('es'), smallcaps: true, systems: group(roots) };
  }
  applyFeatureRecursion(root, errors);
  root.compounds = compounds(blocks, root, errors);
  return { root, errors };
}

// Resuelve cada bloque «(a y b)» a los rasgos de la red principal. «poder > alto» = el «alto» bajo «poder».
function compounds(blocks, root, errors) {
  const index = [];
  const walk = (f, anc) => { index.push({ f, anc }); const a = [...anc, f.name]; f.systems.forEach(s => walkS(s, a)); };
  const sysOf = new Map();
  const walkS = (s, anc) => { s.features.forEach(f => { sysOf.set(f, s); walk(f, anc); }); (s.systems || []).forEach(x => walkS(x, anc)); };
  walk(root, []);
  const low = (t) => t.toLocaleLowerCase('es').trim();
  const find = (part, line) => {
    const path = part.split(/\s+>\s+/).map(low);
    const name = path.pop();
    const hits = index.filter(({ f, anc }) => low(f.name) === name && inOrder(path, anc.map(low)));
    if (hits.length === 1) return hits[0].f;
    errors.push({ line, code: hits.length ? 'compoundRepeated' : 'compoundMissing', name: part });
    return null;
  };
  const out = [];
  for (const b of blocks) {
    const tree = parseCond(b.name.match(COMPOUND)[1]);
    if (tree.error) { errors.push({ line: b.line, code: tree.error }); continue; }
    // Cada rasgo se busca en la red; un grupo entre paréntesis queda como { group, kind, refs }.
    let ok = true;
    const resolve = (node) => node.items.map(it => {
      if (typeof it !== 'string') return { group: true, kind: it.kind, refs: resolve(it) };
      const f = find(it, b.line);
      if (!f) ok = false;
      return f;
    });
    const refs = resolve(tree);
    if (!ok) continue;
    // Dos opciones del mismo sistema no se eligen juntas: «y» entre ellas es una condición imposible.
    const same = (kind, list) => {
      const fs = list.filter(it => !it.group);
      if (kind === 'and') {
        const pair = fs.flatMap((a, i) => fs.slice(i + 1).map(b => [a, b])).find(([a, b]) => sysOf.get(a) === sysOf.get(b));
        if (pair) errors.push({ line: b.line, code: 'compoundSameSystem', name: pair[0].name, name2: pair[1].name });
      }
      list.filter(it => it.group).forEach(g => same(g.kind, g.refs));
    };
    same(tree.kind, refs);
    const systems = group(b.kids);
    if (!systems.length) { errors.push({ line: b.line, code: 'compoundEmpty' }); continue; }
    systems.forEach(s => walkSystem(s, errors));
    out.push({ kind: tree.kind, refs, systems, line: b.line });
  }
  return out;
}
// «3ra o (1ra y plural)» → { kind: 'or', items: ['3ra', { kind: 'and', items: ['1ra', 'plural'] }] }.
// Se admite un solo nivel de paréntesis dentro de la condición; en cada nivel, solo «y» o solo «o».
function parseCond(src) {
  const toks = [];
  for (const seg of src.split(/([()])/)) {
    if (seg === '(' || seg === ')') { toks.push(seg); continue; }
    (' ' + seg + ' ').split(SEP).forEach((t, i) => {
      if (i % 2) toks.push({ sep: t === 'y' || t === 'and' ? 'and' : 'or' });
      else if (t.trim()) toks.push(t.trim());
    });
  }
  let i = 0;
  const grp = (depth) => {
    const items = [], kinds = new Set();
    let want = true;
    while (i < toks.length && toks[i] !== ')') {
      const t = toks[i];
      if (want) {
        if (t === '(') {
          if (depth > 0) throw 'compoundParen';
          i++;
          const sub = grp(depth + 1);
          if (toks[i] !== ')') throw 'compoundParen';
          i++;
          items.push(sub);
        } else if (typeof t === 'string') { items.push(t); i++; }
        else throw 'compoundOne';
        want = false;
      } else {
        if (typeof t !== 'object' || !t.sep) throw 'compoundParen';
        kinds.add(t.sep); i++; want = true;
      }
    }
    if (kinds.size > 1) throw 'compoundMixed';
    if (items.length < 2) throw 'compoundOne';
    return { kind: [...kinds][0], items };
  };
  try {
    const tree = grp(0);
    if (i < toks.length) throw 'compoundParen';
    return tree;
  } catch (e) {
    if (typeof e === 'string') return { error: e };
    throw e;
  }
}
// ¿Aparecen los nombres de «path» en «anc», en ese orden (no necesariamente seguidos)?
function inOrder(path, anc) {
  let i = 0;
  for (const a of anc) if (i < path.length && a === path[i]) i++;
  return i === path.length;
}

// «rasgo (recursivo)»: el sistema que sale de ese rasgo es recursivo (como «[] (recursivo)» debajo de él).
function applyFeatureRecursion(feat, errors) {
  if (feat.recursive) {
    if (feat.systems.length === 1) feat.systems[0].recursive = feat.systems[0].recursive || feat.recursive;
    else errors.push({ line: feat.line, code: feat.systems.length ? 'recursiveMany' : 'recursiveLeaf' });
  }
  for (const sys of feat.systems) walkSystem(sys, errors);
}
function walkSystem(sys, errors) {
  for (const f of sys.features) applyFeatureRecursion(f, errors);
  for (const s of sys.systems) walkSystem(s, errors);
}
