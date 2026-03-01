import { describe, test, expect, mock } from 'bun:test'
import { createObjekService, ObjekServiceError } from '../objek.service'
import type {
  ObjekRepository,
  JenisPajakRepository,
  WpRepository,
  AuditRepository,
  PbjtRepository,
  RiwayatObjekRepository,
  RekeningPajakRepository,
  OtherDetailRepository,
  ObjekStatus,
} from '../objek.service'
import type { ObjekRecord } from '@infrastructure/db/repositories/objek.repository.drizzle'
import type { JenisPajakRecord } from '@infrastructure/db/repositories/jenis-pajak.repository.drizzle'

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeObjekRecord(overrides: Partial<ObjekRecord> = {}): ObjekRecord {
  return {
    id: 'objek-001',
    kodeObjek: '19.01.01.0001',
    namaObjek: 'Warung Makan Pak Budi',
    wpId: 'wp-001',
    jenisPajakId: 'jp-001',
    rekeningPajakId: 'rek-001',
    status: 'AKTIF',
    koordinat: 'POINT(112.75 -7.25)' as unknown as null,
    alamat: 'Jl. Test No. 1',
    kodeKecamatan: '1609040',
    kodeKelurahan: '1609040059',
    fotoUrls: [],
    deviceId: 'device-abc',
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'user-001',
    updatedBy: 'user-001',
    ...overrides,
  }
}

function makeJenisPajak(overrides: Partial<JenisPajakRecord> = {}): JenisPajakRecord {
  return {
    id: 'jp-001',
    kode: 'PBJT-MK',
    nama: 'PBJT Makanan/Minuman',
    warnaHex: '#F97316',
    isPbjt: true,
    kodeRekPajak: '19',
    aktif: true,
    createdAt: new Date(),
    ...overrides,
  }
}

function makeObjekRepo(overrides: Partial<ObjekRepository> = {}): ObjekRepository {
  return {
    createObjek: mock(async () => makeObjekRecord()),
    findObjekById: mock(async () => null),
    listObjek: mock(async () => ({ rows: [], total: 0 })),
    getNextKodeObjek: mock(async () => '19.01.01.0001'),
    getNextNopd: mock(async () => '19.01.01.0001'),
    updateObjek: mock(async () => null),
    softDeleteObjek: mock(async () => null),
    countObjekByKecamatan: mock(async () => 0),
    ...overrides,
  }
}

function makeJenisPajakRepo(overrides: Partial<JenisPajakRepository> = {}): JenisPajakRepository {
  return {
    findJenisPajakById: mock(async () => makeJenisPajak()),
    listJenisPajak: mock(async () => [makeJenisPajak()]),
    ...overrides,
  }
}

function makeWpRepo(overrides: Partial<WpRepository> = {}): WpRepository {
  return {
    findWpById: mock(async () => ({ id: 'wp-001', deletedAt: null })),
    ...overrides,
  }
}

function makeAuditRepo(): AuditRepository {
  return {
    writeAuditLog: mock(async () => undefined),
  }
}

function makePbjtRepo(overrides: Partial<PbjtRepository> = {}): PbjtRepository {
  const pbjt = {
    id: 'pbjt-001',
    segmenPbjt: 'MK',
    kapasitas: 20,
    jamBuka: '08:00',
    jamTutup: '22:00',
    estimasiOmzet: '5000000',
    atributTambahan: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  return {
    createPbjt: mock(async () => pbjt),
    findPbjtByObjekId: mock(async () => null),
    updatePbjt: mock(async () => pbjt),
    ...overrides,
  }
}

function makeRiwayatRepo(overrides: Partial<RiwayatObjekRepository> = {}): RiwayatObjekRepository {
  return {
    writeRiwayatStatusObjek: mock(async (data) => ({
      id: crypto.randomUUID(),
      objekId: data.objekId,
      statusLama: data.statusLama,
      statusBaru: data.statusBaru,
      alasan: data.alasan,
      diubahOleh: data.diubahOleh,
      diubahPada: new Date(),
    })),
    getRiwayatStatusObjek: mock(async () => []),
    ...overrides,
  }
}

function makeRekeningPajakRepo(overrides: Partial<RekeningPajakRepository> = {}): RekeningPajakRepository {
  return {
    findRekeningPajakById: mock(async () => ({
      id: 'rek-001',
      kodeRekening: '4.1.01.19.01.0001',
      namaRekening: 'PBJT - Restoran',
      jenisPajakDaerahId: 'jp-001',
      kodePajak: '19',
      kodeSubPajak: '01',
      kodeRincian: '01',
      keterangan: null,
      aktif: true,
      createdAt: new Date(),
    })),
    listRekeningByJenisPajak: mock(async () => []),
    ...overrides,
  }
}

function makeOtherDetailRepo(overrides: Partial<OtherDetailRepository> = {}): OtherDetailRepository {
  return {
    createDetail: mock(async (data) => ({
      ...data,
      id: 'detail-001',
      objekId: (data as { objekId?: string }).objekId ?? 'objek-001',
      createdAt: new Date(),
      updatedAt: new Date(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)),
    findDetailByObjekId: mock(async () => null),
    updateDetail: mock(async () => null),
    ...overrides,
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('ObjekService', () => {
  describe('registerObjek()', () => {
    test('registers objek with valid koordinat and rekening pajak', async () => {
      const objekRepo = makeObjekRepo()
      const svc = createObjekService(
        objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, makeRekeningPajakRepo(),
      )
      const result = await svc.registerObjek({
        wpId: 'wp-001',
        jenisPajakId: 'jp-001',
        rekeningPajakId: 'rek-001',
        namaObjek: 'Warung Test',
        koordinat: { lat: -7.25, lng: 112.75 },
        kodeKecamatan: '1609040',
        kodeKelurahan: '1609040059',
        createdBy: 'user-001',
        actorRole: 'PETUGAS_LAPANGAN',
      })
      expect(result.kodeObjek).toBe('19.01.01.0001')
      expect(objekRepo.createObjek).toHaveBeenCalled()
    })

    test('registers Reklame objek without rekeningPajakId (BB=00, CC=00)', async () => {
      const reklJp = makeJenisPajak({ id: 'jp-rekl', kode: 'REKL', nama: 'Pajak Reklame', isPbjt: false, kodeRekPajak: '09' })
      const reklObjek = makeObjekRecord({ kodeObjek: '09.00.00.0001', rekeningPajakId: null, jenisPajakId: 'jp-rekl' })
      const objekRepo = makeObjekRepo({
        createObjek: mock(async () => reklObjek),
        getNextNopd: mock(async () => '09.00.00.0001'),
      })
      const jenisPajakRepo = makeJenisPajakRepo({ findJenisPajakById: mock(async () => reklJp) })
      const svc = createObjekService(objekRepo, makeWpRepo(), jenisPajakRepo, makeAuditRepo())
      const result = await svc.registerObjek({
        wpId: 'wp-001',
        jenisPajakId: 'jp-rekl',
        namaObjek: 'Reklame Billboard',
        createdBy: 'user-001',
        actorRole: 'ADMIN_BAPENDA',
      })
      expect(result.kodeObjek).toBe('09.00.00.0001')
      expect(objekRepo.getNextNopd).toHaveBeenCalledWith('09', '00', '00')
    })

    test('registers MBLB objek without rekeningPajakId (BB=00, CC=00)', async () => {
      const mblbJp = makeJenisPajak({ id: 'jp-mblb', kode: 'MBLB', nama: 'Pajak MBLB', isPbjt: false, kodeRekPajak: '14' })
      const mblbObjek = makeObjekRecord({ kodeObjek: '14.00.00.0001', rekeningPajakId: null, jenisPajakId: 'jp-mblb' })
      const objekRepo = makeObjekRepo({
        createObjek: mock(async () => mblbObjek),
        getNextNopd: mock(async () => '14.00.00.0001'),
      })
      const jenisPajakRepo = makeJenisPajakRepo({ findJenisPajakById: mock(async () => mblbJp) })
      const svc = createObjekService(objekRepo, makeWpRepo(), jenisPajakRepo, makeAuditRepo())
      const result = await svc.registerObjek({
        wpId: 'wp-001',
        jenisPajakId: 'jp-mblb',
        namaObjek: 'PT Pasir Jaya',
        createdBy: 'user-001',
        actorRole: 'ADMIN_BAPENDA',
      })
      expect(result.kodeObjek).toBe('14.00.00.0001')
    })

    test('throws VALIDATION_ERROR when non-REKL/MBLB missing rekeningPajakId', async () => {
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, makeRekeningPajakRepo(),
      )
      const err = await svc
        .registerObjek({
          wpId: 'wp-001',
          jenisPajakId: 'jp-001',
          // no rekeningPajakId!
          namaObjek: 'Test',
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('throws VALIDATION_ERROR when rekening belongs to different jenis pajak', async () => {
      const wrongRek = makeRekeningPajakRepo({
        findRekeningPajakById: mock(async () => ({
          id: 'rek-wrong',
          kodeRekening: '4.1.01.09.01.0001',
          namaRekening: 'Reklame Papan',
          jenisPajakDaerahId: 'jp-different',  // different jenis pajak
          kodePajak: '09',
          kodeSubPajak: '01',
          kodeRincian: '01',
          keterangan: null,
          aktif: true,
          createdAt: new Date(),
        })),
        listRekeningByJenisPajak: mock(async () => []),
      })
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, wrongRek,
      )
      const err = await svc
        .registerObjek({
          wpId: 'wp-001',
          jenisPajakId: 'jp-001',
          rekeningPajakId: 'rek-wrong',
          namaObjek: 'Test',
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('rejects koordinat outside Indonesia bounds (lat)', async () => {
      const svc = createObjekService(makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      await expect(
        svc.registerObjek({
          wpId: 'wp-001',
          jenisPajakId: 'jp-001',
          namaObjek: 'Test',
          koordinat: { lat: 10, lng: 112 }, // lat > 6
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        }),
      ).rejects.toThrow(ObjekServiceError)
    })

    test('rejects koordinat outside Indonesia bounds (lng)', async () => {
      const svc = createObjekService(makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      await expect(
        svc.registerObjek({
          wpId: 'wp-001',
          jenisPajakId: 'jp-001',
          namaObjek: 'Test',
          koordinat: { lat: -7, lng: 80 }, // lng < 95
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        }),
      ).rejects.toThrow(ObjekServiceError)
    })

    test('throws VALIDATION_ERROR when WP not found', async () => {
      const wpRepo = makeWpRepo({ findWpById: mock(async () => null) })
      const svc = createObjekService(makeObjekRepo(), wpRepo, makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .registerObjek({
          wpId: 'bad-wp',
          jenisPajakId: 'jp-001',
          namaObjek: 'Test',
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('throws VALIDATION_ERROR when jenisPajak not found', async () => {
      const jenisPajakRepo = makeJenisPajakRepo({ findJenisPajakById: mock(async () => null) })
      const svc = createObjekService(makeObjekRepo(), makeWpRepo(), jenisPajakRepo, makeAuditRepo())
      const err = await svc
        .registerObjek({
          wpId: 'wp-001',
          jenisPajakId: 'bad-jp',
          namaObjek: 'Test',
          createdBy: 'user-001',
          actorRole: 'ADMIN_BAPENDA',
        })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('writes audit log on success', async () => {
      const auditRepo = makeAuditRepo()
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), auditRepo,
        undefined, undefined, makeRekeningPajakRepo(),
      )
      await svc.registerObjek({
        wpId: 'wp-001',
        jenisPajakId: 'jp-001',
        rekeningPajakId: 'rek-001',
        namaObjek: 'Test',
        createdBy: 'user-001',
        actorRole: 'ADMIN_BAPENDA',
      })
      expect(auditRepo.writeAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'CREATE', entityType: 'objek_pajak_daerah' }),
      )
    })
  })

  describe('getObjekById()', () => {
    test('returns ObjekDetail with parsed koordinat', async () => {
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const result = await svc.getObjekById('objek-001')
      expect(result.id).toBe('objek-001')
      expect(result.koordinat).toEqual({ lat: -7.25, lng: 112.75 })
      expect(result.jenisPajak).toBeDefined()
    })

    test('throws NOT_FOUND for missing objek', async () => {
      const svc = createObjekService(makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc.getObjekById('missing').catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('NOT_FOUND')
    })
  })

  describe('listObjek()', () => {
    test('returns paginated results', async () => {
      const rows = [makeObjekRecord()]
      const objekRepo = makeObjekRepo({ listObjek: mock(async () => ({ rows, total: 1 })) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const result = await svc.listObjek({ actorRole: 'ADMIN_BAPENDA', page: 1, limit: 20 })
      expect(result.total).toBe(1)
      expect(result.rows).toHaveLength(1)
      expect(result.totalPages).toBe(1)
    })
  })

  describe('addPbjtDetail()', () => {
    test('creates PBJT detail for isPbjt=true objek', async () => {
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const pbjtRepo = makePbjtRepo()
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(), pbjtRepo)
      const result = await svc.addPbjtDetail('objek-001', { segmenPbjt: 'MK', kapasitas: 20 })
      expect(result.segmenPbjt).toBe('MK')
      expect(pbjtRepo.createPbjt).toHaveBeenCalled()
    })

    test('throws VALIDATION_ERROR for non-PBJT jenis pajak', async () => {
      const nonPbjtJp = makeJenisPajak({ isPbjt: false })
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const jenisPajakRepo = makeJenisPajakRepo({ findJenisPajakById: mock(async () => nonPbjtJp) })
      const pbjtRepo = makePbjtRepo()
      const svc = createObjekService(objekRepo, makeWpRepo(), jenisPajakRepo, makeAuditRepo(), pbjtRepo)
      const err = await svc.addPbjtDetail('objek-001', { segmenPbjt: 'MK' }).catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('throws CONFLICT if PBJT already exists', async () => {
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const existingPbjt = {
        id: 'pbjt-001',
        segmenPbjt: 'MK',
        kapasitas: 20,
        jamBuka: null,
        jamTutup: null,
        estimasiOmzet: null,
        atributTambahan: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      const pbjtRepo = makePbjtRepo({ findPbjtByObjekId: mock(async () => existingPbjt) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(), pbjtRepo)
      const err = await svc.addPbjtDetail('objek-001', { segmenPbjt: 'MK' }).catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('CONFLICT')
    })
  })

  describe('addNonPbjtDetail()', () => {
    test('creates REKL detail', async () => {
      const reklJp = makeJenisPajak({ kode: 'REKL', isPbjt: false, kodeRekPajak: '09' })
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const otherDetailRepo = makeOtherDetailRepo()
      const svc = createObjekService(
        objekRepo, makeWpRepo(),
        makeJenisPajakRepo({ findJenisPajakById: mock(async () => reklJp) }),
        makeAuditRepo(), undefined, undefined, undefined, otherDetailRepo,
      )
      const result = await svc.addNonPbjtDetail('objek-001', {
        jenisDetail: 'REKL',
        judulReklame: 'Produk A',
        jenisKonstruksi: null,
        ukuranPanjang: '3',
        ukuranLebar: '2',
        luasTotal: '6',
        nilaiSewa: '5000000',
        lamaPemasanganHari: 30,
        tanggalPasang: '2026-01-01',
        tanggalLepas: '2026-01-31',
      })
      expect(result.jenisDetail).toBe('REKL')
      expect(otherDetailRepo.createDetail).toHaveBeenCalled()
    })

    test('creates BPHTB detail with pihak kedua data', async () => {
      const bphtbJp = makeJenisPajak({ kode: 'BPHTB', isPbjt: false, kodeRekPajak: null })
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const otherDetailRepo = makeOtherDetailRepo()
      const svc = createObjekService(
        objekRepo, makeWpRepo(),
        makeJenisPajakRepo({ findJenisPajakById: mock(async () => bphtbJp) }),
        makeAuditRepo(), undefined, undefined, undefined, otherDetailRepo,
      )
      const result = await svc.addNonPbjtDetail('objek-001', {
        jenisDetail: 'BPHTB',
        luasTanahM2: '200',
        luasBangunanM2: '120',
        njopTanah: '400000000',
        njopBangunan: '250000000',
        njopTotal: '650000000',
        jenisTanah: 'perumahan',
        jenisPenggunaanBangunan: 'rumah tinggal',
        jenisTransaksi: 'jual beli',
        namaPihakKedua: 'Budi Santoso',
        nikPihakKedua: '1671234567890001',
        alamatPihakKedua: 'Jl. Mawar No. 10',
      })
      expect(result.jenisDetail).toBe('BPHTB')
    })

    test('throws NOT_FOUND for missing objek', async () => {
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, undefined, makeOtherDetailRepo(),
      )
      const err = await svc
        .addNonPbjtDetail('missing-id', { jenisDetail: 'REKL', judulReklame: null, jenisKonstruksi: null, ukuranPanjang: null, ukuranLebar: null, luasTotal: null, nilaiSewa: null, lamaPemasanganHari: null, tanggalPasang: null, tanggalLepas: null })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('NOT_FOUND')
    })

    test('throws CONFLICT if detail already exists', async () => {
      const existing = { id: 'det-001', objekId: 'objek-001', jenisDetail: 'REKL' as const, judulReklame: 'X', jenisKonstruksi: null, ukuranPanjang: null, ukuranLebar: null, luasTotal: null, nilaiSewa: null, lamaPemasanganHari: null, tanggalPasang: null, tanggalLepas: null, createdAt: new Date(), updatedAt: new Date() }
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const otherDetailRepo = makeOtherDetailRepo({
        findDetailByObjekId: mock(async () => existing),
      })
      const svc = createObjekService(
        objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, undefined, otherDetailRepo,
      )
      const err = await svc
        .addNonPbjtDetail('objek-001', { jenisDetail: 'REKL', judulReklame: null, jenisKonstruksi: null, ukuranPanjang: null, ukuranLebar: null, luasTotal: null, nilaiSewa: null, lamaPemasanganHari: null, tanggalPasang: null, tanggalLepas: null })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('CONFLICT')
    })

    test('throws VALIDATION_ERROR when otherDetailRepo not configured', async () => {
      const objek = makeObjekRecord()
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .addNonPbjtDetail('objek-001', { jenisDetail: 'REKL', judulReklame: null, jenisKonstruksi: null, ukuranPanjang: null, ukuranLebar: null, luasTotal: null, nilaiSewa: null, lamaPemasanganHari: null, tanggalPasang: null, tanggalLepas: null })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('updateNonPbjtDetail()', () => {
    test('updates existing REKL detail', async () => {
      const existing = { id: 'det-001', objekId: 'objek-001', jenisDetail: 'REKL' as const, judulReklame: 'Old', jenisKonstruksi: null, ukuranPanjang: null, ukuranLebar: null, luasTotal: null, nilaiSewa: null, lamaPemasanganHari: null, tanggalPasang: null, tanggalLepas: null, createdAt: new Date(), updatedAt: new Date() }
      const updated = { ...existing, judulReklame: 'New Title' }
      const otherDetailRepo = makeOtherDetailRepo({
        findDetailByObjekId: mock(async () => existing),
        updateDetail: mock(async () => updated),
      })
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, undefined, otherDetailRepo,
      )
      const result = await svc.updateNonPbjtDetail('objek-001', { judulReklame: 'New Title' })
      expect(result.jenisDetail).toBe('REKL')
      expect(otherDetailRepo.updateDetail).toHaveBeenCalledWith('objek-001', 'REKL', expect.objectContaining({ judulReklame: 'New Title' }))
    })

    test('throws NOT_FOUND if no detail exists', async () => {
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, undefined, undefined, makeOtherDetailRepo(),
      )
      const err = await svc.updateNonPbjtDetail('objek-001', { judulReklame: 'X' }).catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('NOT_FOUND')
    })
  })

  describe('addFotoToObjek()', () => {
    test('changes AKTIF → NONAKTIF', async () => {
      const objek = makeObjekRecord({ status: 'AKTIF' })
      const updatedObjek = makeObjekRecord({ status: 'NONAKTIF' })
      const objekRepo = makeObjekRepo({
        findObjekById: mock(async () => objek),
        updateObjek: mock(async () => updatedObjek),
      })
      const riwayatRepo = makeRiwayatRepo()
      const svc = createObjekService(
        objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
        undefined, riwayatRepo,
      )
      const result = await svc.changeObjekStatus('objek-001', {
        status: 'NONAKTIF', alasan: '', actorId: 'user-001', actorRole: 'SUPERVISOR',
      })
      expect(result.status).toBe('NONAKTIF')
      expect(riwayatRepo.writeRiwayatStatusObjek).toHaveBeenCalled()
    })

    test('throws FORBIDDEN for PETUGAS_LAPANGAN', async () => {
      const svc = createObjekService(
        makeObjekRepo(), makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo(),
      )
      const err = await svc
        .changeObjekStatus('objek-001', { status: 'NONAKTIF', alasan: '', actorId: 'u', actorRole: 'PETUGAS_LAPANGAN' })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('FORBIDDEN')
    })

    test('throws INVALID_TRANSITION for DITUTUP → AKTIF', async () => {
      const objek = makeObjekRecord({ status: 'DITUTUP' })
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .changeObjekStatus('objek-001', { status: 'AKTIF', alasan: '', actorId: 'u', actorRole: 'ADMIN_BAPENDA' })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('INVALID_TRANSITION')
    })

    test('throws VALIDATION_ERROR for SENGKETA without alasan', async () => {
      const objek = makeObjekRecord({ status: 'AKTIF' })
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .changeObjekStatus('objek-001', { status: 'SENGKETA', alasan: '', actorId: 'u', actorRole: 'SUPERVISOR' })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })

    test('throws FORBIDDEN for non-admin trying to un-sengketa', async () => {
      const objek = makeObjekRecord({ status: 'SENGKETA' })
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .changeObjekStatus('objek-001', { status: 'AKTIF', alasan: 'resolved', actorId: 'u', actorRole: 'SUPERVISOR' })
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('FORBIDDEN')
    })
  })

  describe('changeObjekStatus()', () => {
    test('adds foto URLs to objek', async () => {
      const objek = makeObjekRecord({ fotoUrls: [] })
      const updated = makeObjekRecord({ fotoUrls: ['/uploads/objek/objek-001/foto1.jpg'] })
      const objekRepo = makeObjekRepo({
        findObjekById: mock(async () => objek),
        updateObjek: mock(async () => updated),
      })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const result = await svc.addFotoToObjek('objek-001', ['/uploads/objek/objek-001/foto1.jpg'], 'user-001')
      expect(result.fotoUrls).toContain('/uploads/objek/objek-001/foto1.jpg')
    })

    test('throws VALIDATION_ERROR when exceeding 5 foto limit', async () => {
      const existingFotos = ['f1', 'f2', 'f3', 'f4', 'f5']
      const objek = makeObjekRecord({ fotoUrls: existingFotos })
      const objekRepo = makeObjekRepo({ findObjekById: mock(async () => objek) })
      const svc = createObjekService(objekRepo, makeWpRepo(), makeJenisPajakRepo(), makeAuditRepo())
      const err = await svc
        .addFotoToObjek('objek-001', ['f6'], 'user-001')
        .catch((e) => e)
      expect(err).toBeInstanceOf(ObjekServiceError)
      expect(err.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('ObjekServiceError', () => {
    test('has correct name and code', () => {
      const err = new ObjekServiceError('NOT_FOUND', 'test message')
      expect(err.name).toBe('ObjekServiceError')
      expect(err.code).toBe('NOT_FOUND')
      expect(err.message).toBe('test message')
    })
  })
})
