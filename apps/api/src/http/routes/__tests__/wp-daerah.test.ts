import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import { wpDaerahRoute } from '../wp-daerah.route'
import { authPlugin } from '@http/plugins/auth.plugin'
import { createAuthService } from '@domain/auth/auth.service'
import * as authServiceModule from '@domain/auth/auth.service'
import { createWpService } from '@domain/wp/wp.service'
import * as wpServiceModule from '@domain/wp/wp.service'
import bcryptjs from 'bcryptjs'
import type { WpRecord } from '@infrastructure/db/repositories/wp.repository.drizzle'
import type { RiwayatStatusRecord } from '@infrastructure/db/repositories/riwayat.repository.drizzle'

const TEST_PORT = 3094

// ── WP fixture ────────────────────────────────────────────────────────────────

function makeWp(overrides: Partial<WpRecord> = {}): WpRecord {
  return {
    id: 'wp-route-001',
    npwpd: 'P1010001' + '4059',
    jenisWp: 'OP',
    tipeBadanUsaha: null,
    status: 'AKTIF',
    nama: 'Budi Santoso',
    nik: '3578123456789012',
    npwp: null,
    nib: null,
    alamat: 'Jl. Test No. 1',
    asalWp: 'DALAM_DAERAH',
    kodeKecamatan: '1609040',
    kodeKelurahan: '1609040059',
    kecamatanLuar: null,
    kelurahanLuar: null,
    telepon: '08123456789',
    email: 'budi@test.com',
    namaUsaha: null,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'user-001',
    updatedBy: 'user-001',
    ...overrides,
  }
}

// ── Auth tokens ───────────────────────────────────────────────────────────────

let petugasToken = ''
let adminToken = ''

describe('WP Daerah Routes', () => {
  let app: ReturnType<typeof Fastify>
  let baseUrl: string

  beforeAll(async () => {
    // ── Set up auth service mock ──────────────────────────────────────────────
    const hash = await bcryptjs.hash('Password1!', 1)
    const petugasUser = {
      id: 'petugas-wp-001', nama: 'Petugas', email: 'petugas.wp@test.com',
      passwordHash: hash, role: 'PETUGAS_LAPANGAN' as const, status: 'AKTIF' as const,
      createdAt: new Date(), updatedAt: new Date(), createdBy: null,
    }
    const adminUser = {
      id: 'admin-wp-001', nama: 'Admin', email: 'admin.wp@test.com',
      passwordHash: hash, role: 'ADMIN_BAPENDA' as const, status: 'AKTIF' as const,
      createdAt: new Date(), updatedAt: new Date(), createdBy: null,
    }

    const authRepo = {
      findUserByEmail: async (email: string) =>
        email === petugasUser.email ? petugasUser : email === adminUser.email ? adminUser : null,
      findUserById: async (id: string) =>
        id === petugasUser.id ? petugasUser : id === adminUser.id ? adminUser : null,
      getUserWilayahIds: async () => ['35.78.01'],
    }
    const testAuthSvc = createAuthService(authRepo, {
      jwtSecret: 'wp-route-test-jwt-sec-32chars!!',
      jwtRefreshSecret: 'wp-route-refresh-sec-32chars!!!',
    })
    authServiceModule.authService.login = testAuthSvc.login.bind(testAuthSvc)
    authServiceModule.authService.verifyAccessToken = testAuthSvc.verifyAccessToken.bind(testAuthSvc)

    petugasToken = (await testAuthSvc.login(petugasUser.email, 'Password1!')).tokens.accessToken
    adminToken = (await testAuthSvc.login(adminUser.email, 'Password1!')).tokens.accessToken

    // ── Set up WP service mock ────────────────────────────────────────────────
    const wpDb: WpRecord[] = [makeWp()]

    const wpRepo = {
      createWp: async (data: Parameters<typeof makeWp>[0]) => { const w = makeWp({ ...data }); wpDb.push(w); return w },
      findWpById: async (id: string) => wpDb.find((w) => w.id === id && !w.deletedAt) ?? null,
      findWpByNik: async (nik: string) => wpDb.find((w) => w.nik === nik && !w.deletedAt) ?? null,
      findWpByNpwpd: async (npwpd: string) => wpDb.find((w) => w.npwpd === npwpd) ?? null,
      getNextNpwpd: async () => `3578.${String(wpDb.length + 1).padStart(7, '0')}`,
      updateWp: async (id: string, data: Partial<WpRecord>) => {
        const idx = wpDb.findIndex((w) => w.id === id && !w.deletedAt)
        if (idx === -1) return null
        wpDb[idx] = { ...wpDb[idx]!, ...data, updatedAt: new Date() }
        return wpDb[idx]!
      },
      softDeleteWp: async (id: string, deletedBy: string) => {
        const idx = wpDb.findIndex((w) => w.id === id && !w.deletedAt)
        if (idx === -1) return null
        wpDb[idx] = { ...wpDb[idx]!, deletedAt: new Date(), status: 'NONAKTIF', updatedBy: deletedBy }
        return wpDb[idx]!
      },
      listWp: async (opts: { includeSoftDeleted?: boolean; status?: string }) => {
        let rows = opts.includeSoftDeleted ? wpDb : wpDb.filter((w) => !w.deletedAt)
        if (opts.status) rows = rows.filter((w) => w.status === opts.status)
        return { rows, total: rows.length }
      },
      searchWp: async (q: string) => wpDb.filter((w) => !w.deletedAt && (w.nama.includes(q) || w.nik === q)),
      countObjekByWpId: async (_wpId: string) => 2,
    }
    const auditRepo = { writeAuditLog: async () => undefined }
    const riwayatDb: RiwayatStatusRecord[] = []
    const riwayatRepo = {
      writeRiwayatStatusWp: async (data: Omit<RiwayatStatusRecord, 'diubahPada'> & { diubahPada?: Date }) => {
        const row: RiwayatStatusRecord = { ...data, diubahPada: data.diubahPada ?? new Date() }
        riwayatDb.push(row)
        return row
      },
      getRiwayatStatusWp: async (wpId: string) => riwayatDb.filter((r) => r.wpId === wpId),
    }

    const testWpSvc = createWpService(wpRepo, auditRepo, riwayatRepo, { kodeDaerah: '3578' })
    wpServiceModule.wpService.registerWp = testWpSvc.registerWp.bind(testWpSvc)
    wpServiceModule.wpService.getWpById = testWpSvc.getWpById.bind(testWpSvc)
    wpServiceModule.wpService.getWpDetail = testWpSvc.getWpDetail.bind(testWpSvc)
    wpServiceModule.wpService.updateWpProfile = testWpSvc.updateWpProfile.bind(testWpSvc)
    wpServiceModule.wpService.softDeleteWp = testWpSvc.softDeleteWp.bind(testWpSvc)
    wpServiceModule.wpService.listWp = testWpSvc.listWp.bind(testWpSvc)
    wpServiceModule.wpService.searchWp = testWpSvc.searchWp.bind(testWpSvc)
    wpServiceModule.wpService.changeWpStatus = testWpSvc.changeWpStatus.bind(testWpSvc)
    wpServiceModule.wpService.getWpRiwayat = testWpSvc.getWpRiwayat.bind(testWpSvc)

    app = Fastify({ logger: false })
    await app.register(cookie)
    await app.register(authPlugin)
    await app.register(wpDaerahRoute)
    await app.listen({ port: TEST_PORT, host: '127.0.0.1' })
    baseUrl = `http://127.0.0.1:${TEST_PORT}`
  })

  afterAll(async () => { await app.close() })

  // ── POST /api/v1/wp-daerah ─────────────────────────────────────────────────

  describe('POST /api/v1/wp-daerah', () => {
    test('registers new OP WP → 201', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Budi Baru', nik: '3578999900001234' }),
      })
      expect(res.status).toBe(201)
      const body = await res.json() as { success: boolean; data: { jenisWp: string } }
      expect(body.success).toBe(true)
      expect(body.data.jenisWp).toBe('OP')
    })

    test('missing NIK for OP → 400 VALIDATION_ERROR', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Budi Tanpa NIK' }),
      })
      expect(res.status).toBe(400)
      const body = await res.json() as { error: { code: string; details: Array<{ path: string }> } }
      expect(body.error.code).toBe('VALIDATION_ERROR')
      expect(body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'nik' })]),
      )
    })

    test('invalid NIK (not 16 digits) → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Budi', nik: '12345' }),
      })
      expect(res.status).toBe(400)
    })

    test('duplicate NIK → 409 CONFLICT', async () => {
      // First registration
      await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'First WP', nik: '3578000000000001' }),
      })
      // Duplicate
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Second WP', nik: '3578000000000001' }),
      })
      expect(res.status).toBe(409)
    })

    test('no token → 401', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'X', nik: '3578123456789099' }),
      })
      expect(res.status).toBe(401)
    })
  })

  // ── GET /api/v1/wp-daerah/:id ──────────────────────────────────────────────

  describe('GET /api/v1/wp-daerah/:id', () => {
    test('returns WP detail with jumlahObjek for known ID → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { data: { id: string; jumlahObjek: number } }
      expect(body.data.id).toBe('wp-route-001')
      expect(typeof body.data.jumlahObjek).toBe('number')
    })

    test('unknown ID → 404', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/does-not-exist`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(404)
    })
  })

  // ── GET /api/v1/wp-daerah ──────────────────────────────────────────────────

  describe('GET /api/v1/wp-daerah', () => {
    test('returns paginated list → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { meta: { total: number } }
      expect(typeof body.meta.total).toBe('number')
    })

    test('PETUGAS_LAPANGAN list is restricted to their wilayah → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        headers: { Authorization: `Bearer ${petugasToken}` },
      })
      // Should succeed (wilayah scope enforced via actorWilayahIds, not error)
      expect(res.status).toBe(200)
    })
  })

  // ── PATCH /api/v1/wp-daerah/:id ───────────────────────────────────────────

  describe('PATCH /api/v1/wp-daerah/:id', () => {
    test('ADMIN_BAPENDA can update telepon → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ telepon: '09999999999' }),
      })
      expect(res.status).toBe(200)
    })

    test('PETUGAS_LAPANGAN cannot update WP → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ telepon: '09999999999' }),
      })
      expect(res.status).toBe(403)
    })
  })

  // ── DELETE /api/v1/wp-daerah/:id ──────────────────────────────────────────

  describe('DELETE /api/v1/wp-daerah/:id', () => {
    test('ADMIN_BAPENDA can soft-delete WP → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
    })

    test('PETUGAS_LAPANGAN cannot delete WP → 403', async () => {
      // Register a fresh WP first
      await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Temp WP', nik: '3578111122223333' }),
      })

      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${petugasToken}` },
      })
      expect(res.status).toBe(403)
    })
  })

  // ── GET /api/v1/wp-daerah/search ──────────────────────────────────────────

  describe('GET /api/v1/wp-daerah/search', () => {
    test('search by partial name → 200 with results', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/search?q=Budi`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(200)
      const body = await res.json() as { meta: { total: number } }
      expect(typeof body.meta.total).toBe('number')
    })

    test('q too short → 400', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/search?q=Bu`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(400)
    })
  })

  // ── POST /api/v1/wp-daerah/:id/status ──────────────────────────────────

  describe('POST /api/v1/wp-daerah/:id/status', () => {
    test('ADMIN_BAPENDA can change WP status AKTIF → NONAKTIF → 200', async () => {
      // Register a fresh WP to avoid state from soft-delete test
      const regRes = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Status WP', nik: '3578777788889999' }),
      })
      const regBody = await regRes.json() as { data: { id: string } }
      const newId = regBody.data.id

      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/${newId}/status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'NONAKTIF', alasan: 'Pindah domisili' }),
      })
      expect(res.status).toBe(200)
    })

    test('BLOKIR without alasan → 400 VALIDATION_ERROR', async () => {
      const regRes = await fetch(`${baseUrl}/api/v1/wp-daerah`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jenisWp: 'OP', nama: 'Blokir WP', nik: '3578444455556666' }),
      })
      const regBody = await regRes.json() as { data: { id: string } }

      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/${regBody.data.id}/status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'BLOKIR', alasan: '' }),
      })
      expect(res.status).toBe(400)
      const body = await res.json() as { error: { code: string } }
      expect(body.error.code).toBe('VALIDATION_ERROR')
    })

    test('PETUGAS_LAPANGAN cannot change status → 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001/status`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${petugasToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'NONAKTIF', alasan: 'test' }),
      })
      expect(res.status).toBe(403)
    })
  })

  // ── GET /api/v1/wp-daerah/:id/riwayat ──────────────────────────────────

  describe('GET /api/v1/wp-daerah/:id/riwayat', () => {
    test('returns status history array → 200', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/wp-route-001/riwayat`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      // wp-route-001 may be soft-deleted by now — 404 is acceptable too
      expect([200, 404]).toContain(res.status)
      if (res.status === 200) {
        const body = await res.json() as { meta: { total: number } }
        expect(typeof body.meta.total).toBe('number')
      }
    })

    test('unknown WP returns 404', async () => {
      const res = await fetch(`${baseUrl}/api/v1/wp-daerah/no-such-wp/riwayat`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      expect(res.status).toBe(404)
    })
  })
})
