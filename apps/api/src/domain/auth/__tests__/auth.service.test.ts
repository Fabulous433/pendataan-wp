import { describe, test, expect, mock, beforeEach } from 'bun:test'
import bcrypt from 'bcryptjs'
import { createAuthService, AuthError } from '../auth.service'
import type { UserRepository } from '../auth.service'
import type { UserRecord } from '@infrastructure/db/repositories/user.repository.drizzle'

// ── Test fixtures ─────────────────────────────────────────────────────────────

const TEST_PASSWORD = 'Password123!'
const TEST_CONFIG = {
  jwtSecret: 'test-jwt-secret-32chars-exactly!!',
  jwtRefreshSecret: 'test-refresh-secret-32chars-ok!!',
  accessTokenExpiresIn: '15m',
  refreshTokenExpiresIn: '7d',
}

async function makeHashedUser(overrides: Partial<UserRecord> = {}): Promise<UserRecord> {
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10)
  return {
    id: 'user-001',
    nama: 'Test User',
    email: 'test@example.com',
    passwordHash,
    role: 'PETUGAS_LAPANGAN',
    status: 'AKTIF',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: null,
    ...overrides,
  }
}

// ── Repository mock factory ───────────────────────────────────────────────────

function makeRepo(overrides: Partial<UserRepository> = {}): UserRepository {
  return {
    findUserByEmail: mock(async () => null),
    findUserById: mock(async () => null),
    getUserWilayahIds: mock(async () => []),
    ...overrides,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('AuthService', () => {
  describe('login()', () => {
    test('returns token pair on valid credentials', async () => {
      const user = await makeHashedUser()
      const repo = makeRepo({
        findUserByEmail: mock(async () => user),
        getUserWilayahIds: mock(async () => ['35.78.01']),
      })
      const svc = createAuthService(repo, TEST_CONFIG)

      const result = await svc.login('test@example.com', TEST_PASSWORD)

      expect(result.tokens.accessToken).toBeString()
      expect(result.tokens.refreshToken).toBeString()
      expect(result.user.id).toBe('user-001')
      expect(result.user.role).toBe('PETUGAS_LAPANGAN')
      expect(result.user.wilayahIds).toEqual(['35.78.01'])
    })

    test('throws INVALID_CREDENTIALS for unknown email', async () => {
      const repo = makeRepo({ findUserByEmail: mock(async () => null) })
      const svc = createAuthService(repo, TEST_CONFIG)

      await expect(svc.login('nobody@example.com', TEST_PASSWORD)).rejects.toMatchObject({
        code: 'INVALID_CREDENTIALS',
      })
    })

    test('throws INVALID_CREDENTIALS for wrong password', async () => {
      const user = await makeHashedUser()
      const repo = makeRepo({ findUserByEmail: mock(async () => user) })
      const svc = createAuthService(repo, TEST_CONFIG)

      await expect(svc.login('test@example.com', 'WrongPass!')).rejects.toMatchObject({
        code: 'INVALID_CREDENTIALS',
      })
    })

    test('throws ACCOUNT_INACTIVE for nonaktif user', async () => {
      const user = await makeHashedUser({ status: 'NONAKTIF' })
      const repo = makeRepo({ findUserByEmail: mock(async () => user) })
      const svc = createAuthService(repo, TEST_CONFIG)

      await expect(svc.login('test@example.com', TEST_PASSWORD)).rejects.toMatchObject({
        code: 'ACCOUNT_INACTIVE',
      })
    })

    test('wilayahIds is empty array for ADMIN_BAPENDA (no assignments)', async () => {
      const user = await makeHashedUser({ role: 'ADMIN_BAPENDA' })
      const repo = makeRepo({
        findUserByEmail: mock(async () => user),
        getUserWilayahIds: mock(async () => []),
      })
      const svc = createAuthService(repo, TEST_CONFIG)

      const result = await svc.login('test@example.com', TEST_PASSWORD)
      expect(result.user.wilayahIds).toEqual([])
    })
  })

  describe('verifyAccessToken()', () => {
    test('returns AuthUser from valid access token', async () => {
      const user = await makeHashedUser()
      const repo = makeRepo({
        findUserByEmail: mock(async () => user),
        getUserWilayahIds: mock(async () => ['35.78.01', '35.78.02']),
      })
      const svc = createAuthService(repo, TEST_CONFIG)

      const { tokens } = await svc.login('test@example.com', TEST_PASSWORD)
      const authUser = svc.verifyAccessToken(tokens.accessToken)

      expect(authUser.id).toBe('user-001')
      expect(authUser.role).toBe('PETUGAS_LAPANGAN')
      expect(authUser.wilayahIds).toEqual(['35.78.01', '35.78.02'])
    })

    test('throws UNAUTHORIZED for tampered token', async () => {
      const svc = createAuthService(makeRepo(), TEST_CONFIG)

      expect(() => svc.verifyAccessToken('invalid.token.here')).toThrow(
        expect.objectContaining({ code: 'UNAUTHORIZED' }),
      )
    })

    test('throws UNAUTHORIZED for token signed with wrong secret', async () => {
      const user = await makeHashedUser()
      const svc1 = createAuthService(makeRepo({ findUserByEmail: mock(async () => user) }), TEST_CONFIG)
      const svc2 = createAuthService(makeRepo(), {
        ...TEST_CONFIG,
        jwtSecret: 'completely-different-secret!!',
      })

      const { tokens } = await svc1.login('test@example.com', TEST_PASSWORD)
      expect(() => svc2.verifyAccessToken(tokens.accessToken)).toThrow(
        expect.objectContaining({ code: 'UNAUTHORIZED' }),
      )
    })
  })

  describe('refreshTokens()', () => {
    test('issues new token pair from valid refresh token', async () => {
      const user = await makeHashedUser()
      const repo = makeRepo({
        findUserByEmail: mock(async () => user),
        findUserById: mock(async () => user),
        getUserWilayahIds: mock(async () => []),
      })
      const svc = createAuthService(repo, TEST_CONFIG)

      const { tokens: initial } = await svc.login('test@example.com', TEST_PASSWORD)
      const refreshed = await svc.refreshTokens(initial.refreshToken)

      expect(refreshed.accessToken).toBeString()
      expect(refreshed.refreshToken).toBeString()
    })

    test('throws INVALID_REFRESH_TOKEN for bad token', async () => {
      const svc = createAuthService(makeRepo(), TEST_CONFIG)

      await expect(svc.refreshTokens('bad-refresh-token')).rejects.toMatchObject({
        code: 'INVALID_REFRESH_TOKEN',
      })
    })

    test('throws INVALID_REFRESH_TOKEN if user no longer exists', async () => {
      const user = await makeHashedUser()
      const repo = makeRepo({
        findUserByEmail: mock(async () => user),
        findUserById: mock(async () => null), // user deleted after login
        getUserWilayahIds: mock(async () => []),
      })
      const svc = createAuthService(repo, TEST_CONFIG)

      const { tokens } = await svc.login('test@example.com', TEST_PASSWORD)
      await expect(svc.refreshTokens(tokens.refreshToken)).rejects.toMatchObject({
        code: 'INVALID_REFRESH_TOKEN',
      })
    })
  })

  describe('AuthError', () => {
    test('is an instance of Error', () => {
      const err = new AuthError('TEST', 'test error')
      expect(err).toBeInstanceOf(Error)
      expect(err.code).toBe('TEST')
      expect(err.message).toBe('test error')
      expect(err.name).toBe('AuthError')
    })
  })
})
