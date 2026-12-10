// Analizador de la sintaxis de redes (spec §5).
// Basado en parseTree de Instancias: un elemento por línea, dos espacios por nivel.

const HEADER = /^\[(.*)\]$/;
const REAL = /^(?:↘|>)\s*(.*)$/;
const EXAMPLE = /^ej\.\s+(.*)$/i;
const MARK = /\s\^([IT])$/i;
const COLON_GLOSS = /^([^:]+?)\s*:\s+(.+)$/;
const RECUR = /\s*\((recursivo|recursive)\)$/i;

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
    const k = text.indexOf(' | ');
    if (k >= 0) { node.gloss = text.slice(k + 3).trim(); name = text.slice(0, k).trim(); }
    else if (!HEADER.test(text)) {
      const c = text.match(COLON_GLOSS);
      if (c) { name = c[1].trim(); node.gloss = c[2].trim(); }
    }
    const mk = name.match(MARK);
    if (mk) { node.mark = mk[1].toUpperCase(); name = name.replace(MARK, '').trim(); }
    const rc = name.match(RECUR);
    node.recursive = null;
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

export function parseNetwork(src, opts = {}) {
  const errors = [];
  const roots = rawTree(src, errors);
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
  return { root, errors };
}
