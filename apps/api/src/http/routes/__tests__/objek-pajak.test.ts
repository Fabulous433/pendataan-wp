import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import { objekPajakRoute } from '../objek-pajak.route'
import { authPlugin } from '@http/plugins/auth.plugin'
import { createAuthService } from '@domain/auth/auth.service'
import * as authServiceModule from '@domain/auth/auth.service'
import { createObjekService } from '@domain/objek/objek.service'
import * as objekServiceModule from '@domain/objek/objek.service'
import bcryptjs from 'bcryptjs'
import type { ObjekRecord } from '@infrastructure/db/repositories/objek.repository.drizzle'
import type { ObjekNonPbjtDetail } from '@domain/objek/objek.service'

const TEST_PORT = 3095

// ── Fixtures ──────────────────────────────────────────────────────────────────

const WP_ID = '11111111-1111-1111-1111-111111111111'
const JP_ID = '22222222-2222-2222-2222-222222222222'
const OBJEK_ID = '33333333-3333-3333-3333-333333333333'

const REK_ID = '44444444-4444-4444-4444-444444444444'

function makeObjek(overrides: Partial<ObjekRecord> = {}): ObjekRecord {
  return {
    id: OBJEK_ID,
    kodeObjek: '19.01.01.0001',
    namaObjek: 'Warung Test',
    wpId: WP_ID,
    jenisPajakId: JP_ID,
    rekeningPajakId: REK_ID,
    status: 'AKTIF',
    koordinat: 'POINT(112.75 -7.25)' as unknown as null,
    alamat: 'Jl. Test No. 1',
    kodeKecamatan: '1609040',
    kodeKelurahan: '1609040059',
    fotoUrls: [],
    deviceId: null,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'user-001',
    updatedBy: 'user-001',
    ...overrides,
  }
}

const JP_PBJT = {
  id: JP_ID,
  kode: 'PBJT-MK',
  nama: 'PBJT Makanan/Minuman',
  warnaHex: '#F97316',
  isPbjt: true,
  aktif: true,
  kodeRekPajak: '19',
  createdAt: new Date(),
}

// ── Tokens ────────────────────────────────────────────────────────────────────

let petugasToken = ''
let supervisorToken = ''
let adminToken = ''

describe('Objek Pajak Routes', () => {
  let app: ReturnType<typeof Fastify>
  let baseUrl: string

  beforeAll(async () => {
    const hash = await bcryptjs.hash('Password1!', 1)

    const petugasUser = {
      id: 'petugas-001', nama: 'Petugas', email: 'petugas@test.com',
      passwordHash: hash, role: 'PETUGAS_LAPANGAN' as const, status: 'AKTIF' as const,
      createdAt: new Date(), updatedAt: new Date(), createdBy: null,
    }
    const supervisorUser = {
      id: 'supervisor-001', nama: 'Supervisor', email: 'supervisor@test.com',
      passwordHash: hash, role: 'SUPERVISOR' as const, status: 'AKTIF' as const,
      createdAt: new Date(), updatedAt: new Date(), createdBy: null,
    }
    const adminUser = {
      id: 'admin-001', nama: 'Admin', email: 'admin@test.com',
      passwordHash: hash, role: 'ADMIN_BAPENDA' as const, status: 'AKTIF' as const,
      createdAt: new Date(), updatedAt: new Date(), createdBy: null,
    }

    const allUsers = [petugasUser, supervisorUser, adminUser]
    const authRepo = {
      findUserByEmail: async (email: string) => allUsers.find((u) => u.email === email) ?? null,
      findUserById: async (id: string) => allUsers.find((u) => u.id === id) ?? null,
      getUserWilayahIds: async () => ['35.78'],
    }
    const testAuthSvc = createAuthService(authRepo, {
      jwtSecret: 'objek-route-test-jwt-sec-32chars!',
      jwtRefreshSecret: 'objek-route-refresh-sec-32chars!',
    })
    authServiceModule.authService.login = testAuthSvc.login.bind(testAuthSvc)
    authServiceModule.authService.verifyAccessToken = testAuthSvc.verifyAccessToken.bind(testAuthSvc)

    petugasToken = (await testAuthSvc.login(petugasUser.email, 'Password1!')).tokens.accessToken
    supervisorToken = (await testAuthSvc.login(supervisorUser.email, 'Password1!')).tokens.accessToken
    adminToken = (await testAuthSvc.login(adminUser.email, 'Password1!')).tokens.accessToken

    // ── In-memory objek store ─────────────────────────────────────────────────
    const objekDb: ObjekRecord[] = [makeObjek()]
    let seqCounter = 2

    const objekRepo = {
      createObjek: async (data: Partial<ObjekRecord> & { koordinatWkt?: string | null }) => {
        const obj = makeObjek({ ...data as Partial<ObjekRecord> })
        objekDb.push(obj)
        return obj
      },
      findObjekById: async (id: string) => objekDb.find((o) => o.id === id && !o.deletedAt) ?? null,
      listObjek: async (opts: { page?: number; limit?: number; kodeKecamatan?: string }) => {
        const page = opts.page ?? 1
        const limit = opts.limit ?? 20
        let rows = objekDb.filter((o) => !o.deletedAt)
        if (opts.kodeKecamatan) rows = rows.filter((o) => o.kodeKecamatan === opts.kodeKecamatan)
        const total = rows.length
        return { rows: rows.slice((page - 1) * limit, page * limit), total }
      },
      getNextKodeObjek: async (kodeJenis: string, kodeWilayahShort: string) =>
        `${kodeJenis}.${kodeWilayahShort}.${String(seqCounter++).padStart(7, '0')}`,
      getNextNopd: async (kodePajak: string, kodeSubPajak: string, kodeRincian: string) =>
        `${kodePajak}.${kodeSubPajak}.${kodeRincian}.${String(seqCounter++).padStart(4, '0')}`,
      updateObjek: async (id: string, data: Partial<ObjekRecord>) => {
        const idx = objekDb.findIndex((o) => o.id === id && !o.deletedAt)
        if (idx === -1) return null
        objekDb[idx] = { ...objekDb[idx]!, ...data, updatedAt: new Date() }
        return objekDb[idx]!
      },
      softDeleteObjek: async (id: string, _deletedBy: string) => {
        const idx = objekDb.findIndex((o) => o.id === id && !o.deletedAt)
        if (idx === -1) return null
        objekDb[idx] = { ...objekDb[idx]!, deletedAt: new Date() }
        return objekDb[idx]!
      },
      countObjekByKecamatan: async () => objekDb.filter((o) => !o.deletedAt).length,
    }
    const wpRepo = { findWpById: async (id: string) => id === WP_ID ? { id: WP_ID, deletedAt: null } : null }
    const jenisPajakRepo = {
      findJenisPajakById: async (id: string) => id === JP_ID ? JP_PBJT : null,
      listJenisPajak: async () => [JP_PBJT],
    }
    const auditRepo = { writeAuditLog: async () => undefined }

    // Rekening pajak store
    const rekeningPajakRepo = {
      findRekeningPajakById: async (id: string) => id === REK_ID ? {
        id: REK_ID,
        kodeRekening: '4.1.01.19.01.0001',
        namaRekening: 'PBJT atas Makanan dan/atau Minuman - Restoran',
        jenisPajakDaerahId: JP_ID,
        kodePajak: '19',
        kodeSubPajak: '01',
        kodeRincian: '01',
        keterangan: null,
        aktif: true,
        createdAt: new Date(),
      } : null,
      listRekeningByJenisPajak: async () => [],
    }

    // PBJT store
    const pbjtDb: Record<string, ReturnType<typeof makePbjtRow>> = {}
    const pbjtRepo = {
      createPbjt: async (data: { id?: string; objekId: string; segmenPbjt: string; kapasitas?: number | null; jamBuka?: string | null; jamTutup?: string | null; estimasiOmzet?: string | null; atributTambahan?: Record<string, unknown> | null }) => {
        const row = makePbjtRow({ ...data })
        pbjtDb[data.objekId] = row
        return row
      },
      findPbjtByObjekId: async (objekId: string) => pbjtDb[objekId] ?? null,
      updatePbjt: async (objekId: string, data: Partial<ReturnType<typeof makePbjtRow>>) => {
        if (!pbjtDb[objekId]) return null
        pbjtDb[objekId] = { ...pbjtDb[objekId]!, ...data, updatedAt: new Date() }
        return pbjtDb[objekId]!
      },
    }

    // Riwayat store
    const riwayatObjekDb: Array<{ id: string; objekId: string; statusLama: string; statusBaru: string; alasan: string; diubahOleh: string; diubahPada: Date }> = []
    const riwayatObjekRepo = {
      writeRiwayatStatusObjek: async (data: { id?: string; objekId: string; statusLama: string; statusBaru: string; alasan: string; diubahOleh: string }) => {
        const row = { ...data, id: data.id ?? crypto.randomUUID(), diubahPada: new Date() }
        riwayatObjekDb.push(row)
        return row
      },
      getRiwayatStatusObjek: async (objekId: string) => riwayatObjekDb.filter((r) => r.objekId === objekId),
    }

    // Other detail store
    const otherDetailDb = new Map<string, ObjekNonPbjtDetail>()
    const otherDetailRepo = {
      createDetail: async (data: Omit<ObjekNonPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
        const row = { ...data, id: data.id ?? crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date() } as ObjekNonPbjtDetail
        otherDetailDb.set(data.objekId, row)
        return row
      },
      findDetailByObjekId: async (objekId: string) => otherDetailDb.get(objekId) ?? null,
      updateDetail: async (objekId: string, _jenisDetail: string, data: Partial<ObjekNonPbjtDetail>) => {
        const existing = otherDetailDb.get(objekId)
        if (!existing) return null
        const updated = { ...existing, ...data, updatedAt: new Date() } as ObjekNonPbjtDetail
        otherDetailDb.set(objekId, updated)
        return updated
      },
    }

    const testSvc = createObjekService(
      objekRepo as Parameters<typeof createObjekService>[0],
      wpRepo,
      jenisPajakRepo,
      auditRepo,
      pbjtRepo as Parameters<typeof createObjekService>[4],
      riwayatObjekRepo as Parameters<typeof createObjekService>[5],
      rekeningPajakRepo as Parameters<typeof createObjekService>[6],
      otherDetailRepo as Parameters<typeof createObjekService>[7],
    )

    objekServiceModule.objekService.registerObjek = testSvc.registerObjek.bind(testSvc)
    objekServiceModule.objekService.getObjekById = testSvc.getObjekById.bind(testSvc)
    objekServiceModule.objekService.listObjek = testSvc.listObjek.bind(testSvc)
    objekServiceModule.objekService.changeObjekStatus = testSvc.changeObjekStatus.bind(testSvc)
    objekServiceModule.objekService.getObjekRiwayat = testSvc.getObjekRiwayat.bind(testSvc)
    objekServiceModule.objekService.addPbjtDetail = testSvc.addPbjtDetail.bind(testSvc)
    objekServiceModule.objekService.updatePbjtDetail = testSvc.updatePbjtDetail.bind(testSvc)
    objekServiceModule.objekService.addFotoToObjek = testSvc.addFotoToObjek.bind(testSvc)
    objekServiceModule.objekService.addNonPbjtDetail = testSvc.addNonPbjtDetail.bind(testSvc)
    objekServiceModule.objekService.updateNonPbjtDetail = testSvc.updateNonPbjtDetail.bind(testSvc)

    app = Fastify({ logger: false })
    await app.register(cookie)
    await app.register(authPlugin)
    await app.register(objekPajakRoute)
    await app.listen({ port: TEST_PORT, host: '127.0.0.1' })
    baseUrl = `http://127.0.0.1:${TEST_PORT}`
  })

  afterAll(async () => { await app.close() })

  // ── POST /api/v1/objek-pajak ───────────────────────────────────────────────

  describe('POST /api/v1/objek-pajak', () => {
    test('registers new objek → 201', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json', 'X-Device-Id': 'device-xyz' },
        body: JSON.stringify({
          wpId: WP_ID,
          jenisPajakId: JP_ID,
          rekeningPajakId: REK_ID,
          namaObjek: 'Warung Baru',
          koordinat: { lat: -7.25, lng: 112.75 },
          kodeWilayah: '35.78.01',
        }),
      })
      expect(res.status).toBe(201)
      const body = await res.json() as { success: boolean; data: { kodeObjek: string } }
      expect(body.success).toBe(true)
      expect(body.data.kodeObjek).toMatch(/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/)
    })

    test('invalid koordinat lat > 6 → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wpId: WP_ID,
          jenisPajakId: JP_ID,
          namaObjek: 'Bad Coords',
          koordinat: { lat: 10, lng: 112.75 },
        }),
      })
      expect(res.status).toBe(400)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wpId: WP_ID, jenisPajakId: JP_ID, namaObjek: 'Test' }),
      })
      expect(res.status).toBe(401)
    })
  })

  // ── GET /api/v1/objek-pajak ────────────────────────────────────────────────

  describe('GET /api/v1/objek-pajak', () => {
    test('returns paginated list → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak?page=1&limit=10`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { success: boolean; meta: { total: number } }
      expect(body.success).toBe(true)
      expect(body.meta).toBeDefined()
    })

    test('PETUGAS_LAPANGAN with valid wilayah → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak?wilayah=35.78`, {
        headers: { Authorization: `Bearer ${petugasToken}` },
      })
      expect(res.status).toBe(200)
    })
  })

  // ── GET /api/v1/objek-pajak/:id ───────────────────────────────────────────

  describe('GET /api/v1/objek-pajak/:id', () => {
    test('returns objek detail → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { data: { id: string; koordinat: { lat: number; lng: number } } }
      expect(body.data.id).toBe(OBJEK_ID)
      expect(body.data.koordinat).toEqual({ lat: -7.25, lng: 112.75 })
    })

    test('unknown id → 404', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/nonexistent`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(404)
    })
  })

  // ── POST /api/v1/objek-pajak/:id/status ───────────────────────────────────

  describe('POST /api/v1/objek-pajak/:id/status', () => {
    test('supervisor can change AKTIF → NONAKTIF', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${supervisorToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'NONAKTIF', alasan: '' }),
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { data: { status: string } }
      expect(body.data.status).toBe('NONAKTIF')
    })

    test('PETUGAS_LAPANGAN → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'NONAKTIF', alasan: '' }),
      })
      expect(res.status).toBe(403)
    })
  })

  // ── GET /api/v1/objek-pajak/:id/riwayat ───────────────────────────────────

  describe('GET /api/v1/objek-pajak/:id/riwayat', () => {
    test('returns riwayat array → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/riwayat`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { data: unknown[] }
      expect(Array.isArray(body.data)).toBe(true)
    })
  })

  // ── POST /api/v1/objek-pajak/:id/pbjt ─────────────────────────────────────

  describe('POST /api/v1/objek-pajak/:id/pbjt', () => {
    test('creates PBJT detail → 201', async () => {
      // Refresh objek to AKTIF state for clean test
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/pbjt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ segmenPbjt: 'MK', kapasitas: 30, jamBuka: '08:00', jamTutup: '22:00' }),
      })
      expect(res.status).toBe(201)
      const body = await res.json() as { data: { segmenPbjt: string } }
      expect(body.data.segmenPbjt).toBe('MK')
    })

    test('invalid segmenPbjt value → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/pbjt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ segmenPbjt: 'INVALID' }),
      })
      expect(res.status).toBe(400)
    })
  })

  // ── POST /api/v1/objek-pajak/:id/detail ───────────────────────────────────

  describe('POST /api/v1/objek-pajak/:id/detail', () => {
    test('creates REKL detail → 201', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenisDetail: 'REKL',
          judulReklame: 'Billboard Test',
          jenisKonstruksi: 'baru',
          ukuranPanjang: '5',
          ukuranLebar: '3',
          luasTotal: '15',
          nilaiSewa: '12000000',
          lamaPemasanganHari: 30,
          tanggalPasang: '2026-01-01',
          tanggalLepas: '2026-01-31',
        }),
      })
      expect(res.status).toBe(201)
      const body = await res.json() as { data: { jenisDetail: string } }
      expect(body.data.jenisDetail).toBe('REKL')
    })

    test('missing jenisDetail → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ judulReklame: 'No jenis' }),
      })
      expect(res.status).toBe(400)
    })

    test('invalid jenisDetail value → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisDetail: 'UNKNOWN' }),
      })
      expect(res.status).toBe(400)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisDetail: 'REKL' }),
      })
      expect(res.status).toBe(401)
    })
  })

  // ── PATCH /api/v1/objek-pajak/:id/detail ──────────────────────────────────

  describe('PATCH /api/v1/objek-pajak/:id/detail', () => {
    test('updates existing detail → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ judulReklame: 'Updated Billboard' }),
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { data: { judulReklame?: string } }
      expect(body.data.judulReklame).toBe('Updated Billboard')
    })

    test('detail not found → 404', async () => {
      const unknownId = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${unknownId}/detail`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ judulReklame: 'X' }),
      })
      expect(res.status).toBe(404)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/objek-pajak/${OBJEK_ID}/detail`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judulReklame: 'Y' }),
      })
      expect(res.status).toBe(401)
    })
  })
})

// ── Helpers ───────────────────────────────────────────────────────────────────

function makePbjtRow(data: {
  id?: string
  objekId: string
  segmenPbjt: string
  kapasitas?: number | null
  jamBuka?: string | null
  jamTutup?: string | null
  estimasiOmzet?: string | null
  atributTambahan?: Record<string, unknown> | null
}) {
  return {
    id: data.id ?? crypto.randomUUID(),
    segmenPbjt: data.segmenPbjt,
    kapasitas: data.kapasitas ?? null,
    jamBuka: data.jamBuka ?? null,
    jamTutup: data.jamTutup ?? null,
    estimasiOmzet: data.estimasiOmzet ?? null,
    atributTambahan: data.atributTambahan ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}
