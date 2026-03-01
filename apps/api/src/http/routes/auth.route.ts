import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { authService, AuthError } from '@domain/auth/auth.service'

// ── Validation schemas ────────────────────────────────────────────────────────

const loginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

// ── Route plugin ──────────────────────────────────────────────────────────────

export async function authRoute(app: FastifyInstance): Promise<void> {
  /**
   * POST /api/v1/auth/login
   * Authenticates user and returns accessToken + sets refreshToken httpOnly cookie.
   */
  app.post(
    '/api/v1/auth/login',
    async (request: FastifyRequest, reply: FastifyReply) => {
      // Validate body
      const result = loginBodySchema.safeParse(request.body)
      if (!result.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: result.error.errors.map((e) => ({
              path: e.path.join('.'),
              message: e.message,
            })),
          },
        })
      }

      const { email, password } = result.data

      try {
        const { tokens, user } = await authService.login(email, password)

        // Set refresh token as httpOnly cookie
        void reply.setCookie('refresh_token', tokens.refreshToken, {
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/v1/auth/refresh',
          maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
          secure: process.env['NODE_ENV'] === 'production',
        })

        return reply.code(200).send({
          success: true,
          data: {
            accessToken: tokens.accessToken,
            user: {
              id: user.id,
              email: user.email,
              role: user.role,
            },
          },
        })
      } catch (err) {
        if (err instanceof AuthError) {
          if (err.code === 'INVALID_CREDENTIALS') {
            return reply.code(401).send({
              success: false,
              error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' },
            })
          }
          if (err.code === 'ACCOUNT_INACTIVE') {
            return reply.code(403).send({
              success: false,
              error: { code: 'FORBIDDEN', message: 'Account is inactive' },
            })
          }
        }
        throw err
      }
    },
  )

  /**
   * POST /api/v1/auth/refresh
   * Issues a new accessToken using the refreshToken httpOnly cookie.
   */
  app.post(
    '/api/v1/auth/refresh',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const refreshToken = request.cookies?.['refresh_token']

      if (!refreshToken) {
        return reply.code(401).send({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'No refresh token provided' },
        })
      }

      try {
        const tokens = await authService.refreshTokens(refreshToken)

        // Rotate refresh token cookie
        void reply.setCookie('refresh_token', tokens.refreshToken, {
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/v1/auth/refresh',
          maxAge: 7 * 24 * 60 * 60,
          secure: process.env['NODE_ENV'] === 'production',
        })

        return reply.code(200).send({
          success: true,
          data: { accessToken: tokens.accessToken },
        })
      } catch (err) {
        if (err instanceof AuthError) {
          return reply.code(401).send({
            success: false,
            error: { code: 'UNAUTHORIZED', message: err.message },
          })
        }
        throw err
      }
    },
  )
}
