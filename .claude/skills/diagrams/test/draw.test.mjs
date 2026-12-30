import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { toPng, toSvg } from '../scripts/draw.mjs';
import { findIcon } from '../scripts/icons.mjs';

const examples = new URL('../examples/', import.meta.url);
const flow = (nodes, edges = []) => ({ type: 'flow', title: 'Prueba', nodes, edges });

for (const file of readdirSync(examples).filter(name => name.endsWith('.json'))) {
  test(`el ejemplo ${file} produce SVG y PNG`, async () => {
    const svg = await toSvg(JSON.parse(readFileSync(new URL(file, examples), 'utf8')));
    assert.match(svg, /^<svg [^>]*width="\d+" height="\d+"/);
    assert.doesNotMatch(svg, /NaN|undefined/);
    assert.equal(toPng(svg).subarray(1, 4).toString(), 'PNG');
  });
}

test('informa todos los errores de la descripción a la vez', async () => {
  const broken = flow(
    [{ id: 'a', kind: 'proceso', label: 'A' }, { id: 'a', kind: 'process' }],
    [{ from: 'a', to: 'z' }],
  );
  await assert.rejects(toSvg(broken), error => {
    assert.match(error.message, /kind "proceso" no existe/);
    assert.match(error.message, /id repetido/);
    assert.match(error.message, /falta label/);
    assert.match(error.message, /no existe el nodo "z"/);
    return true;
  });
});

test('escapa los caracteres especiales de los rótulos', async () => {
  const svg = await toSvg(flow([{ id: 'a', kind: 'process', label: 'A < B & C' }]));
  assert.match(svg, /A &lt; B &amp; C/);
});

test('encuentra iconos sin el prefijo del proveedor y sugiere parecidos', () => {
  assert.equal(findIcon('Lambda').name, 'AWSLambda');
  assert.equal(findIcon('api gateway').name, 'AmazonAPIGateway');
  assert.throws(() => findIcon('Internet Gate'), /Parecidos: .*InternetGateway/);
});
