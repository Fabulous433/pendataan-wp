import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import Fastify from 'fastify'
import { healthRoute } from '../health.route'

const TEST_PORT = 3091
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`

const app = Fastify({ logger: false })
app.register(healthRoute)

beforeAll(async () => {
  await app.listen({ port: TEST_PORT, host: '127.0.0.1' })
})

afterAll(async () => {
  await app.close()
})

describe('GET /health', () => {
  test('returns 200 with success and status ok', async () => {
    const response = await fetch(`${BASE_URL}/health`)

    expect(response.status).toBe(200)

    const body = await response.json() as {
      success: boolean
      data: { status: string; version: string }
    }
    expect(body.success).toBe(true)
    expect(body.data.status).toBe('ok')
    expect(typeof body.data.version).toBe('string')
  })
})
