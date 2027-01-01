import { describe, expect, it } from 'vitest'
import { readEnvironment } from './environment.js'

describe('readEnvironment', () => {
  it('reads the port', () => {
    expect(readEnvironment({ PORT: '3001' })).toEqual({ port: 3001 })
  })

  it.each([undefined, '', 'abc', '0', '70000', '3001.5'])('rejects PORT=%s', PORT => {
    expect(() => readEnvironment({ PORT })).toThrow(/PORT/)
  })
})
