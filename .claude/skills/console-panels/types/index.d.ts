export type TaskStatus = 'pending' | 'active' | 'review' | 'done'
export type Task = { name: string; status: TaskStatus }
export type Documents = { tasks: Task[]; questions: string[] }

export type ActionStatus = 'running' | 'done' | 'failed'
export type Action = { id: string; agentId?: string; text: string; status: ActionStatus }

export type Agent = { id: string; role: string; task: string; isWorking: boolean }

declare module 'claude-code' {
  interface PluginState {
    'console-panels': {
      documents: Shaped<Documents>
      actions: Shaped<Action[]>
      agents: Shaped<Agent[]>
      isPanelOpen: boolean
    }
  }
}
