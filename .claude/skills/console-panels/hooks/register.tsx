import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Action, Agent, Documents, TaskStatus } from '../types'
import { describe } from './actions'
import { parseQuestions, parseTasks } from './documents'

const PANEL = { id: 'console-panels', title: 'Trabajo de Claude', columns: 64 }
const LEDGER = 'docs/IMPLEMENTATION_LEDGER.md'
const HANDOFF = 'docs/HANDOFF.md'
const REFRESH_MS = 2000
const MAX_ACTIONS = 200
const MAX_OPEN_TASKS = 10
const MAX_QUESTIONS = 5

const NO_DOCUMENTS: Documents = { tasks: [], questions: [] }
const documents = atom({ plugin: 'console-panels', key: 'documents' } as const, NO_DOCUMENTS, {
  shape: 'documents-1',
})
const actions = atom({ plugin: 'console-panels', key: 'actions' } as const, [], {
  shape: 'actions-1',
})
const agents = atom({ plugin: 'console-panels', key: 'agents' } as const, [], {
  shape: 'agents-1',
})
const isPanelOpen = atom({ plugin: 'console-panels', key: 'isPanelOpen' } as const, false)

const TASK_LOOK: Record<TaskStatus, { mark: string; color: 'warning' | 'suggestion' | 'inactive' | 'success' }> = {
  active: { mark: '▶', color: 'warning' },
  review: { mark: '◆', color: 'suggestion' },
  pending: { mark: '○', color: 'inactive' },
  done: { mark: '✓', color: 'success' },
}
const OPEN_TASK_ORDER: TaskStatus[] = ['active', 'review', 'pending']

async function readProjectFile($: EngineInterface, path: string): Promise<string> {
  const fullPath = `${await $.session.root()}/${path}`
  return (await $.fs.exists(fullPath)) ? $.fs.read(fullPath) : ''
}

async function refreshDocuments($: EngineInterface) {
  const fresh: Documents = {
    tasks: parseTasks(await readProjectFile($, LEDGER)),
    questions: parseQuestions(await readProjectFile($, HANDOFF)),
  }
  const shown = await read($, documents)
  if (JSON.stringify(fresh) !== JSON.stringify(shown)) await update($, documents, () => fresh)
}

// La persona puede cerrar el panel o achicar la ventana: si el panel no se ve,
// las acciones deben volver al chat.
async function syncPanel($: EngineInterface) {
  const isPlaced = (await $.ui.panes()).some(pane => pane.id === PANEL.id && pane.isPlaced)
  if (isPlaced !== (await read($, isPanelOpen))) await update($, isPanelOpen, () => isPlaced)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    if (!e.isInteractive) return started

    await $.command.register({
      name: 'paneles',
      description: 'Abre el panel de tareas y registro de acciones',
    })
    await refreshDocuments($)
    await $.ui.open(PANEL)
    await syncPanel($)
    $.clock.every(REFRESH_MS, async () => {
      await refreshDocuments($)
      await syncPanel($)
    })

    return started
  })

  on('command.run', { command: 'paneles' }, async $ => {
    const { isPlaced } = await $.ui.open(PANEL)
    await syncPanel($)
    return {
      text: isPlaced
        ? 'Panel abierto.'
        : 'El panel no se puede mostrar en esta ventana.',
    }
  })

  // --- Lo que hacen los agentes ---------------------------------------------

  on('tool.call', async ($, e, next) => {
    const action: Action = {
      id: e.tool_use_id,
      agentId: e.agentId,
      text: describe(e.tool, e as unknown as Record<string, unknown>),
      status: 'running',
    }
    const settle = (status: Action['status']) =>
      update($, actions, list => list.map(one => (one.id === action.id ? { ...one, status } : one)))

    await update($, actions, list => [...list, action].slice(-MAX_ACTIONS))
    try {
      const ran = await next(e)
      await settle(ran.deny !== undefined || ran.isError ? 'failed' : 'done')
      return ran
    } catch (error) {
      await settle('failed')
      throw error
    }
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    const id = spawned.agentId
    if (id) {
      const agent: Agent = { id, role: e.subagentType, task: e.description, isWorking: true }
      await update($, agents, list => [...list.filter(one => one.id !== id), agent])
    }
    return spawned
  })

  on('agent.report', async ($, e, next) => {
    await update($, agents, list =>
      list.map(one => (one.id === e.agentId ? { ...one, isWorking: false } : one)),
    )
    return next(e)
  })

  // --- Conversación limpia: las acciones se ven en el panel, no en el chat ---
  // Con ctrl+o (vista completa) siempre se muestra todo.

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const isKept = e.props.isExpanded || e.props.tool === 'AskUserQuestion'
    if (isKept || !(await read($, isPanelOpen))) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box />
  })

  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const isKept = e.props.isExpanded || e.props.tool === 'AskUserQuestion'
    if (isKept || !(await read($, isPanelOpen))) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box />
  })

  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    if (e.props.isExpanded || !(await read($, isPanelOpen))) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box />
  })

  // --- Preguntas abiertas, encima de donde se escribe -------------------------

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { questions } = await read($, documents)
    if (e.props.hasSurvey || questions.length === 0) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const hidden = questions.length - MAX_QUESTIONS

    return (
      <Box flexDirection="column">
        <Text bold color="warning">
          Requiere tu atención ({questions.length})
        </Text>
        {questions.slice(0, MAX_QUESTIONS).map((question, i) => (
          <Text maxLines={2}>
            {i + 1}. {question}
          </Text>
        ))}
        {hidden > 0 && <Text dimColor>y {hidden} más en {HANDOFF}</Text>}
      </Box>
    )
  })

  // --- Panel derecho: tareas, agentes y registro ------------------------------

  on('ui.render', { component: 'Pane', requestId: PANEL.id }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const { tasks } = await read($, documents)
    const team = await read($, agents)
    const log = await read($, actions)

    const doneCount = tasks.filter(task => task.status === 'done').length
    const openTasks = OPEN_TASK_ORDER.flatMap(status => tasks.filter(task => task.status === status))
    const shownTasks = openTasks.slice(0, MAX_OPEN_TASKS)
    const hiddenTasks = openTasks.length - shownTasks.length
    const working = team.filter(agent => agent.isWorking)
    const roleOf = (id?: string) => (id ? (team.find(agent => agent.id === id)?.role ?? 'agente') : 'orchestrator')

    const width = Math.max(10, e.props.bodyColumns)
    const filled = tasks.length ? Math.round((doneCount / tasks.length) * width) : 0
    const usedRows = 7 + shownTasks.length + Number(hiddenTasks > 0) + (working.length ? working.length + 2 : 0)
    const logRows = Math.max(3, e.props.scroll.bodyRows - usedRows)

    return (
      <Box flexDirection="column">
        <Text bold>
          Tareas · {doneCount} de {tasks.length} terminadas
        </Text>
        <Text>
          <Text color="success">{'━'.repeat(filled)}</Text>
          <Text color="inactive">{'━'.repeat(width - filled)}</Text>
        </Text>
        {openTasks.length === 0 && <Text dimColor>No hay tareas abiertas.</Text>}
        {shownTasks.map(task => (
          <Text wrap="truncate-end" bold={task.status === 'active'}>
            <Text color={TASK_LOOK[task.status].color}>{TASK_LOOK[task.status].mark}</Text> {task.name}
          </Text>
        ))}
        {hiddenTasks > 0 && <Text dimColor>y {hiddenTasks} más en {LEDGER}</Text>}

        {working.length > 0 && <Text> </Text>}
        {working.length > 0 && <Text bold>Agentes trabajando</Text>}
        {working.map(agent => (
          <Text wrap="truncate-end">
            <Text color="suggestion">{agent.role}</Text> {agent.task}
          </Text>
        ))}

        <Text> </Text>
        <Text bold>Registro de acciones</Text>
        {log.length === 0 && <Text dimColor>Aún no hay acciones.</Text>}
        {log.slice(-logRows).map(action => (
          <Text wrap="truncate-end" dimColor={action.status === 'done'}>
            {action.status === 'running' && <Text color="warning">▶ </Text>}
            {action.status === 'done' && <Text color="success">✓ </Text>}
            {action.status === 'failed' && <Text color="error">✗ </Text>}
            <Text color="suggestion">{roleOf(action.agentId)}</Text> {action.text}
          </Text>
        ))}
      </Box>
    )
  })
}
