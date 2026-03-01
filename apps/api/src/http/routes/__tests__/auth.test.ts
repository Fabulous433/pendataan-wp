import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import bcrypt from 'bcryptjs'
import { authRoute } from '../auth.route'
import { createAuthService } from '@domain/auth/auth.service'
import * as authServiceModule from '@domain/auth/auth.service'

/**
 * Auth Route Tests
 *
 * Strategy: spin up a real Fastify server with a mocked authService.
 * We replace the singleton authService methods using a test-scoped shim.
 * Port: 3092 (avoids conflicts with health test on 3091)
 */

const TEST_PORT = 3092

const TEST_USER = {
  id: 'user-route-test-001',
  email: 'petugas@surabaya.go.id',
  role: 'PETUGAS_LAPANGAN' as const,
  wilayahIds: ['35.78.01'],
}

const TEST_TOKENS = {
  accessToken: '',
  refreshToken: '',
}

// Create a real auth service with test secrets (no DB, uses mock repo)
import bcryptjs from 'bcryptjs'

async function buildTestService() {
  const passwordHash = await bcryptjs.hash('Password123!', 10)
  const mockUser = {
    id: TEST_USER.id,
    nama: 'Petugas Test',
    email: TEST_USER.email,
    passwordHash,
    role: TEST_USER.role,
    status: 'AKTIF' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: null,
  }

  const repo = {
    findUserByEmail: async (email: string) => (email === TEST_USER.email ? mockUser : null),
    findUserById: async (id: string) => (id === TEST_USER.id ? mockUser : null),
    getUserWilayahIds: async () => TEST_USER.wilayahIds,
  }

  return createAuthService(repo, {
    jwtSecret: 'route-test-jwt-secret-32chars!!!',
    jwtRefreshSecret: 'route-test-refresh-secret-32!!!',
  })
}

describe('Auth Routes', () => {
  let app: ReturnType<typeof Fastify>
  let baseUrl: string

  beforeAll(async () => {
    const testSvc = await buildTestService()

    // Patch the singleton authService used by auth.route.ts
    authServiceModule.authService.login = testSvc.login.bind(testSvc)
    authServiceModule.authService.refreshTokens = testSvc.refreshTokens.bind(testSvc)
    authServiceModule.authService.verifyAccessToken = testSvc.verifyAccessToken.bind(testSvc)

    app = Fastify({ logger: false })
    await app.register(cookie)
    await app.register(authRoute)
    await app.listen({ port: TEST_PORT, host: '127.0.0.1' })
    baseUrl = `http://127.0.0.1:${TEST_PORT}`
  })

  afterAll(async () => {
    await app.close()
  })

  describe('POST /api/v1/auth/login', () => {
    test('returns 200 + accessToken for valid credentials', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: TEST_USER.email, password: 'Password123!' }),
      })

      expect(res.status).toBe(200)
      const body = await res.json() as { success: boolean; data: { accessToken: string; user: { role: string } } }
      expect(body.success).toBe(true)
      expect(body.data.accessToken).toBeString()
      expect(body.data.user.role).toBe('PETUGAS_LAPANGAN')

      // Save token for later tests
      TEST_TOKENS.accessToken = body.data.accessToken

      // Verify refresh_token cookie is set
      const setCookie = res.headers.get('set-cookie')
      expect(setCookie).toContain('refresh_token=')
      expect(setCookie).toContain('HttpOnly')

      // Extract refresh token value
      const match = setCookie?.match(/refresh_token=([^;]+)/)
      if (match) TEST_TOKENS.refreshToken = match[1]!
    })

    test('returns 401 for wrong password', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: TEST_USER.email, password: 'WrongPassword!' }),
      })

      expect(res.status).toBe(401)
      const body = await res.json() as { success: boolean; error: { code: string } }
      expect(body.success).toBe(false)
      expect(body.error.code).toBe('UNAUTHORIZED')
    })

    test('returns 401 for unknown email', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@example.com', password: 'Password123!' }),
      })

      expect(res.status).toBe(401)
    })

    test('returns 400 for invalid email format', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email', password: 'Password123!' }),
      })

      expect(res.status).toBe(400)
      const body = await res.json() as { success: boolean; error: { code: string } }
      expect(body.error.code).toBe('VALIDATION_ERROR')
    })

    test('returns 400 for short password', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: TEST_USER.email, password: 'short' }),
      })

      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/v1/auth/refresh', () => {
    test('returns 200 + new accessToken with valid refresh cookie', async () => {
      // Use token captured from login test
      expect(TEST_TOKENS.refreshToken).toBeString()

      const res = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: {
          'Cookie': `refresh_token=${TEST_TOKENS.refreshToken}`,
        },
      })

      expect(res.status).toBe(200)
      const body = await res.json() as { success: boolean; data: { accessToken: string } }
      expect(body.success).toBe(true)
      expect(body.data.accessToken).toBeString()
    })

    test('returns 401 when no refresh cookie', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
      })

      expect(res.status).toBe(401)
    })

    test('returns 401 for invalid refresh token', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Cookie': 'refresh_token=invalid.token.value' },
      })

      expect(res.status).toBe(401)
    })
  })
})
