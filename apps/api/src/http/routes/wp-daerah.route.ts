import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { wpService, WpServiceError } from '@domain/wp/wp.service'
import { objekService, ObjekServiceError } from '@domain/objek/objek.service'
import { authenticate } from '@http/plugins/auth.plugin'

// ── Validation Schemas ────────────────────────────────────────────────────────

const JENIS_WP = ['OP', 'BU'] as const
const TIPE_BADAN_USAHA = ['PT', 'CV', 'LAINNYA'] as const
const WP_STATUS = ['AKTIF', 'NONAKTIF', 'BLOKIR', 'SENGKETA'] as const

const changeStatusBodySchema = z.object({
  status: z.enum(WP_STATUS),
  alasan: z.string().max(500).default(''),
})

const registerWpBodySchema = z.object({
  jenisWp: z.enum(JENIS_WP),
  tipeBadanUsaha: z.enum(TIPE_BADAN_USAHA).optional(),
  nama: z.string().min(2).max(200),
  nik: z.string().optional(),
  npwp: z.string().optional(),
  nib: z.string().optional(),
  alamat: z.string().max(500).optional(),
  asalWp: z.enum(['DALAM_DAERAH', 'LUAR_DAERAH']).optional(),
  kodeKecamatan: z.string().optional(),
  kodeKelurahan: z.string().optional(),
  kecamatanLuar: z.string().optional(),
  kelurahanLuar: z.string().optional(),
  telepon: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal('')),
  namaUsaha: z.string().max(200).optional(),
})

const updateWpBodySchema = z.object({
  nama: z.string().min(2).max(200).optional(),
  namaUsaha: z.string().max(200).optional(),
  alamat: z.string().max(500).optional(),
  asalWp: z.enum(['DALAM_DAERAH', 'LUAR_DAERAH']).optional(),
  kodeKecamatan: z.string().optional(),
  kodeKelurahan: z.string().optional(),
  kecamatanLuar: z.string().optional(),
  kelurahanLuar: z.string().optional(),
  telepon: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal('')),
})

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['AKTIF', 'NONAKTIF', 'BLOKIR', 'SENGKETA']).optional(),
  includeDeleted: z.coerce.boolean().optional().default(false),
})

// ── Route Plugin ──────────────────────────────────────────────────────────────

export async function wpDaerahRoute(app: FastifyInstance): Promise<void> {
  /**
   * POST /api/v1/wp-daerah
   * Register a new Wajib Pajak.
   * Requires PETUGAS_LAPANGAN or higher.
   */
  app.post(
    '/api/v1/wp-daerah',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parse = registerWpBodySchema.safeParse(request.body)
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
        const wp = await wpService.registerWp({
          ...parse.data,
          email: parse.data.email || undefined,
          createdBy: request.user.id,
        })

        return reply.code(201).send({ success: true, data: wp })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/wp-daerah/search
   * Search WP by query string (NIK, NPWPD, or nama).
   */
  app.get<{ Querystring: { q?: string } }>(
    '/api/v1/wp-daerah/search',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const q = request.query.q?.trim()
      if (!q || q.length < 3) {
        return reply.code(400).send({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Parameter q minimal 3 karakter' },
        })
      }

      const results = await wpService.searchWp(q)
      return reply.code(200).send({
        success: true,
        data: results,
        meta: { total: results.length },
      })
    },
  )

  /**
   * GET /api/v1/wp-daerah
   * List WP with optional filters and pagination.
   */
  app.get<{ Querystring: z.infer<typeof listQuerySchema> }>(
    '/api/v1/wp-daerah',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const parse = listQuerySchema.safeParse(request.query)
      if (!parse.success) {
        return reply.code(400).send({ success: false, error: { code: 'VALIDATION_ERROR' } })
      }

      const { page, limit, status, includeDeleted } = parse.data

      try {
        const result = await wpService.listWp({
          page,
          limit,
          status,
          includeSoftDeleted: includeDeleted,
        })

        return reply.code(200).send({
          success: true,
          data: result.rows,
          meta: {
            total: result.total,
            page: result.page,
            limit: result.limit,
            totalPages: result.totalPages,
          },
        })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/wp-daerah/:id
   * Get WP detail by ID.
   */
  app.get<{ Params: { id: string } }>(
    '/api/v1/wp-daerah/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      try {
        const wp = await wpService.getWpDetail(request.params.id)
        return reply.code(200).send({ success: true, data: wp })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * PATCH /api/v1/wp-daerah/:id
   * Update mutable WP profile fields. Requires ADMIN_BAPENDA or SUPERVISOR.
   */
  app.patch<{ Params: { id: string } }>(
    '/api/v1/wp-daerah/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const parse = updateWpBodySchema.safeParse(request.body)
      if (!parse.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parse.error.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
          },
        })
      }

      try {
        const wp = await wpService.updateWpProfile(
          request.params.id,
          parse.data,
          request.user.id,
          request.user.role,
        )
        return reply.code(200).send({ success: true, data: wp })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * DELETE /api/v1/wp-daerah/:id
   * Soft-delete a WP. Requires ADMIN_BAPENDA or SUPERADMIN.
   */
  app.delete<{ Params: { id: string } }>(
    '/api/v1/wp-daerah/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      try {
        const wp = await wpService.softDeleteWp(request.params.id, request.user.id, request.user.role)
        return reply.code(200).send({ success: true, data: wp })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/wp-daerah/:id/status
   * Change WP status. Requires SUPERVISOR or higher.
   */
  app.post<{ Params: { id: string } }>(
    '/api/v1/wp-daerah/:id/status',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const parse = changeStatusBodySchema.safeParse(request.body)
      if (!parse.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parse.error.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
          },
        })
      }

      try {
        const wp = await wpService.changeWpStatus(request.params.id, {
          status: parse.data.status,
          alasan: parse.data.alasan,
          actorId: request.user.id,
          actorRole: request.user.role,
        })
        return reply.code(200).send({ success: true, data: wp })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/wp-daerah/:id/riwayat
   * Get status history for a WP.
   */
  app.get<{ Params: { id: string } }>(
    '/api/v1/wp-daerah/:id/riwayat',
    { preHandler: [authenticate] },
    async (request, reply) => {
      try {
        const rows = await wpService.getWpRiwayat(request.params.id)
        return reply.code(200).send({ success: true, data: rows, meta: { total: rows.length } })
      } catch (err) {
        return handleServiceError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/wp-daerah/:id/objek
   * List all non-deleted objek_pajak_daerah for a specific WP (Story 3.5).
   */
  app.get<{
    Params: { id: string }
    Querystring: { page?: number; limit?: number; status?: string }
  }>(
    '/api/v1/wp-daerah/:id/objek',
    { preHandler: [authenticate] },
    async (request, reply) => {
      // Validate WP exists first
      try {
        await wpService.getWpById(request.params.id)
      } catch (err) {
        if (err instanceof WpServiceError && err.code === 'NOT_FOUND') {
          return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: err.message } })
        }
        throw err
      }

      const page = Number(request.query.page ?? 1)
      const limit = Math.min(Number(request.query.limit ?? 20), 100)

      try {
        const result = await objekService.listObjek({
          wpId: request.params.id,
          page,
          limit,
        })
        return reply.send({
          success: true,
          data: result.rows,
          meta: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
        })
      } catch (err) {
        if (err instanceof ObjekServiceError) {
          const statusMap: Record<string, number> = { FORBIDDEN: 403, NOT_FOUND: 404 }
          return reply.code(statusMap[err.code] ?? 500).send({
            success: false,
            error: { code: err.code, message: err.message },
          })
        }
        throw err
      }
    },
  )
}

// ── Error Handler ─────────────────────────────────────────────────────────────

function handleServiceError(err: unknown, reply: FastifyReply): ReturnType<FastifyReply['send']> {
  if (err instanceof WpServiceError) {
    switch (err.code) {
      case 'VALIDATION_ERROR':
        return reply.code(400).send({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: err.message, details: err.details },
        })
      case 'CONFLICT':
        return reply.code(409).send({ success: false, error: { code: 'CONFLICT', message: err.message } })
      case 'NOT_FOUND':
        return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: err.message } })
      case 'FORBIDDEN':
        return reply.code(403).send({ success: false, error: { code: 'FORBIDDEN', message: err.message } })
      case 'INVALID_TRANSITION':
        return reply.code(400).send({ success: false, error: { code: 'INVALID_TRANSITION', message: err.message } })
    }
  }
  throw err
}
