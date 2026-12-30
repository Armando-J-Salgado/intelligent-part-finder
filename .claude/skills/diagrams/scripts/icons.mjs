// Acceso a los iconos oficiales de AWS incluidos en el paquete aws-icons.

import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const root = join(
  dirname(createRequire(import.meta.url).resolve('aws-icons/package.json')),
  'icons',
);
const FOLDERS = ['architecture-service', 'resource', 'category', 'architecture-group'];

const normalize = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');

let index;
function iconIndex() {
  index ??= FOLDERS.flatMap(folder =>
    readdirSync(join(root, folder)).map(file => {
      const name = file.replace(/\.svg$/, '');
      return { name, key: normalize(name), path: join(root, folder, file) };
    }),
  );
  return index;
}

export function searchIcons(term) {
  const key = normalize(term);
  return iconIndex()
    .filter(icon => icon.key.includes(key))
    .map(icon => icon.name);
}

export function findIcon(name) {
  const key = normalize(name);
  const wanted = [key, `amazon${key}`, `aws${key}`];
  const match = iconIndex().find(icon => wanted.includes(icon.key));
  if (match) return match;
  const similar = searchIcons(name).slice(0, 8);
  const hint = similar.length
    ? `Parecidos: ${similar.join(', ')}`
    : 'Búscalo con: node scripts/render.mjs --icons <texto>';
  throw new Error(`No existe el icono de AWS "${name}". ${hint}`);
}

export function iconImage(name, x, y, size) {
  const data = readFileSync(findIcon(name).path).toString('base64');
  return `<image x="${x}" y="${y}" width="${size}" height="${size}" href="data:image/svg+xml;base64,${data}"/>`;
}
