export interface Environment {
  port: number
}

export function readEnvironment(source: NodeJS.ProcessEnv): Environment {
  return { port: readPort(source.PORT) }
}

function readPort(value = ''): number {
  // Number() alone would accept '0x1F', '1e3' or surrounding spaces.
  const port = /^\d+$/.test(value) ? Number(value) : 0
  if (port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer from 1 to 65535, received "${value}"`)
  }
  return port
}
