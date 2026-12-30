// Traduce una llamada a herramienta a una frase corta y legible.

const fileName = (value: unknown) => String(value ?? '').split(/[\\/]/).pop() ?? ''

const firstLine = (value: unknown) => String(value ?? '').split('\n')[0] ?? ''

type Input = Record<string, unknown>

const PHRASES: Record<string, (input: Input) => string> = {
  Read: i => `Lee ${fileName(i.file_path)}`,
  Write: i => `Escribe ${fileName(i.file_path)}`,
  Edit: i => `Edita ${fileName(i.file_path)}`,
  Glob: i => `Busca archivos ${firstLine(i.pattern)}`,
  Grep: i => `Busca "${firstLine(i.pattern)}"`,
  Bash: i => firstLine(i.description ?? i.command),
  PowerShell: i => firstLine(i.description ?? i.command),
  Agent: i => `Delega en ${firstLine(i.subagent_type ?? 'un agente')}: ${firstLine(i.description)}`,
  Skill: i => `Usa la skill ${firstLine(i.skill)}`,
  WebSearch: i => `Busca en la web: ${firstLine(i.query)}`,
  WebFetch: i => `Consulta ${firstLine(i.url)}`,
  AskUserQuestion: () => 'Te hace una pregunta',
}

export function describe(tool: string, input: Input): string {
  const phrase = PHRASES[tool]
  if (phrase) return phrase(input)
  // mcp__servidor__accion → "accion"
  return `Usa ${tool.split('__').pop()?.replaceAll('_', ' ')}`
}
