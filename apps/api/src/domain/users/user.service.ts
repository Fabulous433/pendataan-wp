import bcrypt from 'bcryptjs'
import type { UserRecord, NewUserRecord } from '@infrastructure/db/repositories/user.repository.drizzle'
import type { UserRole } from '@domain/auth/auth.service'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CreateUserInput {
  nama: string
  email: string
  role: UserRole
  password: string
  createdBy?: string
}

export type UserSummary = Omit<UserRecord, 'passwordHash'>

// ── Role Hierarchy ────────────────────────────────────────────────────────────

const CREATABLE_ROLES: Record<UserRole, UserRole[]> = {
  SUPERADMIN: ['SUPERADMIN', 'ADMIN_BAPENDA', 'SUPERVISOR', 'PETUGAS_LAPANGAN', 'OPERATOR_INTEGRASI'],
  ADMIN_BAPENDA: ['SUPERVISOR', 'PETUGAS_LAPANGAN', 'OPERATOR_INTEGRASI'],
  SUPERVISOR: [],
  PETUGAS_LAPANGAN: [],
  OPERATOR_INTEGRASI: [],
}

const CAN_LIST_ROLES = new Set<UserRole>(['SUPERADMIN', 'ADMIN_BAPENDA', 'SUPERVISOR'])

// ── Repository interface ──────────────────────────────────────────────────────

export interface UserManagementRepository {
  findUserByEmail(email: string): Promise<UserRecord | null>
  findUserById(id: string): Promise<UserRecord | null>
  createUser(data: NewUserRecord): Promise<UserRecord>
  updateUserStatus(id: string, status: 'AKTIF' | 'NONAKTIF'): Promise<UserRecord | null>
  listUsers(): Promise<UserSummary[]>
}

// ── Errors ────────────────────────────────────────────────────────────────────

export class UserServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'UserServiceError'
  }
}

// ── Service Factory ───────────────────────────────────────────────────────────

export interface UserServiceConfig {
  bcryptRounds?: number
}

export function createUserService(
  repo: UserManagementRepository,
  config: UserServiceConfig = {},
) {
  const { bcryptRounds = 12 } = config

  /**
   * Create a new user. Enforces role hierarchy.
   * The `actorRole` is the role of the authenticated user making the request.
   */
  async function createUser(
    input: CreateUserInput,
    actorRole: UserRole,
  ): Promise<UserSummary> {
    // Check actor has permission to create this role
    const allowedRoles = CREATABLE_ROLES[actorRole] ?? []
    if (!allowedRoles.includes(input.role)) {
      throw new UserServiceError(
        'FORBIDDEN',
        `Role '${actorRole}' cannot create users with role '${input.role}'`,
      )
    }

    // Check email uniqueness
    const existing = await repo.findUserByEmail(input.email)
    if (existing) {
      throw new UserServiceError('CONFLICT', `Email '${input.email}' is already registered`)
    }

    const passwordHash = await bcrypt.hash(input.password, bcryptRounds)

    const record = await repo.createUser({
      id: crypto.randomUUID(),
      nama: input.nama,
      email: input.email,
      passwordHash,
      role: input.role,
      status: 'AKTIF',
      createdBy: input.createdBy ?? null,
    })

    return omitPasswordHash(record)
  }

  /**
   * Update a user's status. Returns updated user summary.
   */
  async function updateUserStatus(
    targetUserId: string,
    status: 'AKTIF' | 'NONAKTIF',
    actorRole: UserRole,
  ): Promise<UserSummary> {
    // Only SUPERADMIN and ADMIN_BAPENDA can change user status
    if (actorRole !== 'SUPERADMIN' && actorRole !== 'ADMIN_BAPENDA') {
      throw new UserServiceError('FORBIDDEN', 'Insufficient permissions to update user status')
    }

    const updated = await repo.updateUserStatus(targetUserId, status)
    if (!updated) {
      throw new UserServiceError('NOT_FOUND', `User '${targetUserId}' not found`)
    }

    return omitPasswordHash(updated)
  }

  /**
   * List all users. Only accessible by admin roles.
   */
  async function listUsers(actorRole: UserRole): Promise<UserSummary[]> {
    if (!CAN_LIST_ROLES.has(actorRole)) {
      throw new UserServiceError('FORBIDDEN', 'Insufficient permissions to list users')
    }

    return repo.listUsers()
  }

  return { createUser, updateUserStatus, listUsers }
}

// ── Helper ────────────────────────────────────────────────────────────────────

function omitPasswordHash(record: UserRecord): UserSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash: _ph, ...rest } = record
  return rest
}

// ── Singleton (runtime) ───────────────────────────────────────────────────────

import * as userRepo from '@infrastructure/db/repositories/user.repository.drizzle'

export const userService = createUserService(userRepo)
