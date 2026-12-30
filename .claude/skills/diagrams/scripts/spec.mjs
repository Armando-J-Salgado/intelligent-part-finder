// Lee la descripción de un diagrama y avisa de los errores antes de dibujar.

import { CARDINALITIES, DEFAULT_EDGE, EDGE_KINDS } from './edges.mjs';
import { findIcon } from './icons.mjs';
import { COLORS, CONTAINERS, SHAPES } from './shapes.mjs';

export const TYPES = { c4: 'DOWN', er: 'RIGHT', class: 'DOWN', usecase: 'RIGHT', flow: 'DOWN', aws: 'RIGHT' };
const DIRECTIONS = ['RIGHT', 'DOWN', 'LEFT', 'UP'];

export const walk = (nodes, visit) =>
  nodes.forEach(node => {
    visit(node);
    walk(node.children ?? [], visit);
  });

export function parseSpec(raw) {
  const problems = [];
  const check = (condition, message) => condition || problems.push(message);

  check(raw.type in TYPES, `type "${raw.type}" no existe. Opciones: ${Object.keys(TYPES).join(', ')}`);
  check(raw.title, 'falta title');
  check(raw.nodes?.length, 'falta nodes');
  check(!raw.direction || DIRECTIONS.includes(raw.direction), `direction debe ser ${DIRECTIONS.join(', ')}`);

  const ids = new Set();
  walk(raw.nodes ?? [], node => {
    const name = `nodo "${node.id}"`;
    check(node.id, `hay un nodo sin id (label: ${node.label})`);
    check(!ids.has(node.id), `${name}: id repetido`);
    ids.add(node.id);
    check(node.label, `${name}: falta label`);
    const isContainer = node.kind in CONTAINERS;
    check(isContainer || node.kind in SHAPES, `${name}: kind "${node.kind}" no existe. Figuras: ${Object.keys(SHAPES).join(', ')}. Contenedores: ${Object.keys(CONTAINERS).join(', ')}`);
    check(!isContainer || node.children?.length, `${name}: el contenedor necesita children`);
    check(isContainer || !node.children, `${name}: "${node.kind}" no puede tener children`);
    check(!node.color || COLORS.includes(node.color), `${name}: color debe ser ${COLORS.join(', ')}`);
    if (node.kind === 'icon') {
      try {
        findIcon(node.icon ?? '');
      } catch (error) {
        problems.push(`${name}: ${error.message}`);
      }
    }
  });

  const edges = (raw.edges ?? []).map(edge => ({ kind: DEFAULT_EDGE[raw.type] ?? 'arrow', ...edge }));
  for (const edge of edges) {
    const name = `línea ${edge.from} → ${edge.to}`;
    for (const end of [edge.from, edge.to]) check(ids.has(end), `${name}: no existe el nodo "${end}"`);
    check(edge.kind in EDGE_KINDS, `${name}: kind "${edge.kind}" no existe. Opciones: ${Object.keys(EDGE_KINDS).join(', ')}`);
    for (const card of [edge.fromCard, edge.toCard].filter(Boolean)) {
      check(CARDINALITIES.includes(card), `${name}: cardinalidad "${card}" no existe. Opciones: ${CARDINALITIES.join(', ')}`);
    }
  }

  if (problems.length) throw new Error(problems.map(p => `- ${p}`).join('\n'));
  return { ...raw, edges, direction: raw.direction ?? TYPES[raw.type] };
}
