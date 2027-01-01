import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterAll, beforeAll, describe, it } from 'vitest'
import { AppModule } from '../src/app.module.js'

describe('GET /health', () => {
  let app: INestApplication

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = await module.createNestApplication().init()
  })

  afterAll(async () => {
    await app?.close()
  })

  it('reports that it is healthy', async () => {
    await request(app.getHttpServer()).get('/health').expect(200, { status: 'ok', service: 'marketplace-service' })
  })
})
