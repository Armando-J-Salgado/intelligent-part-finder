// Convierte una descripción de diagrama en SVG y PNG.

import { Resvg } from '@resvg/resvg-js';
import ELK from 'elkjs/lib/elk.bundled.js';

import { EDGE_KINDS, drawEdge, edgeLabelLines, edgeLabelSize } from './edges.mjs';
import { BAND_HEIGHT, CONTAINERS, SHAPES, containerTitleWidth, drawContainer } from './shapes.mjs';
import { parseSpec } from './spec.mjs';
import { escapeXml, measure, textLine } from './text.mjs';

const MARGIN = 30;
const TITLE_HEIGHT = 44;
const PNG_SCALE = 2;

const LAYOUT = {
  'elk.algorithm': 'layered',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.json.shapeCoords': 'ROOT',
  'elk.json.edgeCoords': 'ROOT',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
  'elk.layered.cycleBreaking.strategy': 'MODEL_ORDER',
  'elk.padding': '[top=0,left=0,bottom=0,right=0]',
};
const SPACING = {
  'elk.spacing.nodeNode': '45',
  'elk.spacing.edgeNode': '25',
  'elk.spacing.edgeEdge': '18',
  'elk.spacing.edgeLabel': '4',
  'elk.layered.spacing.nodeNodeBetweenLayers': '45',
  'elk.layered.spacing.edgeNodeBetweenLayers': '28',
  'elk.layered.spacing.edgeEdgeBetweenLayers': '18',
};

// En vertical, ELK gira el dibujo pero no el tamaño mínimo: se le entrega ya girado.
const minimumSize = (width, height, direction) =>
  ['DOWN', 'UP'].includes(direction) ? `(${height},${width})` : `(${width},${height})`;

function toLayoutNode(node, direction) {
  if (!(node.kind in CONTAINERS)) {
    const { w, h } = SHAPES[node.kind].size(node);
    return { id: node.id, width: w, height: h, spec: node };
  }
  const isTitleBelow = CONTAINERS[node.kind].title === 'bottom';
  return {
    id: node.id,
    spec: node,
    layoutOptions: {
      ...SPACING,
      'elk.padding': isTitleBelow
        ? '[top=28,left=28,bottom=44,right=28]'
        : '[top=48,left=28,bottom=28,right=28]',
      'elk.nodeSize.constraints': 'MINIMUM_SIZE',
      'elk.nodeSize.minimum': minimumSize(containerTitleWidth(node), 80, direction),
    },
    children: node.children.map(child => toLayoutNode(child, direction)),
  };
}

// Una línea invertida coloca su destino antes que su origen: herencia y retornos.
const isReversed = edge => EDGE_KINDS[edge.kind].layoutReversed || edge.back === true;

function toLayoutEdge(edge, index) {
  const labelLines = edgeLabelLines(edge);
  const ends = [edge.from, edge.to];
  if (isReversed(edge)) ends.reverse();
  return {
    id: `edge-${index}`,
    sources: [ends[0]],
    targets: [ends[1]],
    labels: labelLines.length ? [{ text: labelLines.join(' '), ...edgeLabelSize(labelLines) }] : [],
  };
}

const bounds = node => ({ x: node.x, y: node.y, w: node.width, h: node.height });

// Tramos [desde, hasta] que las líneas visibles ocupan en la franja superior de un carril.
function bandCrossings(b, layoutEdges, edges) {
  const found = [];
  layoutEdges.forEach(({ sections: [section] }, index) => {
    if (edges[index].color === 'none') return;
    const points = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint];
    points.slice(1).forEach((end, i) => {
      const start = points[i];
      const isInBand = Math.max(start.y, end.y) > b.y && Math.min(start.y, end.y) < b.y + BAND_HEIGHT;
      if (isInBand) found.push([Math.min(start.x, end.x), Math.max(start.x, end.x)]);
    });
  });
  return found;
}

function drawNodes(nodes, layoutEdges, edges) {
  let containers = '';
  let shapes = '';
  for (const node of nodes) {
    if (node.spec.kind in CONTAINERS) {
      const inner = drawNodes(node.children, layoutEdges, edges);
      const b = bounds(node);
      containers += drawContainer(node.spec, b, bandCrossings(b, layoutEdges, edges)) + inner.containers;
      shapes += inner.shapes;
    } else {
      shapes += `<g>${SHAPES[node.spec.kind].draw(node.spec, bounds(node))}</g>`;
    }
  }
  return { containers, shapes };
}

function reachableShapes(nodes, found = new Map()) {
  for (const node of nodes) {
    const reach = SHAPES[node.spec.kind]?.reach;
    if (reach) found.set(node.id, point => reach(bounds(node), point));
    reachableShapes(node.children ?? [], found);
  }
  return found;
}

function drawEdges(layoutEdges, edges, shapes) {
  let lines = '';
  let labels = '';
  layoutEdges.forEach((layoutEdge, index) => {
    const edge = edges[index];
    const [section] = layoutEdge.sections;
    const points = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint];
    if (isReversed(edge)) points.reverse();
    points[0] = shapes.get(edge.from)?.(points[0]) ?? points[0];
    points[points.length - 1] = shapes.get(edge.to)?.(points.at(-1)) ?? points.at(-1);
    const drawn = drawEdge(edge, points, layoutEdge.labels?.[0]);
    lines += drawn.line;
    labels += drawn.text;
  });
  return { lines, labels };
}

export async function toSvg(raw) {
  const spec = parseSpec(raw);
  const layout = await new ELK().layout({
    id: 'root',
    layoutOptions: { ...LAYOUT, ...SPACING, 'elk.direction': spec.direction },
    children: spec.nodes.map(node => toLayoutNode(node, spec.direction)),
    edges: spec.edges.map(toLayoutEdge),
  });

  const { containers, shapes } = drawNodes(layout.children, layout.edges, spec.edges);
  const { lines, labels } = drawEdges(layout.edges, spec.edges, reachableShapes(layout.children));
  const width = Math.ceil(Math.max(layout.width, measure(spec.title, 18, true)) + MARGIN * 2);
  const height = Math.ceil(layout.height + MARGIN * 2 + TITLE_HEIGHT);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<title>${escapeXml(spec.title)}</title>`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    textLine(spec.title, MARGIN, MARGIN + 14, { size: 18, bold: true, anchor: 'start' }),
    `<g transform="translate(${MARGIN} ${MARGIN + TITLE_HEIGHT})">`,
    containers, lines, shapes, labels,
    '</g></svg>\n',
  ].join('');
}

export const toPng = svg =>
  new Resvg(svg, {
    fitTo: { mode: 'zoom', value: PNG_SCALE },
    font: { loadSystemFonts: true, defaultFontFamily: 'Arial' },
  })
    .render()
    .asPng();
