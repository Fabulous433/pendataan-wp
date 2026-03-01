import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { userService, UserServiceError } from '@domain/users/user.service'
import { authenticate } from '@http/plugins/auth.plugin'
import type { UserRole } from '@domain/auth/auth.service'

// ── Validation Schemas ────────────────────────────────────────────────────────

const CREATE_USER_ROLES = [
  'SUPERADMIN',
  'ADMIN_BAPENDA',
  'SUPERVISOR',
  'PETUGAS_LAPANGAN',
  'OPERATOR_INTEGRASI',
] as const

const createUserBodySchema = z.object({
  nama: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.enum(CREATE_USER_ROLES),
  password: z.string().min(8),
})

const updateUserBodySchema = z.object({
  status: z.enum(['AKTIF', 'NONAKTIF']),
})

// ── Route Plugin ──────────────────────────────────────────────────────────────

export async function adminUsersRoute(app: FastifyInstance): Promise<void> {
  /**
   * GET /api/v1/admin/users
   * List all users. Requires SUPERADMIN, ADMIN_BAPENDA, or SUPERVISOR role.
   */
  app.get(
    '/api/v1/admin/users',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const users = await userService.listUsers(request.user.role as UserRole)
        return reply.code(200).send({ success: true, data: users })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/admin/users
   * Create a new user. SUPERADMIN can create any role; ADMIN_BAPENDA creates lower roles.
   */
  app.post(
    '/api/v1/admin/users',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parse = createUserBodySchema.safeParse(request.body)
      if (!parse.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parse.error.errors.map((e) => ({
              path: e.path.join('.'),
              message: e.message,
            })),
          },
        })
      }

      try {
        const user = await userService.createUser(
          {
            ...parse.data,
            createdBy: request.user.id,
          },
          request.user.role as UserRole,
        )

        return reply.code(201).send({ success: true, data: user })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * PATCH /api/v1/admin/users/:id
   * Update user status (AKTIF/NONAKTIF). Requires SUPERADMIN or ADMIN_BAPENDA.
   */
  app.patch<{ Params: { id: string } }>(
    '/api/v1/admin/users/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const parse = updateUserBodySchema.safeParse(request.body)
      if (!parse.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parse.error.errors.map((e) => ({
              path: e.path.join('.'),
              message: e.message,
            })),
          },
        })
      }

      try {
        const user = await userService.updateUserStatus(
          request.params.id,
          parse.data.status,
          request.user.role as UserRole,
        )

        return reply.code(200).send({ success: true, data: user })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )
}

// ── Error Handler ─────────────────────────────────────────────────────────────

function handleServiceError(err: unknown, reply: FastifyReply): ReturnType<FastifyReply['send']> {
  if (err instanceof UserServiceError) {
    switch (err.code) {
      case 'FORBIDDEN':
        return reply.code(403).send({
          success: false,
          error: { code: 'FORBIDDEN', message: err.message },
        })
      case 'CONFLICT':
        return reply.code(409).send({
          success: false,
          error: { code: 'CONFLICT', message: err.message },
        })
      case 'NOT_FOUND':
        return reply.code(404).send({
          success: false,
          error: { code: 'NOT_FOUND', message: err.message },
        })
    }
  }
  throw err
}
