import { describe, test, expect, mock } from 'bun:test'
import { createWpService, WpServiceError } from '../wp.service'
import type { WpRepository, AuditRepository, RiwayatRepository } from '../wp.service'
import type { WpRecord } from '@infrastructure/db/repositories/wp.repository.drizzle'

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeWpRecord(overrides: Partial<WpRecord> = {}): WpRecord {
  return {
    id: 'wp-001',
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

function makeWpRepo(overrides: Partial<WpRepository> = {}): WpRepository {
  return {
    createWp: mock(async (data) => makeWpRecord({ ...data })),
    findWpById: mock(async () => null),
    findWpByNik: mock(async () => null),
    findWpByNpwpd: mock(async () => null),
    getNextNpwpd: mock(async () => 'P1010001' + '4059'),
    updateWp: mock(async () => null),
    softDeleteWp: mock(async () => null),
    listWp: mock(async () => ({ rows: [], total: 0 })),
    searchWp: mock(async () => []),
    countObjekByWpId: mock(async () => 0),
    ...overrides,
  }
}

function makeAuditRepo(): AuditRepository {
  return {
    writeAuditLog: mock(async () => undefined),
  }
}

function makeRiwayatRepo(overrides: Partial<RiwayatRepository> = {}): RiwayatRepository {
  return {
    writeRiwayatStatusWp: mock(async (data) => ({
      id: crypto.randomUUID(),
      wpId: data.wpId,
      statusLama: data.statusLama,
      statusBaru: data.statusBaru,
      alasan: data.alasan,
      diubahOleh: data.diubahOleh,
      diubahPada: new Date(),
    })),
    getRiwayatStatusWp: mock(async () => []),
    ...overrides,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('WpService', () => {
  describe('registerWp()', () => {
    test('creates OP WP with valid NIK', async () => {
      const wpRepo = makeWpRepo()
      const auditRepo = makeAuditRepo()
      const svc = createWpService(wpRepo, auditRepo, makeRiwayatRepo(), { kodeDaerah: '3578' })

      const result = await svc.registerWp({
        jenisWp: 'OP',
        nama: 'Budi Santoso',
        nik: '3578123456789012',
        createdBy: 'user-001',
      })

      expect(result.jenisWp).toBe('OP')
      expect(wpRepo.createWp).toHaveBeenCalledTimes(1)
      expect(wpRepo.getNextNpwpd).toHaveBeenCalledWith('OP', undefined, '00', '00')
    })

    test('uses kodeKecamatan + kodeKelurahan last 2 digits for NPWPD BPS codes (DALAM_DAERAH)', async () => {
      const wpRepo = makeWpRepo()
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      await svc.registerWp({
        jenisWp: 'OP',
        nama: 'Test WP',
        nik: '1609040059123456',
        asalWp: 'DALAM_DAERAH',
        kodeKecamatan: '1609040',
        kodeKelurahan: '1609040059',
        createdBy: 'user-001',
      })

      expect(wpRepo.getNextNpwpd).toHaveBeenCalledWith('OP', undefined, '40', '59')
    })

    test('uses 0000 suffix for LUAR_DAERAH WP', async () => {
      const wpRepo = makeWpRepo()
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      await svc.registerWp({
        jenisWp: 'BU',
        nama: 'PT Luar Daerah',
        nib: '123456789',
        asalWp: 'LUAR_DAERAH',
        kecamatanLuar: 'Palembang',
        kelurahanLuar: 'Ilir Barat',
        createdBy: 'user-001',
      })

      expect(wpRepo.getNextNpwpd).toHaveBeenCalledWith('BU', undefined, '00', '00')
    })

    test('writes audit log with CREATE action', async () => {
      const wpRepo = makeWpRepo()
      const auditRepo = makeAuditRepo()
      const svc = createWpService(wpRepo, auditRepo, makeRiwayatRepo(), { kodeDaerah: '3578' })

      await svc.registerWp({
        jenisWp: 'OP',
        nama: 'Budi',
        nik: '3578123456789012',
        createdBy: 'user-001',
      })

      expect(auditRepo.writeAuditLog).toHaveBeenCalledTimes(1)
      expect(auditRepo.writeAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'CREATE', entityType: 'wp_daerah' }),
      )
    })

    test('throws VALIDATION_ERROR when OP missing NIK', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.registerWp({ jenisWp: 'OP', nama: 'Budi', createdBy: 'user-001' }),
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
        details: expect.arrayContaining([
          expect.objectContaining({ path: 'nik', message: 'NIK wajib untuk Wajib Pajak Orang Pribadi' }),
        ]),
      })
    })

    test('throws VALIDATION_ERROR for NIK with wrong length', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.registerWp({ jenisWp: 'OP', nama: 'Budi', nik: '12345', createdBy: 'user-001' }),
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
        details: expect.arrayContaining([
          expect.objectContaining({ message: 'NIK harus 16 digit angka' }),
        ]),
      })
    })

    test('throws VALIDATION_ERROR for NIK with non-digit characters', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.registerWp({ jenisWp: 'OP', nama: 'Budi', nik: 'ABCD1234EFGH5678', createdBy: 'user-001' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    })

    test('throws CONFLICT for duplicate NIK', async () => {
      const wpRepo = makeWpRepo({
        findWpByNik: mock(async () => makeWpRecord()),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.registerWp({ jenisWp: 'OP', nama: 'Budi', nik: '3578123456789012', createdBy: 'user-001' }),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
    })

    test('creates BU WP with NIB', async () => {
      const wpRepo = makeWpRepo({
        createWp: mock(async (data) => makeWpRecord({ ...data, jenisWp: 'BU', nib: '123456789', nik: null })),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.registerWp({
        jenisWp: 'BU',
        nama: 'PT Test',
        namaUsaha: 'PT Test',
        nib: '123456789',
        createdBy: 'user-001',
      })

      expect(result.jenisWp).toBe('BU')
    })

    test('throws VALIDATION_ERROR for BU with no NIB or NPWP', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.registerWp({ jenisWp: 'BU', nama: 'PT Test', createdBy: 'user-001' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    })
  })

  describe('getWpById()', () => {
    test('returns WP when found', async () => {
      const wp = makeWpRecord()
      const wpRepo = makeWpRepo({ findWpById: mock(async () => wp) })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.getWpById('wp-001')
      expect(result.id).toBe('wp-001')
    })

    test('throws NOT_FOUND when WP does not exist', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(svc.getWpById('non-existent')).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
  })

  describe('updateWpProfile()', () => {
    test('ADMIN_BAPENDA can update mutable fields', async () => {
      const before = makeWpRecord()
      const after = makeWpRecord({ telepon: '09123456789' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => before),
        updateWp: mock(async () => after),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.updateWpProfile('wp-001', { telepon: '09123456789' }, 'admin-001', 'ADMIN_BAPENDA')
      expect(result.telepon).toBe('09123456789')
    })

    test('PETUGAS_LAPANGAN cannot update WP profile', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.updateWpProfile('wp-001', { telepon: '09123456789' }, 'user-001', 'PETUGAS_LAPANGAN'),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })
  })

  describe('softDeleteWp()', () => {
    test('ADMIN_BAPENDA can soft-delete WP', async () => {
      const wp = makeWpRecord()
      const deleted = makeWpRecord({ deletedAt: new Date(), status: 'NONAKTIF' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        softDeleteWp: mock(async () => deleted),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.softDeleteWp('wp-001', 'admin-001', 'ADMIN_BAPENDA')
      expect(result.deletedAt).not.toBeNull()
    })

    test('PETUGAS_LAPANGAN cannot soft-delete', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(svc.softDeleteWp('wp-001', 'user-001', 'PETUGAS_LAPANGAN')).rejects.toMatchObject({
        code: 'FORBIDDEN',
      })
    })

    test('throws NOT_FOUND for non-existent WP on delete', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(svc.softDeleteWp('non-existent', 'admin-001', 'ADMIN_BAPENDA')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
    })
  })

  describe('listWp()', () => {
    test('returns paginated results', async () => {
      const wpRepo = makeWpRepo({
        listWp: mock(async () => ({ rows: [makeWpRecord()], total: 1 })),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.listWp({ page: 1, limit: 20, actorRole: 'ADMIN_BAPENDA' })
      expect(result.total).toBe(1)
      expect(result.totalPages).toBe(1)
    })

    test('PETUGAS_LAPANGAN cannot use includeDeleted', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(
        svc.listWp({ includeSoftDeleted: true, actorRole: 'PETUGAS_LAPANGAN' }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })
  })

  describe('getWpDetail()', () => {
    test('returns WP with jumlahObjek count', async () => {
      const wp = makeWpRecord()
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        countObjekByWpId: mock(async () => 3),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.getWpDetail('wp-001')
      expect(result.id).toBe('wp-001')
      expect(result.jumlahObjek).toBe(3)
    })

    test('throws NOT_FOUND for invalid ID', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())

      await expect(svc.getWpDetail('no-such-id')).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
  })

  describe('searchWp()', () => {
    test('returns results by name', async () => {
      const wpRepo = makeWpRepo({
        searchWp: mock(async () => [makeWpRecord()]),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const results = await svc.searchWp('Budi')
      expect(results).toHaveLength(1)
      expect(wpRepo.searchWp).toHaveBeenCalledWith('Budi')
    })
  })

  describe('WpServiceError', () => {
    test('is instanceof Error with code and details', () => {
      const err = new WpServiceError('TEST', 'msg', [{ path: 'x', message: 'y' }])
      expect(err).toBeInstanceOf(Error)
      expect(err.code).toBe('TEST')
      expect(err.details).toHaveLength(1)
    })
  })

  // ── Story 2.3: updateWpProfile audit log ──────────────────────────────────

  describe('updateWpProfile() audit', () => {
    test('writes diff-based UPDATE audit log when field changes', async () => {
      const before = makeWpRecord({ telepon: '0811111111' })
      const after = makeWpRecord({ telepon: '0899999999', updatedBy: 'admin-001' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => before),
        updateWp: mock(async () => after),
      })
      const auditRepo = makeAuditRepo()
      const svc = createWpService(wpRepo, auditRepo, makeRiwayatRepo())

      await svc.updateWpProfile('wp-001', { telepon: '0899999999' }, 'admin-001', 'ADMIN_BAPENDA')

      expect(auditRepo.writeAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'UPDATE',
          entityType: 'wp_daerah',
          entityId: 'wp-001',
        }),
      )
    })

    test('does not write audit log when no field actually changes', async () => {
      const wp = makeWpRecord({ telepon: '0811111111' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        updateWp: mock(async () => makeWpRecord({ telepon: '0811111111' })),
      })
      const auditRepo = makeAuditRepo()
      const svc = createWpService(wpRepo, auditRepo, makeRiwayatRepo())

      await svc.updateWpProfile('wp-001', { telepon: '0811111111' }, 'admin-001', 'ADMIN_BAPENDA')
      expect(auditRepo.writeAuditLog).not.toHaveBeenCalled()
    })
  })

  // ── Story 2.4: changeWpStatus ─────────────────────────────────────────────

  describe('changeWpStatus()', () => {
    test('SUPERVISOR can change AKTIF → NONAKTIF', async () => {
      const wp = makeWpRecord({ status: 'AKTIF' })
      const updated = makeWpRecord({ status: 'NONAKTIF' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        updateWp: mock(async () => updated),
      })
      const riwayatRepo = makeRiwayatRepo()
      const svc = createWpService(wpRepo, makeAuditRepo(), riwayatRepo)

      const result = await svc.changeWpStatus('wp-001', {
        status: 'NONAKTIF',
        alasan: 'WP pindah domisili',
        actorId: 'sup-001',
        actorRole: 'SUPERVISOR',
      })
      expect(result.status).toBe('NONAKTIF')
      expect(riwayatRepo.writeRiwayatStatusWp).toHaveBeenCalledTimes(1)
    })

    test('BLOKIR with empty alasan → VALIDATION_ERROR', async () => {
      const wp = makeWpRecord({ status: 'AKTIF' })
      const svc = createWpService(
        makeWpRepo({ findWpById: mock(async () => wp) }),
        makeAuditRepo(),
        makeRiwayatRepo(),
      )

      await expect(
        svc.changeWpStatus('wp-001', { status: 'BLOKIR', alasan: '', actorId: 'adm', actorRole: 'ADMIN_BAPENDA' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    })

    test('SENGKETA with empty alasan → VALIDATION_ERROR', async () => {
      const wp = makeWpRecord({ status: 'AKTIF' })
      const svc = createWpService(
        makeWpRepo({ findWpById: mock(async () => wp) }),
        makeAuditRepo(),
        makeRiwayatRepo(),
      )

      await expect(
        svc.changeWpStatus('wp-001', { status: 'SENGKETA', alasan: '   ', actorId: 'adm', actorRole: 'ADMIN_BAPENDA' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    })

    test('PETUGAS_LAPANGAN cannot change status', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())
      await expect(
        svc.changeWpStatus('wp-001', { status: 'NONAKTIF', alasan: '', actorId: 'u', actorRole: 'PETUGAS_LAPANGAN' }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    })

    test('invalid transition (NONAKTIF → BLOKIR) → INVALID_TRANSITION', async () => {
      const wp = makeWpRecord({ status: 'NONAKTIF' })
      const svc = createWpService(
        makeWpRepo({ findWpById: mock(async () => wp) }),
        makeAuditRepo(),
        makeRiwayatRepo(),
      )

      await expect(
        svc.changeWpStatus('wp-001', { status: 'BLOKIR', alasan: 'x', actorId: 'adm', actorRole: 'ADMIN_BAPENDA' }),
      ).rejects.toMatchObject({ code: 'INVALID_TRANSITION' })
    })

    test('NONAKTIF → AKTIF succeeds (re-activation)', async () => {
      const wp = makeWpRecord({ status: 'NONAKTIF' })
      const updated = makeWpRecord({ status: 'AKTIF' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        updateWp: mock(async () => updated),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const result = await svc.changeWpStatus('wp-001', {
        status: 'AKTIF', alasan: '', actorId: 'adm', actorRole: 'ADMIN_BAPENDA',
      })
      expect(result.status).toBe('AKTIF')
    })

    test('getWpRiwayat returns history rows', async () => {
      const riwayatRepo = makeRiwayatRepo({
        getRiwayatStatusWp: mock(async () => [
          {
            id: 'r1', wpId: 'wp-001',
            statusLama: 'AKTIF' as const, statusBaru: 'NONAKTIF' as const,
            alasan: 'test', diubahOleh: 'admin', diubahPada: new Date(),
          },
        ]),
      })
      const svc = createWpService(
        makeWpRepo({ findWpById: mock(async () => makeWpRecord()) }),
        makeAuditRepo(),
        riwayatRepo,
      )

      const rows = await svc.getWpRiwayat('wp-001')
      expect(rows).toHaveLength(1)
      expect(rows[0]!.statusBaru).toBe('NONAKTIF')
    })
  })

  // ── Story 2.5: softDeleteWp ───────────────────────────────────────────────

  describe('softDeleteWp() — cascade + audit', () => {
    test('writes DELETE audit log with full old_value snapshot', async () => {
      const wp = makeWpRecord()
      const deleted = makeWpRecord({ deletedAt: new Date(), status: 'NONAKTIF' })
      const wpRepo = makeWpRepo({
        findWpById: mock(async () => wp),
        softDeleteWp: mock(async () => deleted),
      })
      const auditRepo = makeAuditRepo()
      const svc = createWpService(wpRepo, auditRepo, makeRiwayatRepo())

      await svc.softDeleteWp('wp-001', 'admin-001', 'ADMIN_BAPENDA')
      expect(auditRepo.writeAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'DELETE', entityType: 'wp_daerah' }),
      )
    })

    test('soft-deleted WP not included in listWp (default)', async () => {
      const activeWp = makeWpRecord()
      const wpRepo = makeWpRepo({
        listWp: mock(async (opts) => ({
          rows: opts.includeSoftDeleted ? [activeWp, makeWpRecord({ deletedAt: new Date() })] : [activeWp],
          total: opts.includeSoftDeleted ? 2 : 1,
        })),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const res = await svc.listWp({ actorRole: 'ADMIN_BAPENDA' })
      expect(res.total).toBe(1)
    })

    test('SUPERADMIN can use includeDeleted → sees soft-deleted', async () => {
      const wpRepo = makeWpRepo({
        listWp: mock(async () => ({ rows: [makeWpRecord(), makeWpRecord({ deletedAt: new Date() })], total: 2 })),
      })
      const svc = createWpService(wpRepo, makeAuditRepo(), makeRiwayatRepo())

      const res = await svc.listWp({ actorRole: 'SUPERADMIN', includeSoftDeleted: true })
      expect(res.total).toBe(2)
    })

    test('getWpById on soft-deleted WP → NOT_FOUND', async () => {
      const svc = createWpService(makeWpRepo(), makeAuditRepo(), makeRiwayatRepo())
      // findWpById returns null for deleted by default (includeSoftDeleted=false)
      await expect(svc.getWpById('deleted-wp-id')).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
  })
})



