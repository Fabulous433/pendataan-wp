import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import type { UserRecord } from '@infrastructure/db/repositories/user.repository.drizzle'

// ── Types ────────────────────────────────────────────────────────────────────

export type UserRole =
  | 'SUPERADMIN'
  | 'ADMIN_BAPENDA'
  | 'SUPERVISOR'
  | 'PETUGAS_LAPANGAN'
  | 'OPERATOR_INTEGRASI'

export interface AuthUser {
  id: string
  email: string
  role: UserRole
  wilayahIds: string[]
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export interface AccessTokenPayload {
  sub: string
  email: string
  role: UserRole
  wilayahIds: string[]
  iat?: number
  exp?: number
}

export interface RefreshTokenPayload {
  sub: string
  iat?: number
  exp?: number
}

// ── Repository interface (for dependency injection / mocking) ─────────────────

export interface UserRepository {
  findUserByEmail(email: string): Promise<UserRecord | null>
  findUserById(id: string): Promise<UserRecord | null>
  getUserWilayahIds(userId: string): Promise<string[]>
}

// ── Auth Service Factory ──────────────────────────────────────────────────────

export interface AuthServiceConfig {
  jwtSecret: string
  jwtRefreshSecret: string
  accessTokenExpiresIn?: string
  refreshTokenExpiresIn?: string
}

export function createAuthService(repo: UserRepository, config: AuthServiceConfig) {
  const {
    jwtSecret,
    jwtRefreshSecret,
    accessTokenExpiresIn = '15m',
    refreshTokenExpiresIn = '7d',
  } = config

  /**
   * Authenticate user with email/password.
   * Returns token pair + user info on success.
   * Throws on invalid credentials or inactive account.
   */
  async function login(email: string, password: string): Promise<{ tokens: TokenPair; user: AuthUser }> {
    const dbUser = await repo.findUserByEmail(email)

    if (!dbUser) {
      throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password')
    }

    if (dbUser.status !== 'AKTIF') {
      throw new AuthError('ACCOUNT_INACTIVE', 'Account is inactive')
    }

    const passwordMatch = await bcrypt.compare(password, dbUser.passwordHash)
    if (!passwordMatch) {
      throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password')
    }

    const wilayahIds = await repo.getUserWilayahIds(dbUser.id)

    const authUser: AuthUser = {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role as UserRole,
      wilayahIds,
    }

    const tokens = signTokenPair(authUser)
    return { tokens, user: authUser }
  }

  /**
   * Issue a new access token from a valid refresh token.
   */
  async function refreshTokens(refreshToken: string): Promise<TokenPair> {
    let payload: RefreshTokenPayload

    try {
      payload = jwt.verify(refreshToken, jwtRefreshSecret) as RefreshTokenPayload
    } catch {
      throw new AuthError('INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired')
    }

    const dbUser = await repo.findUserById(payload.sub)
    if (!dbUser || dbUser.status !== 'AKTIF') {
      throw new AuthError('INVALID_REFRESH_TOKEN', 'User not found or inactive')
    }

    const wilayahIds = await repo.getUserWilayahIds(dbUser.id)
    const authUser: AuthUser = {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role as UserRole,
      wilayahIds,
    }

    return signTokenPair(authUser)
  }

  /**
   * Verify an access token and return its payload.
   * Throws AuthError on invalid/expired token.
   */
  function verifyAccessToken(token: string): AuthUser {
    let payload: AccessTokenPayload

    try {
      payload = jwt.verify(token, jwtSecret) as AccessTokenPayload
    } catch {
      throw new AuthError('UNAUTHORIZED', 'Access token is invalid or expired')
    }

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      wilayahIds: payload.wilayahIds,
    }
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  function signTokenPair(user: AuthUser): TokenPair {
    const accessPayload: Omit<AccessTokenPayload, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      role: user.role,
      wilayahIds: user.wilayahIds,
    }

    const accessToken = jwt.sign(accessPayload, jwtSecret, {
      expiresIn: accessTokenExpiresIn,
    } as jwt.SignOptions)

    const refreshToken = jwt.sign({ sub: user.id }, jwtRefreshSecret, {
      expiresIn: refreshTokenExpiresIn,
    } as jwt.SignOptions)

    return { accessToken, refreshToken }
  }

  return { login, refreshTokens, verifyAccessToken }
}

// ── Auth Error ───────────────────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

// ── Singleton instance (uses env vars, for runtime use) ──────────────────────

import * as userRepo from '@infrastructure/db/repositories/user.repository.drizzle'

export const authService = createAuthService(userRepo, {
  jwtSecret: process.env['JWT_SECRET'] ?? 'dev-secret-change-me',
  jwtRefreshSecret: process.env['JWT_REFRESH_SECRET'] ?? 'dev-refresh-secret-change-me',
})
