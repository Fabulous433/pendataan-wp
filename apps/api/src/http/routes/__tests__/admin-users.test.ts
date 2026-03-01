import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import { adminUsersRoute } from '../admin-users.route'
import { authPlugin } from '@http/plugins/auth.plugin'
import { createAuthService } from '@domain/auth/auth.service'
import * as authServiceModule from '@domain/auth/auth.service'
import { createUserService } from '@domain/users/user.service'
import * as userServiceModule from '@domain/users/user.service'
import bcryptjs from 'bcryptjs'

const TEST_PORT = 3093

// ── Shared test user records ──────────────────────────────────────────────────

const USER_ADMIN: Parameters<typeof makeHashedUser>[0] = {
  id: 'admin-001',
  email: 'admin@test.com',
  role: 'ADMIN_BAPENDA' as const,
}

const USER_PETUGAS: Parameters<typeof makeHashedUser>[0] = {
  id: 'petugas-001',
  email: 'petugas@test.com',
  role: 'PETUGAS_LAPANGAN' as const,
}

interface UserFixture {
  id: string
  email: string
  role: 'ADMIN_BAPENDA' | 'PETUGAS_LAPANGAN' | 'SUPERADMIN'
}

async function makeHashedUser(fixture: UserFixture) {
  const hash = await bcryptjs.hash('Password123!', 1)
  return {
    id: fixture.id,
    nama: fixture.email.split('@')[0]!,
    email: fixture.email,
    passwordHash: hash,
    role: fixture.role,
    status: 'AKTIF' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: null,
  }
}

// ── Generated token cache ─────────────────────────────────────────────────────

let adminToken = ''
let petugasToken = ''

describe('Admin Users Routes', () => {
  let app: ReturnType<typeof Fastify>
  let baseUrl: string

  beforeAll(async () => {
    const adminUser = await makeHashedUser(USER_ADMIN)
    const petugasUser = await makeHashedUser(USER_PETUGAS)

    const allUsers = [adminUser, petugasUser]

    // Mocked user DB
    const userDb: typeof allUsers[number][] = [...allUsers]

    const authRepo = {
      findUserByEmail: async (email: string) => userDb.find((u) => u.email === email) ?? null,
      findUserById: async (id: string) => userDb.find((u) => u.id === id) ?? null,
      getUserWilayahIds: async () => [],
    }

    const testAuthSvc = createAuthService(authRepo, {
      jwtSecret: 'admin-route-test-sec-32chars!!!',
      jwtRefreshSecret: 'admin-refresh-test-sec-32chars!',
    })

    // Patch auth service singleton
    authServiceModule.authService.login = testAuthSvc.login.bind(testAuthSvc)
    authServiceModule.authService.refreshTokens = testAuthSvc.refreshTokens.bind(testAuthSvc)
    authServiceModule.authService.verifyAccessToken = testAuthSvc.verifyAccessToken.bind(testAuthSvc)

    // Mocked user management service
    const userMgmtRepo = {
      findUserByEmail: async (email: string) => userDb.find((u) => u.email === email) ?? null,
      findUserById: async (id: string) => userDb.find((u) => u.id === id) ?? null,
      createUser: async (data: typeof userDb[number]) => {
        const newUser = { ...data, createdAt: new Date(), updatedAt: new Date(), createdBy: null }
        userDb.push(newUser)
        return newUser
      },
      updateUserStatus: async (id: string, status: 'AKTIF' | 'NONAKTIF') => {
        const idx = userDb.findIndex((u) => u.id === id)
        if (idx === -1) return null
        const entry = userDb[idx]! as { status: 'AKTIF' | 'NONAKTIF' }
        entry.status = status
        return userDb[idx]!
      },
      listUsers: async () => userDb.map(({ passwordHash: _ph, ...rest }) => rest),
    }

    const testUserSvc = createUserService(userMgmtRepo, { bcryptRounds: 1 })
    userServiceModule.userService.createUser = testUserSvc.createUser.bind(testUserSvc)
    userServiceModule.userService.updateUserStatus = testUserSvc.updateUserStatus.bind(testUserSvc)
    userServiceModule.userService.listUsers = testUserSvc.listUsers.bind(testUserSvc)

    // Pre-generate tokens
    const adminLogin = await testAuthSvc.login(USER_ADMIN.email, 'Password123!')
    adminToken = adminLogin.tokens.accessToken

    const petugasLogin = await testAuthSvc.login(USER_PETUGAS.email, 'Password123!')
    petugasToken = petugasLogin.tokens.accessToken

    // Build app
    app = Fastify({ logger: false })
    await app.register(cookie)
    await app.register(authPlugin)
    await app.register(adminUsersRoute)
    await app.listen({ port: TEST_PORT, host: '127.0.0.1' })
    baseUrl = `http://127.0.0.1:${TEST_PORT}`
  })

  afterAll(async () => {
    await app.close()
  })

  // ── GET /api/v1/admin/users ─────────────────────────────────────────────────

  describe('GET /api/v1/admin/users', () => {
    test('ADMIN_BAPENDA can list users', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })

      expect(res.status).toBe(200)
      const body = await res.json() as { success: boolean; data: unknown[] }
      expect(body.success).toBe(true)
      expect(Array.isArray(body.data)).toBe(true)
    })

    test('PETUGAS_LAPANGAN cannot list users → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { Authorization: `Bearer ${petugasToken}` },
      })

      expect(res.status).toBe(403)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`)
      expect(res.status).toBe(401)
    })
  })

  // ── POST /api/v1/admin/users ────────────────────────────────────────────────

  describe('POST /api/v1/admin/users', () => {
    test('ADMIN_BAPENDA creates PETUGAS_LAPANGAN → 201', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama: 'Petugas Baru',
          email: 'new.petugas@test.com',
          role: 'PETUGAS_LAPANGAN',
          password: 'Password123!',
        }),
      })

      expect(res.status).toBe(201)
      const body = await res.json() as { success: boolean; data: { role: string } }
      expect(body.success).toBe(true)
      expect(body.data.role).toBe('PETUGAS_LAPANGAN')
      expect(body.data).not.toHaveProperty('passwordHash')
    })

    test('PETUGAS_LAPANGAN cannot create users → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${petugasToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama: 'New User',
          email: 'another@test.com',
          role: 'PETUGAS_LAPANGAN',
          password: 'Password123!',
        }),
      })

      expect(res.status).toBe(403)
    })

    test('duplicate email → 409 CONFLICT', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama: 'Dup',
          email: USER_PETUGAS.email, // already exists
          role: 'PETUGAS_LAPANGAN',
          password: 'Password123!',
        }),
      })

      expect(res.status).toBe(409)
      const body = await res.json() as { error: { code: string } }
      expect(body.error.code).toBe('CONFLICT')
    })

    test('invalid email format → 400 VALIDATION_ERROR', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama: 'Bad',
          email: 'not-email',
          role: 'PETUGAS_LAPANGAN',
          password: 'Password123!',
        }),
      })

      expect(res.status).toBe(400)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: 'X', email: 'x@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' }),
      })
      expect(res.status).toBe(401)
    })
  })

  // ── PATCH /api/v1/admin/users/:id ──────────────────────────────────────────

  describe('PATCH /api/v1/admin/users/:id', () => {
    test('ADMIN_BAPENDA can deactivate a user → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users/${USER_PETUGAS.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'NONAKTIF' }),
      })

      expect(res.status).toBe(200)
      const body = await res.json() as { data: { status: string } }
      expect(body.data.status).toBe('NONAKTIF')
    })

    test('PETUGAS_LAPANGAN cannot update status → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users/${USER_ADMIN.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${petugasToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'NONAKTIF' }),
      })

      expect(res.status).toBe(403)
    })

    test('non-existent user → 404', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users/non-existent-id`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'NONAKTIF' }),
      })

      expect(res.status).toBe(404)
    })
  })
})
