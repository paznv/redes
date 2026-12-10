// Avisos de licencia de los paquetes de terceros que esbuild mete en la app.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Nombres de paquete presentes en metafile.inputs, ordenados y sin repetir.
export function packagesIn(inputs) {
  const s = new Set();
  for (const f of Object.keys(inputs)) {
    const m = f.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
    if (m) s.add(m[1]);
  }
  return [...s].sort();
}

// [{name, version, license, text}] leyendo package.json y el archivo de licencia de cada paquete.
export function collectLicenses(names, root = 'node_modules') {
  return names.map(name => {
    const dir = path.join(root, name);
    const pk = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const file = readdirSync(dir).find(f => /^(licen[cs]e|copying)/i.test(f));
    if (!file) throw new Error(`Sin archivo de licencia: ${name}`);
    return { name, version: pk.version, license: pk.license, text: readFileSync(path.join(dir, file), 'utf8').trim() };
  });
}

export const licensesText = (libs) =>
  'Componentes de terceros incluidos en Redes / Third-party components included in Redes\n\n' +
  libs.map(l => `== ${l.name} ${l.version} (${l.license})\n\n${l.text}\n`).join('\n');
