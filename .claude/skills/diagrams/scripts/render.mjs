// Uso:
//   node render.mjs <diagrama.json> [más.json...]   genera .svg y .png al lado
//   node render.mjs --icons <texto>                 busca iconos de AWS

import { readFileSync, writeFileSync } from 'node:fs';

async function main([first, ...rest]) {
  if (!first) throw new Error('Indica al menos un archivo .json o --icons <texto>');
  if (first === '--icons') {
    const { searchIcons } = await import('./icons.mjs');
    console.log(searchIcons(rest.join(' ')).join('\n') || 'Sin resultados');
    return;
  }
  const { toPng, toSvg } = await import('./draw.mjs');
  for (const file of [first, ...rest]) {
    if (!file.endsWith('.json')) throw new Error(`${file}: se esperaba un archivo .json`);
    try {
      const svg = await toSvg(JSON.parse(readFileSync(file, 'utf8')));
      const target = file.slice(0, -'.json'.length);
      writeFileSync(`${target}.svg`, svg);
      writeFileSync(`${target}.png`, toPng(svg));
      console.log(`${target}.svg y .png`);
    } catch (error) {
      throw new Error(`${file}:\n${error.message}`);
    }
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
