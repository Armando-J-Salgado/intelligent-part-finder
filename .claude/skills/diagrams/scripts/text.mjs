// Medición y ajuste de texto. Usa los anchos de Arial/Helvetica para que las
// cajas calculadas aquí coincidan con lo que dibujan el navegador y el PNG.

export const FONT = "Arial, Helvetica, 'Liberation Sans', sans-serif";

const ASCII_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const DEFAULT_WIDTH = 600;
const BOLD_FACTOR = 1.08;

export function measure(text, size, bold = false) {
  const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let units = 0;
  for (const char of plain) {
    units += ASCII_WIDTHS[char.codePointAt(0) - 32] ?? DEFAULT_WIDTH;
  }
  return (units / 1000) * size * (bold ? BOLD_FACTOR : 1);
}

export function wrap(text, maxWidth, size, bold = false) {
  const lines = [];
  for (const paragraph of String(text ?? '').split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && measure(candidate, size, bold) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeXml = text => String(text).replace(/[&<>"]/g, c => ENTITIES[c]);

export function textLine(text, x, y, style = {}) {
  const { size = 12, bold, italic, color = '#1a1a1a', anchor = 'middle', underline } = style;
  const attributes = [
    `x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${color}" text-anchor="${anchor}"`,
    bold && 'font-weight="bold"',
    italic && 'font-style="italic"',
    underline && 'text-decoration="underline"',
  ];
  return `<text ${attributes.filter(Boolean).join(' ')}>${escapeXml(text)}</text>`;
}

// Un bloque es una lista de { text, size, bold, italic, color }, una por línea.
export const LINE_HEIGHT = 1.3;
export const blockHeight = lines => lines.reduce((sum, l) => sum + l.size * LINE_HEIGHT, 0);
export const blockWidth = lines =>
  Math.max(0, ...lines.map(l => measure(l.text, l.size, l.bold)));

export function centeredBlock(lines, centerX, centerY) {
  let top = centerY - blockHeight(lines) / 2;
  return lines
    .map(line => {
      const height = line.size * LINE_HEIGHT;
      const baseline = top + height / 2 + line.size * 0.35;
      top += height;
      return textLine(line.text, centerX, baseline, line);
    })
    .join('');
}
