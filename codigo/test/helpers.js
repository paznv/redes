import { readFileSync } from 'node:fs';
export const fixture = (f) => readFileSync(new URL('../fixtures/' + f, import.meta.url), 'utf8');
export const fixtureJSON = (f) => JSON.parse(fixture(f));
export function findFeature(f, name) {
  if (f.name === name) return f;
  for (const s of f.systems) { const r = findInSystem(s, name); if (r) return r; }
  return null;
}
function findInSystem(s, name) {
  for (const f of s.features) { const r = findFeature(f, name); if (r) return r; }
  for (const t of s.systems || []) { const r = findInSystem(t, name); if (r) return r; }
  return null;
}
export function allSystems(f, acc = []) {
  for (const s of f.systems) walkS(s, acc);
  return acc;
}
function walkS(s, acc) { acc.push(s); s.features.forEach(f => allSystems(f, acc)); (s.systems || []).forEach(t => walkS(t, acc)); }
