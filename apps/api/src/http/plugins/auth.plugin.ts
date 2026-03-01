import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { authService, AuthError } from '@domain/auth/auth.service'
import type { AuthUser } from '@domain/auth/auth.service'

// ── Module augmentation — add `user` to FastifyRequest ────────────────────────

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser
  }
}

// ── Roles that bypass wilayah scope checks ───────────────────────────────────

const WILAYAH_EXEMPT_ROLES = new Set(['SUPERADMIN', 'ADMIN_BAPENDA', 'SUPERVISOR', 'OPERATOR_INTEGRASI'])

// ── Plugin ────────────────────────────────────────────────────────────────────

export async function authPlugin(app: FastifyInstance): Promise<void> {
  // Decorate request with a default user (populated by authenticate hook)
  app.decorateRequest('user', null)

  /**
   * authenticate — preHandler that validates the Bearer token and populates
   * `request.user`. Use as a route-level or hook-level preHandler.
   *
   * @example
   * app.get('/protected', { preHandler: [app.authenticate] }, handler)
   */
  app.decorate('authenticate', authenticate)
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const authHeader = request.headers['authorization']

  if (!authHeader?.startsWith('Bearer ')) {
    return reply.code(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or invalid Authorization header' },
    })
  }

  const token = authHeader.slice(7)

  try {
    request.user = authService.verifyAccessToken(token)
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.code(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: err.message },
      })
    }
    throw err
  }
}

/**
 * assertWilayahScope — throws a 403 Fastify error if the authenticated user
 * does not have access to the given kodeWilayah.
 *
 * Roles exempt from scope checks: SUPERADMIN, ADMIN_BAPENDA, SUPERVISOR, OPERATOR_INTEGRASI.
 * PETUGAS_LAPANGAN must have kodeWilayah in their wilayahIds.
 *
 * @param request — FastifyRequest with populated `request.user`
 * @param kodeWilayah — the wilayah being accessed
 * @throws FastifyError (HTTP 403) if access is denied
 */
export function assertWilayahScope(
  request: FastifyRequest,
  kodeWilayah: string,
): void {
  const { role, wilayahIds } = request.user

  if (WILAYAH_EXEMPT_ROLES.has(role)) {
    return
  }

  // PETUGAS_LAPANGAN scope enforcement
  if (!wilayahIds.includes(kodeWilayah)) {
    const error = new Error('Forbidden: outside assigned wilayah scope') as Error & {
      statusCode: number
      errorCode: string
    }
    error.statusCode = 403
    error.errorCode = 'FORBIDDEN'
    throw error
  }
}

// ── Type augmentation for app.authenticate decorator ─────────────────────────

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: typeof authenticate
  }
}
