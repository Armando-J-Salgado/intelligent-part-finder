import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { toPng, toSvg } from '../scripts/draw.mjs';
import { findIcon } from '../scripts/icons.mjs';
import { freeTitleX } from '../scripts/shapes.mjs';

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

test('un sistema externo es un rectángulo con «system» encima del nombre', async () => {
  const svg = await toSvg({
    type: 'usecase',
    title: 'Prueba',
    nodes: [{ id: 'mail', kind: 'external', label: 'Email server' }],
  });
  const textTop = value => Number(svg.match(new RegExp(`<text x="[^"]+" y="([^"]+)"[^>]*>${value}</text>`))?.[1]);

  assert.ok(textTop('«system»') < textTop('Email server'), 'el estereotipo va encima del nombre');
  assert.match(svg, /<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" fill="#f5f5f5"/);
  assert.doesNotMatch(svg, /<circle|<ellipse/);
});

const boundary = (kind, label) => ({
  type: 'c4',
  title: 'Prueba',
  nodes: [{ id: 'box', kind, label, children: [{ id: 'a', kind: 'component', label: 'Component A' }] }],
});

// Posición vertical de una línea de texto y de la caja del límite que la contiene.
const titleAndBox = (svg, title) => ({
  text: Number(svg.match(new RegExp(`<text x="[^"]+" y="([^"]+)"[^>]*>${title}</text>`))?.[1]),
  box: svg.match(/<rect x="[^"]+" y="([^"]+)" width="[^"]+" height="([^"]+)" fill="none"/).slice(1).map(Number),
});

test('el rótulo de un límite respeta los saltos de línea', async () => {
  const svg = await toSvg(boundary('boundary', 'Feature:\nsources'));
  const first = titleAndBox(svg, 'Feature:');
  const second = titleAndBox(svg, 'sources');
  const [top, height] = first.box;

  assert.ok(first.text < second.text, 'la segunda línea va debajo');
  assert.ok(second.text <= top + height, 'el rótulo queda dentro del límite');
});

test('boundary-top pone el rótulo arriba del límite', async () => {
  const svg = await toSvg(boundary('boundary-top', 'Feature:\nimport'));
  const { text, box } = titleAndBox(svg, 'import');
  const [top, height] = box;

  assert.ok(text < top + height / 2);
});

for (const direction of ['DOWN', 'RIGHT']) {
  test(`un carril con dirección ${direction} deja lugar a su título sin crecer de alto`, async () => {
    const svg = await toSvg({
      ...flow([
        {
          id: 'lane',
          kind: 'lane',
          label: 'Un carril con un título bastante más largo que su contenido',
          children: [{ id: 'a', kind: 'process', label: 'A' }],
        },
      ]),
      direction,
    });
    const [, width, height] = svg.match(/<rect [^>]*width="([\d.]+)" height="([\d.]+)"[^>]*fill="#f7faff"/);
    assert.ok(Number(width) > 380, `ancho ${width}`);
    assert.ok(Number(height) < 160, `alto ${height}`);
  });
}

test('el título de un carril se corre al primer hueco sin líneas', () => {
  const lane = { x: 0, w: 300 };
  assert.equal(freeTitleX(lane, 100, []), 12);
  assert.equal(freeTitleX(lane, 100, [[200, 200]]), 12);
  assert.equal(freeTitleX(lane, 100, [[50, 50]]), 58);
  assert.equal(freeTitleX(lane, 100, [[160, 160], [50, 50]]), 168);
  assert.equal(freeTitleX(lane, 250, [[150, 150]]), 12, 'sin hueco se queda en su lugar');
});
