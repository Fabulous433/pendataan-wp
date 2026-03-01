import { describe, test, expect, mock } from 'bun:test'
import { createUserService, UserServiceError } from '../user.service'
import type { UserManagementRepository } from '../user.service'
import type { UserRecord } from '@infrastructure/db/repositories/user.repository.drizzle'

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeMockUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: 'user-001',
    nama: 'Test User',
    email: 'test@example.com',
    passwordHash: '$2b$10$placeholder',
    role: 'PETUGAS_LAPANGAN',
    status: 'AKTIF',
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: null,
    ...overrides,
  }
}

function makeRepo(overrides: Partial<UserManagementRepository> = {}): UserManagementRepository {
  return {
    findUserByEmail: mock(async () => null),
    findUserById: mock(async () => null),
    createUser: mock(async (data) => makeMockUser({ ...data })),
    updateUserStatus: mock(async () => null),
    listUsers: mock(async () => []),
    ...overrides,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('UserService', () => {
  describe('createUser()', () => {
    test('ADMIN_BAPENDA can create PETUGAS_LAPANGAN', async () => {
      const repo = makeRepo()
      const svc = createUserService(repo, { bcryptRounds: 1 })

      const result = await svc.createUser(
        { nama: 'Petugas Baru', email: 'petugas@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' },
        'ADMIN_BAPENDA',
      )

      expect(result.role).toBe('PETUGAS_LAPANGAN')
      expect(result).not.toHaveProperty('passwordHash')
      expect(repo.createUser).toHaveBeenCalledTimes(1)
    })

    test('SUPERADMIN can create ADMIN_BAPENDA', async () => {
      const repo = makeRepo({
        createUser: mock(async (data) => makeMockUser({ ...data, role: 'ADMIN_BAPENDA' })),
      })
      const svc = createUserService(repo, { bcryptRounds: 1 })

      const result = await svc.createUser(
        { nama: 'Admin Baru', email: 'admin@test.com', role: 'ADMIN_BAPENDA', password: 'Password1!' },
        'SUPERADMIN',
      )

      expect(result.role).toBe('ADMIN_BAPENDA')
    })

    test('ADMIN_BAPENDA cannot create ADMIN_BAPENDA', async () => {
      const svc = createUserService(makeRepo(), { bcryptRounds: 1 })

      await expect(
        svc.createUser(
          { nama: 'Admin', email: 'admin@test.com', role: 'ADMIN_BAPENDA', password: 'Password1!' },
          'ADMIN_BAPENDA',
        ),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    test('PETUGAS_LAPANGAN cannot create any user', async () => {
      const svc = createUserService(makeRepo(), { bcryptRounds: 1 })

      await expect(
        svc.createUser(
          { nama: 'Siapa', email: 'x@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' },
          'PETUGAS_LAPANGAN',
        ),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    test('throws CONFLICT for duplicate email', async () => {
      const repo = makeRepo({
        findUserByEmail: mock(async () => makeMockUser({ email: 'dup@test.com' })),
      })
      const svc = createUserService(repo, { bcryptRounds: 1 })

      await expect(
        svc.createUser(
          { nama: 'Siapa', email: 'dup@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' },
          'ADMIN_BAPENDA',
        ),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
    })

    test('created user has status AKTIF by default', async () => {
      let capturedStatus: string | undefined
      const repo = makeRepo({
        createUser: mock(async (data) => {
          capturedStatus = data.status
          return makeMockUser({ ...data })
        }),
      })
      const svc = createUserService(repo, { bcryptRounds: 1 })

      await svc.createUser(
        { nama: 'Petugas', email: 'p@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' },
        'ADMIN_BAPENDA',
      )

      expect(capturedStatus).toBe('AKTIF')
    })

    test('passwordHash is NOT returned in result', async () => {
      const svc = createUserService(makeRepo(), { bcryptRounds: 1 })
      const result = await svc.createUser(
        { nama: 'P', email: 'p@test.com', role: 'PETUGAS_LAPANGAN', password: 'Password1!' },
        'ADMIN_BAPENDA',
      )
      expect(result).not.toHaveProperty('passwordHash')
    })
  })

  describe('updateUserStatus()', () => {
    test('ADMIN_BAPENDA can deactivate a user', async () => {
      const updated = makeMockUser({ status: 'NONAKTIF' })
      const repo = makeRepo({ updateUserStatus: mock(async () => updated) })
      const svc = createUserService(repo)

      const result = await svc.updateUserStatus('user-001', 'NONAKTIF', 'ADMIN_BAPENDA')

      expect(result.status).toBe('NONAKTIF')
    })

    test('PETUGAS_LAPANGAN cannot update status', async () => {
      const svc = createUserService(makeRepo())

      await expect(svc.updateUserStatus('user-001', 'NONAKTIF', 'PETUGAS_LAPANGAN')).rejects.toMatchObject({
        code: 'FORBIDDEN',
      })
    })

    test('throws NOT_FOUND if user does not exist', async () => {
      const repo = makeRepo({ updateUserStatus: mock(async () => null) })
      const svc = createUserService(repo)

      await expect(svc.updateUserStatus('non-existent', 'NONAKTIF', 'SUPERADMIN')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
    })
  })

  describe('listUsers()', () => {
    test('ADMIN_BAPENDA can list users', async () => {
      const repo = makeRepo({ listUsers: mock(async () => [makeMockUser() as Omit<UserRecord, 'passwordHash'>]) })
      const svc = createUserService(repo)

      const result = await svc.listUsers('ADMIN_BAPENDA')

      expect(result).toHaveLength(1)
    })

    test('PETUGAS_LAPANGAN cannot list users', async () => {
      const svc = createUserService(makeRepo())

      await expect(svc.listUsers('PETUGAS_LAPANGAN')).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    test('SUPERVISOR can list users', async () => {
      const repo = makeRepo({ listUsers: mock(async () => []) })
      const svc = createUserService(repo)

      await expect(svc.listUsers('SUPERVISOR')).resolves.toEqual([])
    })
  })

  describe('UserServiceError', () => {
    test('is instanceof Error', () => {
      const err = new UserServiceError('TEST', 'test')
      expect(err).toBeInstanceOf(Error)
      expect(err.code).toBe('TEST')
    })
  })
})
