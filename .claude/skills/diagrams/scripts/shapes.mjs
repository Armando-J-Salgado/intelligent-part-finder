// Catálogo de figuras. Cada figura sabe medirse (size) y dibujarse (draw).
// Los contenedores solo se dibujan: su tamaño lo decide la distribución.

import { iconImage } from './icons.mjs';
import { blockHeight, blockWidth, centeredBlock, measure, textLine, wrap } from './text.mjs';

const INK = '#1a1a1a';
const PALETTE = {
  blue: ['#dae8fc', '#6c8ebf'],
  green: ['#d5e8d4', '#82b366'],
  yellow: ['#fff2cc', '#d6b656'],
  red: ['#f8cecc', '#b85450'],
  purple: ['#e1d5e7', '#9673a6'],
  orange: ['#ffe6cc', '#d79b00'],
  gray: ['#f5f5f5', '#666666'],
  white: ['#ffffff', '#333333'],
};
export const COLORS = Object.keys(PALETTE);

const lines = (text, width, style) =>
  wrap(text, width, style.size, style.bold).map(value => ({ ...style, text: value }));

const rect = (b, fill, stroke, extra = '') =>
  `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${extra}/>`;

const center = b => [b.x + b.w / 2, b.y + b.h / 2];

// Las líneas llegan al borde del rectángulo que rodea la figura. En rombos y
// elipses hay que prolongarlas hasta el contorno real: outlineAt(t) da la
// fracción de medio lado que falta, con t entre 0 (centro) y 1 (esquina).
const reachOutline = outlineAt => (b, point) => {
  const dx = point.x - (b.x + b.w / 2);
  const dy = point.y - (b.y + b.h / 2);
  const isOnTopOrBottom = Math.abs(Math.abs(dy) - b.h / 2) < 1;
  return isOnTopOrBottom
    ? { x: point.x, y: point.y - Math.sign(dy) * outlineAt(Math.abs(dx) / (b.w / 2)) * (b.h / 2) }
    : { x: point.x - Math.sign(dx) * outlineAt(Math.abs(dy) / (b.h / 2)) * (b.w / 2), y: point.y };
};
const reachDiamond = reachOutline(t => t);
const reachEllipse = reachOutline(t => 1 - Math.sqrt(Math.max(0, 1 - t * t)));

// --- Figuras simples con un rótulo centrado -------------------------------

function labeled(outline, defaults) {
  const { color, padX = 20, padY = 14, minW = 120, minH = 50, scale = 1, wrapAt = 170 } = defaults;
  const stereotype = defaults.stereotype ? [{ text: `«${defaults.stereotype}»`, size: 11, color: '#555' }] : [];
  const label = node => [...stereotype, ...lines(node.label, wrapAt, { size: 13, color: INK })];
  return {
    reach: defaults.reach,
    size: node => ({
      w: Math.max(minW, blockWidth(label(node)) * scale + padX * 2),
      h: Math.max(minH, blockHeight(label(node)) * scale + padY * 2),
    }),
    draw: (node, b) => {
      const [fill, stroke] = PALETTE[node.color ?? color];
      const [cx, cy] = center(b);
      return outline(b, fill, stroke) + centeredBlock(label(node), cx, cy + (defaults.shift ?? 0));
    },
  };
}

const path = (d, fill, stroke) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`;

const cylinder = ({ x, y, w, h }, fill, stroke, ry = 9) =>
  path(`M${x} ${y + ry}a${w / 2} ${ry} 0 0 1 ${w} 0v${h - 2 * ry}a${w / 2} ${ry} 0 0 1 ${-w} 0z`, fill, stroke) +
  path(`M${x} ${y + ry}a${w / 2} ${ry} 0 0 0 ${w} 0`, 'none', stroke);

const outlines = {
  box: (b, f, s) => rect(b, f, s),
  process: (b, f, s) => rect(b, f, s, 'rx="6"'),
  terminal: (b, f, s) => rect(b, f, s, `rx="${b.h / 2}"`),
  decision: ({ x, y, w, h }, f, s) =>
    path(`M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}z`, f, s),
  io: ({ x, y, w, h }, f, s) =>
    path(`M${x + 16} ${y}H${x + w}L${x + w - 16} ${y + h}H${x}z`, f, s),
  document: ({ x, y, w, h }, f, s) =>
    path(
      `M${x} ${y}H${x + w}V${y + h - 8}Q${x + w * 0.75} ${y + h - 20} ${x + w / 2} ${y + h - 8}T${x} ${y + h - 8}z`,
      f,
      s,
    ),
  subprocess: (b, f, s) =>
    rect(b, f, s) +
    path(`M${b.x + 9} ${b.y}v${b.h}M${b.x + b.w - 9} ${b.y}v${b.h}`, 'none', s),
  datastore: cylinder,
  ellipse: (b, f, s) => {
    const [cx, cy] = center(b);
    return `<ellipse cx="${cx}" cy="${cy}" rx="${b.w / 2}" ry="${b.h / 2}" fill="${f}" stroke="${s}" stroke-width="1.5"/>`;
  },
};

// --- Figuras con dibujo y rótulo debajo ------------------------------------

function captioned(drawingSize, drawing) {
  const caption = node => [
    ...lines(node.label, 130, { size: 12, color: INK }),
    ...lines(node.description, 130, { size: 10, color: '#5a6570' }),
  ];
  return {
    size: node => ({
      w: Math.max(drawingSize.w, blockWidth(caption(node))) + 12,
      h: drawingSize.h + 6 + blockHeight(caption(node)),
    }),
    draw: (node, b) => {
      const text = caption(node);
      const middle = b.x + b.w / 2;
      return (
        drawing(node, middle - drawingSize.w / 2, b.y) +
        centeredBlock(text, middle, b.y + drawingSize.h + 6 + blockHeight(text) / 2)
      );
    },
  };
}

const stickFigure = (_, x, y) =>
  `<g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"><circle cx="${x + 18}" cy="${y + 10}" r="9" fill="#fff"/><path d="M${x + 18} ${y + 19}v22M${x + 2} ${y + 27}h32M${x + 18} ${y + 41}l-13 19M${x + 18} ${y + 41}l13 19"/></g>`;

// --- Tablas: entidades y clases --------------------------------------------

const ROW = 22;
const HEAD = 30;

const entityRows = node =>
  (node.fields ?? []).map(field => ({
    key: [].concat(field.key ?? []).join(', '),
    name: field.name,
    type: field.type ?? '',
  }));

const entityColumns = rows => {
  const widest = (column, bold) =>
    Math.max(0, ...rows.map(row => measure(row[column], 12, bold)));
  return { key: Math.max(26, widest('key', true) + 16), name: widest('name', true) + 24, type: widest('type') + 14 };
};

const entity = {
  size: node => {
    const rows = entityRows(node);
    const columns = entityColumns(rows);
    return {
      w: Math.max(150, columns.key + columns.name + columns.type, measure(node.label, 13, true) + 30),
      h: HEAD + rows.length * ROW,
    };
  },
  draw: (node, b) => {
    const [fill, stroke] = PALETTE[node.color ?? 'blue'];
    const rows = entityRows(node);
    const columns = entityColumns(rows);
    let out = rect(b, '#ffffff', stroke) + rect({ ...b, h: HEAD }, fill, stroke);
    out += textLine(node.label, b.x + b.w / 2, b.y + 20, { size: 13, bold: true });
    if (rows.length) out += path(`M${b.x + columns.key} ${b.y + HEAD}V${b.y + b.h}`, 'none', stroke);
    rows.forEach((row, i) => {
      const top = b.y + HEAD + i * ROW;
      const baseline = top + 15;
      const isPrimary = row.key.includes('PK');
      if (i) out += `<path d="M${b.x} ${top}h${b.w}" stroke="${stroke}" stroke-width="0.6" opacity="0.6"/>`;
      out += textLine(row.key, b.x + columns.key / 2, baseline, { size: 11, bold: true, color: '#555' });
      out += textLine(row.name, b.x + columns.key + 8, baseline, { anchor: 'start', bold: isPrimary, underline: isPrimary });
      out += textLine(row.type, b.x + b.w - 8, baseline, { anchor: 'end', color: '#666' });
    });
    return out;
  },
};

const STEREOTYPES = { interface: '«interface»', abstract: '«abstract»', enum: '«enumeration»' };

const classHead = node => {
  const stereotype = node.stereotype ? `«${node.stereotype}»` : STEREOTYPES[node.kind];
  return [
    ...(stereotype ? [{ text: stereotype, size: 11, color: '#555' }] : []),
    { text: node.label, size: 13, bold: true, italic: node.kind === 'abstract', color: INK },
  ];
};

const umlClass = {
  size: node => {
    const members = [...(node.attributes ?? []), ...(node.methods ?? [])];
    return {
      w: Math.max(140, blockWidth(classHead(node)) + 30, ...members.map(m => measure(m, 12) + 20)),
      h:
        blockHeight(classHead(node)) + 14 +
        [node.attributes, node.methods].reduce((sum, list) => sum + Math.max(12, (list?.length ?? 0) * 18 + 8), 0),
    };
  },
  draw: (node, b) => {
    const [fill, stroke] = PALETTE[node.color ?? (node.kind === 'interface' ? 'purple' : 'yellow')];
    const head = classHead(node);
    const headHeight = blockHeight(head) + 14;
    let out = rect(b, '#ffffff', stroke) + rect({ ...b, h: headHeight }, fill, stroke);
    out += centeredBlock(head, b.x + b.w / 2, b.y + headHeight / 2);
    let top = b.y + headHeight;
    [node.attributes, node.methods].forEach((list, section) => {
      if (section) out += path(`M${b.x} ${top}h${b.w}`, 'none', stroke);
      (list ?? []).forEach((member, i) => {
        out += textLine(member, b.x + 9, top + 18 + i * 18, { anchor: 'start' });
      });
      top += Math.max(12, (list?.length ?? 0) * 18 + 8);
    });
    return out;
  },
};

// --- C4 ---------------------------------------------------------------------

function c4(typeName, fill, ink, outline = 'box') {
  const PERSON_HEAD = 34;
  const head = outline === 'person' ? PERSON_HEAD : outline === 'cylinder' ? 14 : 0;
  const text = node => [
    ...lines(node.label, 190, { size: 14, bold: true, color: ink }),
    ...lines(`[${typeName}${node.tech ? `: ${node.tech}` : ''}]`, 190, { size: 10, color: ink }),
    ...(node.description ? [{ text: '', size: 6 }] : []),
    ...lines(node.description, 190, { size: 11, color: ink }),
  ];
  return {
    size: node => ({
      w: Math.max(190, blockWidth(text(node)) + 32),
      h: Math.max(84, blockHeight(text(node)) + 28) + head,
    }),
    draw: (node, b) => {
      const background = node.external ? '#8a8a8a' : fill;
      const color = node.external ? '#ffffff' : ink;
      const border = 'rgba(0,0,0,0.35)';
      const body = { ...b, y: b.y + (outline === 'person' ? PERSON_HEAD : 0), h: b.h - (outline === 'person' ? PERSON_HEAD : 0) };
      let shape = rect(body, background, border, `rx="${outline === 'person' ? 22 : 4}"`);
      if (outline === 'cylinder') shape = cylinder(body, background, border, 11);
      if (outline === 'person') {
        shape = `<circle cx="${b.x + b.w / 2}" cy="${b.y + 22}" r="21" fill="${background}" stroke="${border}" stroke-width="1.5"/>${shape}`;
      }
      const [cx, cy] = center(body);
      return shape + centeredBlock(text(node).map(l => ({ ...l, color })), cx, cy + (outline === 'cylinder' ? 7 : 0));
    },
  };
}

// --- Catálogo ----------------------------------------------------------------

export const SHAPES = {
  // Flujo y procesos
  start: labeled(outlines.terminal, { color: 'green', minW: 90, minH: 40, padY: 10 }),
  end: labeled(outlines.terminal, { color: 'red', minW: 90, minH: 40, padY: 10 }),
  process: labeled(outlines.process, { color: 'blue' }),
  subprocess: labeled(outlines.subprocess, { color: 'blue' }),
  decision: labeled(outlines.decision, { color: 'yellow', scale: 1.55, padX: 16, padY: 14, wrapAt: 110, reach: reachDiamond }),
  io: labeled(outlines.io, { color: 'purple', padX: 28 }),
  document: labeled(outlines.document, { color: 'gray', padY: 18, shift: -6 }),
  datastore: labeled(outlines.datastore, { color: 'orange', padY: 20, shift: 6 }),
  // Casos de uso
  actor: captioned({ w: 36, h: 62 }, stickFigure),
  external: labeled(outlines.box, { color: 'gray', minW: 130, stereotype: 'system' }),
  usecase: labeled(outlines.ellipse, { color: 'blue', scale: 1.25, padX: 18, padY: 13, wrapAt: 140, reach: reachEllipse }),
  // Entidad relación y clases (C4 nivel código)
  entity,
  class: umlClass,
  abstract: umlClass,
  interface: umlClass,
  enum: umlClass,
  // C4
  person: c4('Person', '#08427b', '#ffffff', 'person'),
  system: c4('Software system', '#1168bd', '#ffffff'),
  container: c4('Container', '#438dd5', '#ffffff'),
  database: c4('Container', '#438dd5', '#ffffff', 'cylinder'),
  component: c4('Component', '#85bbf0', '#0b2a4a'),
  // Nube
  icon: captioned({ w: 52, h: 52 }, (node, x, y) => iconImage(node.icon, x, y, 52)),
};

const group = (stroke, options = {}) => ({ stroke, fill: 'none', ink: stroke, ...options });

export const CONTAINERS = {
  // UML y C4
  lane: group('#6c8ebf', { fill: '#f7faff', ink: INK, title: 'band' }),
  boundary: group('#444444', { ink: '#444444', dashed: true, title: 'bottom' }),
  // Para límites por cuyo borde inferior salen líneas que taparían el rótulo.
  'boundary-top': group('#444444', { ink: '#444444', dashed: true, title: 'top' }),
  subject: group('#333333', { fill: '#fcfcfc', ink: INK, title: 'center' }),
  // Grupos oficiales de AWS
  'aws-cloud': group('#232f3e', { icon: 'AWSCloudlogo' }),
  'aws-account': group('#e7157b', { icon: 'AWSAccount' }),
  region: group('#00a4a6', { icon: 'Region', dashed: true }),
  az: group('#00a4a6', { dashed: true, title: 'center' }),
  vpc: group('#8c4fff', { icon: 'VirtualprivatecloudVPC' }),
  'public-subnet': group('#7aa116', { icon: 'Publicsubnet', fill: '#f2f6e8' }),
  'private-subnet': group('#00a4a6', { icon: 'Privatesubnet', fill: '#e6f6f7' }),
  'security-group': group('#dd344c', { title: 'center' }),
  'auto-scaling': group('#ed7100', { icon: 'AutoScalinggroup', dashed: true, title: 'center' }),
  datacenter: group('#7d8998', { icon: 'Corporatedatacenter' }),
  group: group('#7d8998', { dashed: true, title: 'center' }),
};

const TITLE_LINE = 16;
const titleRows = node => (node.tech ? `${node.label} [${node.tech}]` : node.label).split('\n');

const TITLE_MARGIN = 12;
const TITLE_GAP = 8;
export const BAND_HEIGHT = 28;

// Primer lugar de la franja donde cabe el título sin que lo cruce una línea.
// crossings son los tramos [desde, hasta] que ocupan las líneas en esa franja.
export function freeTitleX(b, width, crossings) {
  const start = b.x + TITLE_MARGIN;
  const fits = x =>
    x + width <= b.x + b.w - TITLE_GAP &&
    crossings.every(([from, to]) => to <= x - TITLE_GAP || from >= x + width + TITLE_GAP);
  const candidates = [start, ...crossings.map(([, to]) => to + TITLE_GAP).filter(x => x > start)];
  return candidates.sort((one, other) => one - other).find(fits) ?? start;
}

export function drawContainer(node, b, crossings = []) {
  const style = CONTAINERS[node.kind];
  const dash = style.dashed ? 'stroke-dasharray="7 4"' : '';
  const label = node.tech ? `${node.label} [${node.tech}]` : node.label;
  const text = { size: 13, bold: true, color: style.ink };
  let out = rect(b, style.fill, style.stroke, dash);
  if (style.title === 'band') {
    const x = freeTitleX(b, measure(label, text.size, true), crossings);
    out += rect({ ...b, h: BAND_HEIGHT }, '#dae8fc', style.stroke) + textLine(label, x, b.y + 19, { ...text, anchor: 'start' });
  } else if (style.title === 'bottom' || style.title === 'top') {
    const rows = titleRows(node);
    const first = style.title === 'top' ? b.y + 19 : b.y + b.h - 12 - (rows.length - 1) * TITLE_LINE;
    out += rows.map((row, i) => textLine(row, b.x + 12, first + i * TITLE_LINE, { ...text, anchor: 'start' })).join('');
  } else if (style.title === 'center') {
    out += textLine(label, b.x + b.w / 2, b.y + 20, text);
  } else {
    out += textLine(label, b.x + 36, b.y + 19, { ...text, anchor: 'start' });
  }
  if (style.icon) out += iconImage(style.icon, b.x, b.y, 28);
  return out;
}

export const containerTitleWidth = node =>
  Math.max(...titleRows(node).map(row => measure(row, 13, true))) + 60;
