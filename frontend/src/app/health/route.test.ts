import { describe, expect, it } from 'vitest'
import { dynamic, GET } from './route'

describe('GET /health', () => {
  it('reports that it is healthy', async () => {
    const response = GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok', service: 'frontend' })
  })

  it('is evaluated on every request instead of being fixed at build time', () => {
    expect(dynamic).toBe('force-dynamic')
  })
})
