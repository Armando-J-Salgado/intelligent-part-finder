import { expect, test } from 'claude-code/testing'

import { describe } from './actions'
import { parseQuestions, parseTasks } from './documents'

const LEDGER = `# Tablero

| Tarea | Estado | Responsable |
| --- | --- | --- |
| Crear el registro de usuarios | En progreso | coder |
| Diseñar el catálogo | Terminado | orchestrator |
| Probar el inicio de sesión | Pendiente | reviewer |
`

const HANDOFF = `# Traspaso

## Preguntas abiertas

- [ ] ¿Qué modelo de IA usaremos
  para identificar fotografías?
- [x] ¿Repositorio público?

## Siguientes pasos

- [ ] Esto no es una pregunta
`

const PANEL = {
  plugin: 'console-panels',
  component: 'Pane',
  requestId: 'console-panels',
  surface: 'terminal',
  props: {
    title: 'Trabajo de Claude',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

test('lee las tareas y su estado del tablero', () => {
  expect(parseTasks(LEDGER)).toEqual([
    { name: 'Crear el registro de usuarios', status: 'active' },
    { name: 'Diseñar el catálogo', status: 'done' },
    { name: 'Probar el inicio de sesión', status: 'pending' },
  ])
  expect(parseTasks('')).toEqual([])
})

test('solo cuenta como abiertas las preguntas sin marcar de su sección', () => {
  expect(parseQuestions(HANDOFF)).toEqual([
    '¿Qué modelo de IA usaremos para identificar fotografías?',
  ])
  expect(parseQuestions('')).toEqual([])
})

test('describe las acciones con palabras', () => {
  expect(describe('Read', { file_path: 'C:\\app\\main.ts' })).toBe('Lee main.ts')
  expect(describe('Bash', { command: 'npm test', description: 'Corre las pruebas' })).toBe('Corre las pruebas')
  expect(describe('mcp__browser__take_screenshot', {})).toBe('Usa take screenshot')
})

test('el panel muestra las acciones terminadas y las fallidas', async ($, on) => {
  on('tool.call', (_, e) => (e.tool === 'Read' ? { deny: 'no' } : { result: {} }))

  await $.tool.call({ tool: 'Bash', command: 'ls', description: 'Lista archivos' })
  await $.tool.call({ tool: 'Read', file_path: '/x/secreto.txt' })

  const ui = await $.ui.mount(PANEL)
  expect((await ui.find({ type: 'Text', text: /Lista archivos/ }))?.text).toMatch(/✓ orchestrator/)
  expect((await ui.find({ type: 'Text', text: /secreto/ }))?.text).toMatch(/✗ orchestrator Lee secreto.txt/)
  await ui.unmount()
})
