// Lee las tareas y las preguntas abiertas de los documentos del proyecto.

import type { Task, TaskStatus } from '../types'

const STATUSES: Record<string, TaskStatus> = {
  pendiente: 'pending',
  'en progreso': 'active',
  'en revisión': 'review',
  terminado: 'done',
}

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim())

export function parseTasks(ledger: string): Task[] {
  const tasks: Task[] = []
  let columns: string[] = []

  for (const line of ledger.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) {
      columns = []
      continue
    }
    const row = cells(line)
    if (columns.length === 0) {
      columns = row.map(cell => cell.toLowerCase())
      continue
    }
    const name = row[columns.indexOf('tarea')]
    const status = STATUSES[row[columns.indexOf('estado')]?.toLowerCase() ?? '']
    if (name && status) tasks.push({ name, status })
  }

  return tasks
}

export function parseQuestions(handoff: string): string[] {
  const section = handoff.split(/^## /m).find(part => part.startsWith('Preguntas abiertas'))
  const items = section?.matchAll(/^- \[ \] (.+(?:\r?\n {2,}\S.*)*)/gm) ?? []

  return [...items].map(([, text]) => (text ?? '').replace(/\s+/g, ' ').trim())
}
