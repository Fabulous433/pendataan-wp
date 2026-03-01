import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { objekService, ObjekServiceError } from '@domain/objek/objek.service'
import { authenticate } from '@http/plugins/auth.plugin'
import { saveObjekFoto, FileStorageError } from '@core/utils/file-storage'

// ── Validation schemas ────────────────────────────────────────────────────────

const OBJEK_STATUS = ['AKTIF', 'NONAKTIF', 'SENGKETA', 'DITUTUP'] as const

const registerObjekBodySchema = z.object({
  wpId: z.string().uuid(),
  jenisPajakId: z.string().min(1),
  rekeningPajakId: z.string().uuid().optional(),  // required for non-REKL/MBLB, validated in service
  namaObjek: z.string().min(2).max(200),
  koordinat: z
    .object({
      lat: z.number().min(-11).max(6),
      lng: z.number().min(95).max(141),
    })
    .optional(),
  alamat: z.string().max(500).optional(),
  kodeKecamatan: z.string().optional(),
  kodeKelurahan: z.string().optional(),
})

const listObjekQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  wp_id: z.string().uuid().optional(),
  jenis_pajak: z.string().optional(),
  kecamatan: z.string().optional(),
  status: z.enum(OBJEK_STATUS).optional(),
})

const changeStatusBodySchema = z.object({
  status: z.enum(OBJEK_STATUS),
  alasan: z.string().max(500).default(''),
})

const TIME_REGEX = /^\d{2}:\d{2}$/

// POST /pbjt — discriminated union per segmen
const pbjtMkBodySchema = z.object({
  segmenPbjt: z.literal('MK'),
  jenisUsaha: z.string().max(100).optional(),
  kapasitasKursi: z.number().int().positive().optional(),
  jamBuka: z.string().regex(TIME_REGEX).optional(),
  jamTutup: z.string().regex(TIME_REGEX).optional(),
  estimasiOmzetHarian: z.string().optional(),
  menyediakanAlkohol: z.boolean().optional().default(false),
})

const pbjtHtBodySchema = z.object({
  segmenPbjt: z.literal('HT'),
  jenisPenginapan: z.string().max(100).optional(),
  jumlahKamar: z.number().int().positive().optional(),
  bintang: z.number().int().min(1).max(5).optional(),
  jamCheckIn: z.string().regex(TIME_REGEX).optional(),
  jamCheckOut: z.string().regex(TIME_REGEX).optional(),
  estimasiOmzetHarian: z.string().optional(),
})

const pbjtHbBodySchema = z.object({
  segmenPbjt: z.literal('HB'),
  jenisHiburan: z.string().max(100).optional(),
  kapasitas: z.number().int().positive().optional(),
  jamBuka: z.string().regex(TIME_REGEX).optional(),
  jamTutup: z.string().regex(TIME_REGEX).optional(),
  estimasiOmzetHarian: z.string().optional(),
  tarifTerendah: z.string().optional(),
})

const pbjtPkBodySchema = z.object({
  segmenPbjt: z.literal('PK'),
  jenisParkir: z.string().max(100).optional(),
  kapasitasMobil: z.number().int().nonnegative().optional(),
  kapasitasMotor: z.number().int().nonnegative().optional(),
  estimasiOmzetHarian: z.string().optional(),
  tarifMobil: z.string().optional(),
  tarifMotor: z.string().optional(),
})

const pbjtLsBodySchema = z.object({
  segmenPbjt: z.literal('LS'),
  sumberListrik: z.string().max(100).optional(),
  dayaTersambungKva: z.string().optional(),
  estimasiPenggunaanKwhBulan: z.string().optional(),
})

const pbjtBodySchema = z.discriminatedUnion('segmenPbjt', [
  pbjtMkBodySchema,
  pbjtHtBodySchema,
  pbjtHbBodySchema,
  pbjtPkBodySchema,
  pbjtLsBodySchema,
])

// ── Non-PBJT detail schemas ─────────────────────────────────────────────────

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

const detailReklSchema = z.object({
  jenisDetail: z.literal('REKL'),
  judulReklame: z.string().max(300).optional(),
  jenisKonstruksi: z.enum(['baru', 'lama', 'renovasi']).optional(),
  ukuranPanjang: z.string().optional(),
  ukuranLebar: z.string().optional(),
  luasTotal: z.string().optional(),
  nilaiSewa: z.string().optional(),
  lamaPemasanganHari: z.number().int().positive().optional(),
  tanggalPasang: z.string().regex(DATE_REGEX, 'Format YYYY-MM-DD').optional(),
  tanggalLepas: z.string().regex(DATE_REGEX, 'Format YYYY-MM-DD').optional(),
})

const detailAirThSchema = z.object({
  jenisDetail: z.literal('AIR-TH'),
  adaAlatPengukur: z.boolean().optional(),
  tipeKriteriaAir: z.string().max(100).optional(),
  kelompokUsaha: z.string().max(100).optional(),
  kedalamanSumurMeter: z.string().optional(),
  estimasiVolumeM3Bulan: z.string().optional(),
  estimasiOmzetUsaha: z.string().optional(),
})

const detailSbwSchema = z.object({
  jenisDetail: z.literal('SBW'),
  tipeSarang: z.enum(['buatan', 'alam']).optional(),
  luasGedungM2: z.string().optional(),
  jumlahLantai: z.number().int().positive().optional(),
  estimasiProduksiKgBulan: z.string().optional(),
  hargaPerKg: z.string().optional(),
})

const detailBphtbSchema = z.object({
  jenisDetail: z.literal('BPHTB'),
  luasTanahM2: z.string().optional(),
  luasBangunanM2: z.string().optional(),
  njopTanah: z.string().optional(),
  njopBangunan: z.string().optional(),
  njopTotal: z.string().optional(),
  jenisTanah: z.string().max(100).optional(),
  jenisPenggunaanBangunan: z.string().max(100).optional(),
  jenisTransaksi: z.enum(['jual beli', 'hibah', 'wasiat', 'lelang', 'waris', 'tukar-menukar']).optional(),
  namaPihakKedua: z.string().max(200).optional(),
  nikPihakKedua: z.string().length(16).optional(),
  alamatPihakKedua: z.string().max(500).optional(),
})

const detailMblbSchema = z.object({
  jenisDetail: z.literal('MBLB'),
  jenisMineral: z.string().max(100).optional(),
  lokasiTambang: z.string().max(300).optional(),
  luasAreaTambang: z.string().optional(),
  volumeProduksiM3Bulan: z.string().optional(),
  izinUsahaNomor: z.string().max(100).optional(),
  estimasiOmzetBulan: z.string().optional(),
})

const detailOpsPkbSchema = z.object({
  jenisDetail: z.literal('OPS-PKB'),
  jenisKendaraan: z.string().max(100).optional(),
  noPolisi: z.string().max(20).optional(),
  merekKendaraan: z.string().max(100).optional(),
  tahunKendaraan: z.number().int().min(1900).max(2100).optional(),
  ccMesin: z.number().int().positive().optional(),
  bobotKendaraanKg: z.number().int().positive().optional(),
})

const detailOpsBbnkbSchema = z.object({
  jenisDetail: z.literal('OPS-BBNKB'),
  jenisKendaraan: z.string().max(100).optional(),
  noPolisi: z.string().max(20).optional(),
  merekKendaraan: z.string().max(100).optional(),
  tahunKendaraan: z.number().int().min(1900).max(2100).optional(),
  statusKendaraan: z.enum(['baru', 'bekas']).optional(),
  namaPenjual: z.string().max(200).optional(),
  nikPenjual: z.string().length(16).optional(),
  alamatPenjual: z.string().max(500).optional(),
})

const detailOpsMblbSchema = z.object({
  jenisDetail: z.literal('OPS-MBLB'),
  jenisMineral: z.string().max(100).optional(),
  volumeProduksiM3Bulan: z.string().optional(),
  estimasiOmzetBulan: z.string().optional(),
  asalDaerah: z.string().max(200).optional(),
})

const nonPbjtDetailBodySchema = z.discriminatedUnion('jenisDetail', [
  detailReklSchema,
  detailAirThSchema,
  detailSbwSchema,
  detailBphtbSchema,
  detailMblbSchema,
  detailOpsPkbSchema,
  detailOpsBbnkbSchema,
  detailOpsMblbSchema,
])

// PATCH /detail — all fields optional, jenisDetail NOT required (taken from existing record)
const updateNonPbjtDetailBodySchema = z.object({
  // REKL
  judulReklame: z.string().max(300).optional(),
  jenisKonstruksi: z.enum(['baru', 'lama', 'renovasi']).optional(),
  ukuranPanjang: z.string().optional(),
  ukuranLebar: z.string().optional(),
  luasTotal: z.string().optional(),
  nilaiSewa: z.string().optional(),
  lamaPemasanganHari: z.number().int().positive().optional(),
  tanggalPasang: z.string().regex(DATE_REGEX).optional(),
  tanggalLepas: z.string().regex(DATE_REGEX).optional(),
  // AIR-TH
  adaAlatPengukur: z.boolean().optional(),
  tipeKriteriaAir: z.string().max(100).optional(),
  kelompokUsaha: z.string().max(100).optional(),
  kedalamanSumurMeter: z.string().optional(),
  estimasiVolumeM3Bulan: z.string().optional(),
  estimasiOmzetUsaha: z.string().optional(),
  // SBW
  tipeSarang: z.enum(['buatan', 'alam']).optional(),
  luasGedungM2: z.string().optional(),
  jumlahLantai: z.number().int().positive().optional(),
  estimasiProduksiKgBulan: z.string().optional(),
  hargaPerKg: z.string().optional(),
  // BPHTB
  luasTanahM2: z.string().optional(),
  luasBangunanM2: z.string().optional(),
  njopTanah: z.string().optional(),
  njopBangunan: z.string().optional(),
  njopTotal: z.string().optional(),
  jenisTanah: z.string().max(100).optional(),
  jenisPenggunaanBangunan: z.string().max(100).optional(),
  jenisTransaksi: z.enum(['jual beli', 'hibah', 'wasiat', 'lelang', 'waris', 'tukar-menukar']).optional(),
  namaPihakKedua: z.string().max(200).optional(),
  nikPihakKedua: z.string().length(16).optional(),
  alamatPihakKedua: z.string().max(500).optional(),
  // MBLB / OPS-MBLB
  jenisMineral: z.string().max(100).optional(),
  lokasiTambang: z.string().max(300).optional(),
  luasAreaTambang: z.string().optional(),
  volumeProduksiM3Bulan: z.string().optional(),
  izinUsahaNomor: z.string().max(100).optional(),
  estimasiOmzetBulan: z.string().optional(),
  asalDaerah: z.string().max(200).optional(),
  // OPS-PKB / OPS-BBNKB
  jenisKendaraan: z.string().max(100).optional(),
  noPolisi: z.string().max(20).optional(),
  merekKendaraan: z.string().max(100).optional(),
  tahunKendaraan: z.number().int().min(1900).max(2100).optional(),
  ccMesin: z.number().int().positive().optional(),
  bobotKendaraanKg: z.number().int().positive().optional(),
  statusKendaraan: z.enum(['baru', 'bekas']).optional(),
  namaPenjual: z.string().max(200).optional(),
  nikPenjual: z.string().length(16).optional(),
  alamatPenjual: z.string().max(500).optional(),
})

// PATCH /pbjt — all fields optional (segment determined from existing record)
const updatePbjtBodySchema = z.object({
  jenisUsaha: z.string().max(100).optional(),
  kapasitasKursi: z.number().int().positive().optional(),
  jamBuka: z.string().regex(TIME_REGEX).optional(),
  jamTutup: z.string().regex(TIME_REGEX).optional(),
  estimasiOmzetHarian: z.string().optional(),
  menyediakanAlkohol: z.boolean().optional(),
  jenisPenginapan: z.string().max(100).optional(),
  jumlahKamar: z.number().int().positive().optional(),
  bintang: z.number().int().min(1).max(5).optional(),
  jamCheckIn: z.string().regex(TIME_REGEX).optional(),
  jamCheckOut: z.string().regex(TIME_REGEX).optional(),
  jenisHiburan: z.string().max(100).optional(),
  kapasitas: z.number().int().positive().optional(),
  tarifTerendah: z.string().optional(),
  jenisParkir: z.string().max(100).optional(),
  kapasitasMobil: z.number().int().nonnegative().optional(),
  kapasitasMotor: z.number().int().nonnegative().optional(),
  tarifMobil: z.string().optional(),
  tarifMotor: z.string().optional(),
  sumberListrik: z.string().max(100).optional(),
  dayaTersambungKva: z.string().optional(),
  estimasiPenggunaanKwhBulan: z.string().optional(),
})

// ── Error Handler ─────────────────────────────────────────────────────────────

function handleObjekError(err: unknown, reply: FastifyReply) {
  if (err instanceof ObjekServiceError) {
    const statusMap: Record<string, number> = {
      NOT_FOUND: 404,
      CONFLICT: 409,
      FORBIDDEN: 403,
      VALIDATION_ERROR: 400,
      INVALID_TRANSITION: 400,
    }
    const httpStatus = statusMap[err.code] ?? 500
    return reply.code(httpStatus).send({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    })
  }
  throw err
}

// ── Route Plugin ──────────────────────────────────────────────────────────────

export async function objekPajakRoute(app: FastifyInstance): Promise<void> {
  /**
   * POST /api/v1/objek-pajak
   * Register a new objek pajak with GPS coordinates.
   */
  app.post(
    '/api/v1/objek-pajak',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parse = registerObjekBodySchema.safeParse(request.body)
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

      const deviceId = (request.headers['x-device-id'] as string | undefined) ?? null

      try {
        const objek = await objekService.registerObjek({
          ...parse.data,
          deviceId: deviceId ?? undefined,
          createdBy: request.user.id,
        })
        return reply.code(201).send({ success: true, data: objek })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/objek-pajak
   * List objek with filters and pagination.
   */
  app.get<{ Querystring: z.infer<typeof listObjekQuerySchema> }>(
    '/api/v1/objek-pajak',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parse = listObjekQuerySchema.safeParse(request.query)
      if (!parse.success) {
        return reply.code(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details: parse.error.errors.map((e) => ({
              path: e.path.join('.'),
              message: e.message,
            })),
          },
        })
      }

      try {
        const result = await objekService.listObjek({
          page: parse.data.page,
          limit: parse.data.limit,
          wpId: parse.data.wp_id,
          jenisPajakKode: parse.data.jenis_pajak,
          kodeKecamatan: parse.data.kecamatan,
          status: parse.data.status,
        })
        return reply.send({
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
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/objek-pajak/:id
   * Get full objek detail.
   */
  app.get<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      try {
        const objek = await objekService.getObjekById(request.params.id)
        return reply.send({ success: true, data: objek })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/objek-pajak/:id/status
   * Change objek status (SUPERVISOR+ only).
   */
  app.post<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/status',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const parse = changeStatusBodySchema.safeParse(request.body)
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
        const updated = await objekService.changeObjekStatus(request.params.id, {
          status: parse.data.status,
          alasan: parse.data.alasan,
          actorId: request.user.id,
          actorRole: request.user.role,
        })
        return reply.send({ success: true, data: updated })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * GET /api/v1/objek-pajak/:id/riwayat
   * Get status change history for an objek.
   */
  app.get<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/riwayat',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      try {
        const riwayat = await objekService.getObjekRiwayat(request.params.id)
        return reply.send({ success: true, data: riwayat })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/objek-pajak/:id/pbjt
   * Create PBJT detail for an objek.
   */
  app.post<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/pbjt',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const parse = pbjtBodySchema.safeParse(request.body)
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
        const pbjt = await objekService.addPbjtDetail(request.params.id, parse.data)
        return reply.code(201).send({ success: true, data: pbjt })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * PATCH /api/v1/objek-pajak/:id/pbjt
   * Update PBJT detail for an objek.
   */
  app.patch<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/pbjt',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const parse = updatePbjtBodySchema.safeParse(request.body)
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
        const pbjt = await objekService.updatePbjtDetail(request.params.id, parse.data)
        return reply.send({ success: true, data: pbjt })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/objek-pajak/:id/detail
   * Create non-PBJT detail for an objek (REKL, AIR-TH, SBW, BPHTB, MBLB, OPS-*).
   */
  app.post<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/detail',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const parse = nonPbjtDetailBodySchema.safeParse(request.body)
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
        const detail = await objekService.addNonPbjtDetail(request.params.id, parse.data as Parameters<typeof objekService.addNonPbjtDetail>[1])
        return reply.code(201).send({ success: true, data: detail })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * PATCH /api/v1/objek-pajak/:id/detail
   * Update non-PBJT detail for an objek.
   */
  app.patch<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/detail',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const parse = updateNonPbjtDetailBodySchema.safeParse(request.body)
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
        const detail = await objekService.updateNonPbjtDetail(request.params.id, parse.data)
        return reply.send({ success: true, data: detail })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )

  /**
   * POST /api/v1/objek-pajak/:id/foto
   * Upload photos (multipart/form-data) for an objek.
   * Max 5 files, 5MB each, JPEG/PNG only.
   */
  app.post<{ Params: { id: string } }>(
    '/api/v1/objek-pajak/:id/foto',
    { preHandler: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params

      // Collect multipart files
      const savedUrls: string[] = []
      try {
        // @ts-ignore — fastify-multipart adds files() to the request
        const parts = request.files({ limits: { fileSize: 5 * 1024 * 1024, files: 5 } })

        for await (const part of parts) {
          const chunks: Buffer[] = []
          for await (const chunk of part.file) {
            chunks.push(chunk)
          }
          const data = Buffer.concat(chunks)

          // Check for truncation (file too large)
          if (part.file.truncated) {
            return reply.code(400).send({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: 'Ukuran file melebihi batas 5MB' },
            })
          }

          const saved = await saveObjekFoto(id, {
            filename: part.filename,
            mimetype: part.mimetype,
            data,
          })
          savedUrls.push(saved.url)
        }
      } catch (err) {
        if (err instanceof FileStorageError) {
          return reply.code(400).send({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: err.message },
          })
        }
        throw err
      }

      try {
        const updated = await objekService.addFotoToObjek(id, savedUrls, request.user.id)
        return reply.send({ success: true, data: updated })
      } catch (err) {
        return handleObjekError(err, reply)
      }
    },
  )
}
