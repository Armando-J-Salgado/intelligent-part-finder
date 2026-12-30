// Tipos de línea y terminaciones (flechas UML y pata de gallo).

import { escapeXml, measure, textLine } from './text.mjs';

// Cada terminación se dibuja apuntando hacia la derecha con la punta en (0,0).
const ENDS = {
  none: () => '',
  arrow: c => `<path d="M-11 -5L0 0L-11 5z" fill="${c}"/>`,
  open: c => `<path d="M-11 -6L0 0L-11 6" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  triangle: c => `<path d="M-15 -8L0 0L-15 8z" fill="#fff" stroke="${c}" stroke-width="1.5"/>`,
  diamond: c => `<path d="M-20 0L-10 -6L0 0L-10 6z" fill="#fff" stroke="${c}" stroke-width="1.5"/>`,
  'diamond-filled': c => `<path d="M-20 0L-10 -6L0 0L-10 6z" fill="${c}"/>`,
  one: c => `<path d="M-8 -6v12M-13 -6v12" stroke="${c}" stroke-width="1.5"/>`,
  'zero-one': c =>
    `<path d="M-7 -6v12" stroke="${c}" stroke-width="1.5"/><circle cx="-15" cy="0" r="4.5" fill="#fff" stroke="${c}" stroke-width="1.5"/>`,
  many: c => `<path d="M0 -7L-12 0L0 7" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  'one-many': c =>
    `<path d="M0 -7L-12 0L0 7M-15 -6v12" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  'zero-many': c =>
    `<path d="M0 -7L-12 0L0 7" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="-16.5" cy="0" r="4.5" fill="#fff" stroke="${c}" stroke-width="1.5"/>`,
};

export const CARDINALITIES = ['one', 'zero-one', 'many', 'one-many', 'zero-many'];

// layoutReversed: el destino (la clase padre) debe quedar antes que el origen.
export const EDGE_KINDS = {
  arrow: { end: 'arrow' },
  async: { end: 'open', dashed: true },
  line: {},
  relation: {},
  include: { end: 'open', dashed: true, label: '«include»' },
  extend: { end: 'open', dashed: true, label: '«extend»' },
  dependency: { end: 'open', dashed: true },
  generalization: { end: 'triangle', layoutReversed: true },
  realization: { end: 'triangle', dashed: true, layoutReversed: true },
  aggregation: { start: 'diamond' },
  composition: { start: 'diamond-filled' },
};

export const DEFAULT_EDGE = { er: 'relation', usecase: 'line' };
export const LABEL = { size: 11, lineHeight: 15 };

export const edgeLabelLines = edge => {
  const fixed = EDGE_KINDS[edge.kind].label;
  return [fixed, ...(edge.label ? edge.label.split('\n') : [])].filter(Boolean);
};

export const edgeLabelSize = labelLines => ({
  width: Math.max(...labelLines.map(l => measure(l, LABEL.size))) + 8,
  height: labelLines.length * LABEL.lineHeight + 2,
});

function roundedPath(points, radius = 7) {
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [before, corner, after] = [points[i - 1], points[i], points[i + 1]];
    const toward = (from, to) => {
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const step = Math.min(radius, length / 2) / length;
      return `${from.x + (to.x - from.x) * step} ${from.y + (to.y - from.y) * step}`;
    };
    d += `L${toward(corner, before)}Q${corner.x} ${corner.y} ${toward(corner, after)}`;
  }
  const last = points.at(-1);
  return `${d}L${last.x} ${last.y}`;
}

function drawEnd(name, tip, previous, color) {
  const angle = (Math.atan2(tip.y - previous.y, tip.x - previous.x) * 180) / Math.PI;
  return `<g transform="translate(${tip.x} ${tip.y}) rotate(${angle})">${ENDS[name](color)}</g>`;
}

// Devuelve la línea y el rótulo por separado: los rótulos van encima de todo.
export function drawEdge(edge, points, label) {
  const style = EDGE_KINDS[edge.kind];
  const color = edge.color ?? '#3b4550';
  const line = [
    `<path d="${roundedPath(points)}" fill="none" stroke="${color}" stroke-width="1.5" ${style.dashed ? 'stroke-dasharray="6 4"' : ''}/>`,
    drawEnd(edge.toCard ?? style.end ?? 'none', points.at(-1), points.at(-2), color),
    drawEnd(edge.fromCard ?? style.start ?? 'none', points[0], points[1], color),
  ].join('');

  let text = '';
  if (label) {
    text = `<rect x="${label.x}" y="${label.y}" width="${label.width}" height="${label.height}" fill="#fff" opacity="0.88"/>`;
    text += edgeLabelLines(edge)
      .map((value, i) =>
        textLine(value, label.x + label.width / 2, label.y + 12 + i * LABEL.lineHeight, { size: LABEL.size, color: '#333' }),
      )
      .join('');
  }
  return { line: `<g><title>${escapeXml(`${edge.from} → ${edge.to}`)}</title>${line}</g>`, text };
}
