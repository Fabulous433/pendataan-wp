import type { ObjekRecord } from '@infrastructure/db/repositories/objek.repository.drizzle'
import type { ObjekStatus } from '@infrastructure/db/repositories/objek.repository.drizzle'
import type { JenisPajakRecord } from '@infrastructure/db/repositories/jenis-pajak.repository.drizzle'
import type { RekeningPajakRecord } from '@infrastructure/db/repositories/rekening-pajak.repository.drizzle'
import type { WriteAuditLogInput } from '@infrastructure/db/repositories/audit-log.repository.drizzle'
import type { RiwayatStatusObjekRecord } from '@infrastructure/db/repositories/riwayat.repository.drizzle'
import type {
  JenisDetail,
  ObjekNonPbjtDetail,
  ObjekNonPbjtDetailBase,
  DetailRekl,
  DetailAirTh,
  DetailSbw,
  DetailBphtb,
  DetailMblb,
  DetailOpsPkb,
  DetailOpsBbnkb,
  DetailOpsMblb,
} from '@infrastructure/db/repositories/other-detail.repository.drizzle'

export type {
  JenisDetail,
  ObjekNonPbjtDetail,
  ObjekNonPbjtDetailBase,
  DetailRekl,
  DetailAirTh,
  DetailSbw,
  DetailBphtb,
  DetailMblb,
  DetailOpsPkb,
  DetailOpsBbnkb,
  DetailOpsMblb,
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type { ObjekStatus }

export interface Koordinat {
  lat: number
  lng: number
}

// ── PBJT segmen types ────────────────────────────────────────────────────────

export type SegmenPbjt = 'MK' | 'HT' | 'HB' | 'PK' | 'LS'

export interface PbjtDetailBase {
  id: string
  objekId: string
  segmenPbjt: SegmenPbjt
  createdAt: Date
  updatedAt: Date
}

export interface PbjtDetailMk extends PbjtDetailBase {
  segmenPbjt: 'MK'
  jenisUsaha: string | null
  kapasitasKursi: number | null
  jamBuka: string | null
  jamTutup: string | null
  estimasiOmzetHarian: string | null
  menyediakanAlkohol: boolean
}

export interface PbjtDetailHt extends PbjtDetailBase {
  segmenPbjt: 'HT'
  jenisPenginapan: string | null
  jumlahKamar: number | null
  bintang: number | null
  jamCheckIn: string | null
  jamCheckOut: string | null
  estimasiOmzetHarian: string | null
}

export interface PbjtDetailHb extends PbjtDetailBase {
  segmenPbjt: 'HB'
  jenisHiburan: string | null
  kapasitas: number | null
  jamBuka: string | null
  jamTutup: string | null
  estimasiOmzetHarian: string | null
  tarifTerendah: string | null
}

export interface PbjtDetailPk extends PbjtDetailBase {
  segmenPbjt: 'PK'
  jenisParkir: string | null
  kapasitasMobil: number | null
  kapasitasMotor: number | null
  estimasiOmzetHarian: string | null
  tarifMobil: string | null
  tarifMotor: string | null
}

export interface PbjtDetailLs extends PbjtDetailBase {
  segmenPbjt: 'LS'
  sumberListrik: string | null
  dayaTersambungKva: string | null
  estimasiPenggunaanKwhBulan: string | null
}

export type ObjekPbjtDetail = PbjtDetailMk | PbjtDetailHt | PbjtDetailHb | PbjtDetailPk | PbjtDetailLs

export interface ObjekDetail extends Omit<ObjekRecord, 'koordinat'> {
  koordinat: Koordinat | null
  jenisPajak: JenisPajakRecord | null
  pbjt: ObjekPbjtDetail | null
  nonPbjtDetail: ObjekNonPbjtDetail | null
}

export interface RegisterObjekInput {
  wpId: string
  jenisPajakId: string
  rekeningPajakId?: string  // required for non-REKL/MBLB, null for REKL/MBLB
  namaObjek: string
  koordinat?: Koordinat
  alamat?: string
  // Lokasi objek pajak → FK ke ref_wilayah (kode PATDA)
  kodeKecamatan?: string
  kodeKelurahan?: string
  deviceId?: string
  createdBy: string
  actorRole?: string
}

export interface ListObjekOptions {
  page?: number
  limit?: number
  wpId?: string
  jenisPajakId?: string
  jenisPajakKode?: string
  kodeKecamatan?: string
  status?: ObjekStatus
  actorRole?: string
}

// ── Repository interfaces ─────────────────────────────────────────────────────

export interface ObjekRepository {
  createObjek(
    data: Omit<ObjekRecord, 'koordinat' | 'createdAt' | 'updatedAt' | 'deletedAt'> & {
      koordinatWkt?: string | null
      fotoUrls?: string[]
    },
  ): Promise<ObjekRecord>
  findObjekById(id: string, includeSoftDeleted?: boolean): Promise<ObjekRecord | null>
  listObjek(options: {
    page?: number
    limit?: number
    wpId?: string
    jenisPajakId?: string
    jenisPajakKode?: string
    kodeKecamatan?: string
    status?: ObjekStatus
    includeSoftDeleted?: boolean
  }): Promise<{ rows: ObjekRecord[]; total: number }>
  getNextKodeObjek(kodeJenis: string, kodeWilayahShort: string): Promise<string>
  getNextNopd(kodePajak: string, kodeSubPajak: string, kodeRincian: string): Promise<string>
  updateObjek(
    id: string,
    data: Partial<Pick<ObjekRecord, 'namaObjek' | 'alamat' | 'kodeKecamatan' | 'kodeKelurahan' | 'fotoUrls' | 'deviceId' | 'status' | 'updatedBy'>> & {
      koordinatWkt?: string | null
    },
  ): Promise<ObjekRecord | null>
  softDeleteObjek(id: string, deletedBy: string): Promise<ObjekRecord | null>
  countObjekByKecamatan(kodeKecamatan: string): Promise<number>
}

export interface JenisPajakRepository {
  findJenisPajakById(id: string): Promise<JenisPajakRecord | null>
  listJenisPajak(aktifOnly?: boolean): Promise<JenisPajakRecord[]>
}

export interface WpRepository {
  findWpById(id: string, includeSoftDeleted?: boolean): Promise<{ id: string; deletedAt: Date | null } | null>
}

export interface RekeningPajakRepository {
  findRekeningPajakById(id: string): Promise<RekeningPajakRecord | null>
  listRekeningByJenisPajak(jenisPajakDaerahId: string, aktifOnly?: boolean): Promise<RekeningPajakRecord[]>
}

export interface AuditRepository {
  writeAuditLog(input: WriteAuditLogInput): Promise<void>
}

export interface PbjtRepository {
  createPbjt(
    data: Omit<ObjekPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): Promise<ObjekPbjtDetail>
  findPbjtByObjekId(objekId: string): Promise<ObjekPbjtDetail | null>
  updatePbjt(
    objekId: string,
    segmenPbjt: SegmenPbjt,
    data: Partial<Omit<ObjekPbjtDetail, 'id' | 'objekId' | 'segmenPbjt' | 'createdAt' | 'updatedAt'>>,
  ): Promise<ObjekPbjtDetail | null>
}

export interface OtherDetailRepository {
  createDetail(
    data: Omit<ObjekNonPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): Promise<ObjekNonPbjtDetail>
  findDetailByObjekId(objekId: string): Promise<ObjekNonPbjtDetail | null>
  updateDetail(
    objekId: string,
    jenisDetail: JenisDetail,
    data: Partial<Omit<ObjekNonPbjtDetail, 'id' | 'objekId' | 'jenisDetail' | 'createdAt' | 'updatedAt'>>,
  ): Promise<ObjekNonPbjtDetail | null>
}

export interface RiwayatObjekRepository {
  writeRiwayatStatusObjek(data: {
    id?: string
    objekId: string
    statusLama: ObjekStatus
    statusBaru: ObjekStatus
    alasan: string
    diubahOleh: string
  }): Promise<RiwayatStatusObjekRecord>
  getRiwayatStatusObjek(objekId: string): Promise<RiwayatStatusObjekRecord[]>
}

// ── Errors ────────────────────────────────────────────────────────────────────

export class ObjekServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'ObjekServiceError'
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Parse PostGIS WKT "POINT(lng lat)" → Koordinat or null.
 */
export function parseKoordinat(wkt: unknown): Koordinat | null {
  if (typeof wkt !== 'string') return null
  const m = wkt.match(/^POINT\(([+-]?\d+\.?\d*)\s+([+-]?\d+\.?\d*)\)$/i)
  if (!m) return null
  return { lng: parseFloat(m[1]!), lat: parseFloat(m[2]!) }
}

/**
 * Build WKT "POINT(lng lat)" from Koordinat.
 */
function toWkt(k: Koordinat): string {
  return `POINT(${k.lng} ${k.lat})`
}

/**
 * Indonesia bounds validation.
 * lat: -11 to 6, lng: 95 to 141
 */
function validateKoordinat(k: Koordinat): boolean {
  return k.lat >= -11 && k.lat <= 6 && k.lng >= 95 && k.lng <= 141
}

// Jenis pajak that use generic NOPD (BB=00, CC=00) because they are not
// bound to a single rekening pajak
const NOPD_GENERIC_KODE = new Set(['REKL', 'MBLB'])

// ── Valid status transitions ──────────────────────────────────────────────────

const VALID_OBJEK_TRANSITIONS: Record<ObjekStatus, ObjekStatus[]> = {
  AKTIF: ['NONAKTIF', 'SENGKETA', 'DITUTUP'],
  NONAKTIF: ['AKTIF', 'DITUTUP'],
  SENGKETA: ['AKTIF'],
  DITUTUP: [],
}

const ALASAN_REQUIRED: ObjekStatus[] = ['SENGKETA', 'DITUTUP']

// ── Service Factory ───────────────────────────────────────────────────────────

export function createObjekService(
  objekRepo: ObjekRepository,
  wpRepo: WpRepository,
  jenisPajakRepo: JenisPajakRepository,
  auditRepo: AuditRepository,
  pbjtRepo?: PbjtRepository,
  riwayatObjekRepo?: RiwayatObjekRepository,
  rekeningPajakRepo?: RekeningPajakRepository,
  otherDetailRepo?: OtherDetailRepository,
) {
  async function registerObjek(input: RegisterObjekInput): Promise<ObjekDetail> {
    // 1. Validate coordinator bounds
    if (input.koordinat && !validateKoordinat(input.koordinat)) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'Koordinat di luar batas wilayah Indonesia', [
        { path: 'koordinat', message: 'Koordinat harus berada dalam batas wilayah Indonesia (lat -11..6, lng 95..141)' },
      ])
    }

    // 2. Validate WP exists
    const wp = await wpRepo.findWpById(input.wpId)
    if (!wp || wp.deletedAt !== null) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'WP tidak ditemukan', [
        { path: 'wpId', message: 'WP tidak ditemukan atau telah dihapus' },
      ])
    }

    // 3. Validate jenis_pajak exists
    const jenisPajak = await jenisPajakRepo.findJenisPajakById(input.jenisPajakId)
    if (!jenisPajak) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'Jenis pajak tidak ditemukan', [
        { path: 'jenisPajakId', message: 'Jenis pajak tidak ditemukan' },
      ])
    }

    // 4. (Wilayah scope check removed — petugas scoping tidak digunakan)

    // 5. Determine NOPD components (AA.BB.CC) based on jenis pajak
    const isGenericNopd = NOPD_GENERIC_KODE.has(jenisPajak.kode)
    let kodePajak: string
    let kodeSubPajak: string
    let kodeRincian: string
    let rekeningPajakId: string | null = null

    if (isGenericNopd) {
      // Reklame & MBLB: use kodeRekPajak from jenis_pajak, BB=00, CC=00
      if (!jenisPajak.kodeRekPajak) {
        throw new ObjekServiceError('VALIDATION_ERROR', 'Kode rekening pajak belum dikonfigurasi untuk jenis pajak ini', [
          { path: 'jenisPajakId', message: `Jenis pajak '${jenisPajak.kode}' belum memiliki kodeRekPajak` },
        ])
      }
      kodePajak = jenisPajak.kodeRekPajak
      kodeSubPajak = '00'
      kodeRincian = '00'
    } else {
      // All other pajak: must select a specific rekening pajak
      if (!input.rekeningPajakId) {
        throw new ObjekServiceError('VALIDATION_ERROR', 'Rekening pajak wajib dipilih untuk jenis pajak ini', [
          { path: 'rekeningPajakId', message: 'rekeningPajakId wajib diisi' },
        ])
      }
      if (!rekeningPajakRepo) {
        throw new ObjekServiceError('VALIDATION_ERROR', 'RekeningPajakRepository belum dikonfigurasi')
      }
      const rekening = await rekeningPajakRepo.findRekeningPajakById(input.rekeningPajakId)
      if (!rekening) {
        throw new ObjekServiceError('VALIDATION_ERROR', 'Rekening pajak tidak ditemukan', [
          { path: 'rekeningPajakId', message: 'Rekening pajak tidak ditemukan' },
        ])
      }
      // Validate that the selected rekening belongs to the chosen jenis pajak
      if (rekening.jenisPajakDaerahId !== input.jenisPajakId) {
        throw new ObjekServiceError('VALIDATION_ERROR', 'Rekening pajak tidak sesuai dengan jenis pajak yang dipilih', [
          { path: 'rekeningPajakId', message: 'Rekening pajak bukan milik jenis pajak yang dipilih' },
        ])
      }
      kodePajak = rekening.kodePajak
      kodeSubPajak = rekening.kodeSubPajak
      kodeRincian = rekening.kodeRincian
      rekeningPajakId = rekening.id
    }

    // 6. Generate NOPD (kode_objek): AA.BB.CC.XXXX
    const kodeObjek = await objekRepo.getNextNopd(kodePajak, kodeSubPajak, kodeRincian)

    // 7. Create objek
    const created = await objekRepo.createObjek({
      id: crypto.randomUUID(),
      kodeObjek,
      namaObjek: input.namaObjek,
      wpId: input.wpId,
      jenisPajakId: input.jenisPajakId,
      rekeningPajakId,
      status: 'AKTIF',
      alamat: input.alamat ?? null,
      kodeKecamatan: input.kodeKecamatan ?? null,
      kodeKelurahan: input.kodeKelurahan ?? null,
      fotoUrls: [],
      deviceId: input.deviceId ?? null,
      createdBy: input.createdBy,
      updatedBy: input.createdBy,
      koordinatWkt: input.koordinat ? toWkt(input.koordinat) : null,
    })

    // 8. Audit log
    await auditRepo.writeAuditLog({
      action: 'CREATE',
      entityType: 'objek_pajak_daerah',
      entityId: created.id,
      newValue: { kodeObjek, namaObjek: input.namaObjek, wpId: input.wpId, jenisPajakId: input.jenisPajakId, rekeningPajakId },
      performedBy: input.createdBy,
      deviceId: input.deviceId ?? null,
    })

    return {
      ...created,
      koordinat: input.koordinat ?? null,
      jenisPajak,
      pbjt: null,
      nonPbjtDetail: null,
    }
  }

  async function getObjekById(id: string): Promise<ObjekDetail> {
    const objek = await objekRepo.findObjekById(id)
    if (!objek) {
      throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${id}' tidak ditemukan`)
    }

    const jenisPajak = await jenisPajakRepo.findJenisPajakById(objek.jenisPajakId)

    const pbjt = pbjtRepo ? await pbjtRepo.findPbjtByObjekId(id) : null
    const nonPbjtDetail = otherDetailRepo ? await otherDetailRepo.findDetailByObjekId(id) : null

    const koordinat = parseKoordinat(objek.koordinat)

    return {
      ...objek,
      koordinat,
      jenisPajak,
      pbjt,
      nonPbjtDetail,
    }
  }

  async function listObjek(
    options: ListObjekOptions,
  ): Promise<{ rows: ObjekDetail[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 20, actorRole: _, ...repoOptions } = options

    const { rows, total } = await objekRepo.listObjek({ page, limit, ...repoOptions })
    const detailRows: ObjekDetail[] = rows.map((r) => ({
      ...r,
      koordinat: parseKoordinat(r.koordinat),
      jenisPajak: null,
      pbjt: null,
      nonPbjtDetail: null,
    }))

    return {
      rows: detailRows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async function addPbjtDetail(
    objekId: string,
    input: Omit<ObjekPbjtDetail, 'id' | 'objekId' | 'createdAt' | 'updatedAt'>,
  ): Promise<ObjekPbjtDetail> {
    if (!pbjtRepo) throw new ObjekServiceError('VALIDATION_ERROR', 'PBJT repository tidak tersedia')

    const objek = await objekRepo.findObjekById(objekId)
    if (!objek) {
      throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${objekId}' tidak ditemukan`)
    }

    const jp = await jenisPajakRepo.findJenisPajakById(objek.jenisPajakId)
    if (!jp || !jp.isPbjt) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'PBJT detail hanya untuk objek jenis PBJT', [
        { path: 'jenisPajakId', message: 'Jenis pajak ini bukan PBJT' },
      ])
    }

    const existing = await pbjtRepo.findPbjtByObjekId(objekId)
    if (existing) {
      throw new ObjekServiceError('CONFLICT', 'Detail PBJT sudah ada untuk objek ini')
    }

    return pbjtRepo.createPbjt({
      id: crypto.randomUUID(),
      objekId,
      ...input,
    } as Omit<ObjekPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id: string })
  }

  async function updatePbjtDetail(
    objekId: string,
    input: Partial<Omit<ObjekPbjtDetail, 'id' | 'objekId' | 'segmenPbjt' | 'createdAt' | 'updatedAt'>>,
  ): Promise<ObjekPbjtDetail> {
    if (!pbjtRepo) throw new ObjekServiceError('VALIDATION_ERROR', 'PBJT repository tidak tersedia')

    const existing = await pbjtRepo.findPbjtByObjekId(objekId)
    if (!existing) {
      throw new ObjekServiceError('NOT_FOUND', 'Detail PBJT tidak ditemukan untuk objek ini')
    }

    const updated = await pbjtRepo.updatePbjt(objekId, existing.segmenPbjt, input)
    if (!updated) {
      throw new ObjekServiceError('NOT_FOUND', 'Detail PBJT tidak ditemukan')
    }
    return updated
  }

  async function addNonPbjtDetail(
    objekId: string,
    input: Omit<ObjekNonPbjtDetail, 'id' | 'objekId' | 'createdAt' | 'updatedAt'>,
  ): Promise<ObjekNonPbjtDetail> {
    if (!otherDetailRepo) throw new ObjekServiceError('VALIDATION_ERROR', 'OtherDetail repository tidak tersedia')

    const objek = await objekRepo.findObjekById(objekId)
    if (!objek) {
      throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${objekId}' tidak ditemukan`)
    }

    const existing = await otherDetailRepo.findDetailByObjekId(objekId)
    if (existing) {
      throw new ObjekServiceError('CONFLICT', 'Detail sudah ada untuk objek ini')
    }

    return otherDetailRepo.createDetail({
      id: crypto.randomUUID(),
      objekId,
      ...input,
    } as Omit<ObjekNonPbjtDetail, 'createdAt' | 'updatedAt'> & { id: string })
  }

  async function updateNonPbjtDetail(
    objekId: string,
    input: Partial<Omit<ObjekNonPbjtDetail, 'id' | 'objekId' | 'jenisDetail' | 'createdAt' | 'updatedAt'>>,
  ): Promise<ObjekNonPbjtDetail> {
    if (!otherDetailRepo) throw new ObjekServiceError('VALIDATION_ERROR', 'OtherDetail repository tidak tersedia')

    const existing = await otherDetailRepo.findDetailByObjekId(objekId)
    if (!existing) {
      throw new ObjekServiceError('NOT_FOUND', 'Detail tidak ditemukan untuk objek ini')
    }

    const updated = await otherDetailRepo.updateDetail(objekId, existing.jenisDetail, input)
    if (!updated) {
      throw new ObjekServiceError('NOT_FOUND', 'Detail tidak ditemukan')
    }
    return updated
  }

  async function changeObjekStatus(
    id: string,
    input: { status: ObjekStatus; alasan: string; actorId: string; actorRole: string },
  ): Promise<ObjekRecord> {
    if (input.actorRole === 'PETUGAS_LAPANGAN') {
      throw new ObjekServiceError('FORBIDDEN', 'Petugas lapangan tidak dapat mengubah status objek')
    }

    const objek = await objekRepo.findObjekById(id)
    if (!objek) throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${id}' tidak ditemukan`)

    const allowed = VALID_OBJEK_TRANSITIONS[objek.status] ?? []
    if (!allowed.includes(input.status)) {
      throw new ObjekServiceError(
        'INVALID_TRANSITION',
        `Tidak dapat mengubah status dari ${objek.status} ke ${input.status}`,
      )
    }

    // Alasan required for certain statuses
    if (ALASAN_REQUIRED.includes(input.status) && !input.alasan.trim()) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'Alasan wajib diisi untuk status ini', [
        { path: 'alasan', message: 'Alasan wajib diisi' },
      ])
    }

    // SENGKETA → AKTIF: admin only
    if (objek.status === 'SENGKETA' && input.status === 'AKTIF') {
      if (input.actorRole !== 'ADMIN_BAPENDA' && input.actorRole !== 'SUPERADMIN') {
        throw new ObjekServiceError('FORBIDDEN', 'Hanya Admin Bapenda atau Superadmin yang dapat mengaktifkan kembali objek sengketa')
      }
    }

    const updated = await objekRepo.updateObjek(id, { status: input.status, updatedBy: input.actorId })
    if (!updated) throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${id}' tidak ditemukan`)

    if (riwayatObjekRepo) {
      await riwayatObjekRepo.writeRiwayatStatusObjek({
        id: crypto.randomUUID(),
        objekId: id,
        statusLama: objek.status,
        statusBaru: input.status,
        alasan: input.alasan || '-',
        diubahOleh: input.actorId,
      })
    }

    return updated
  }

  async function getObjekRiwayat(objekId: string): Promise<RiwayatStatusObjekRecord[]> {
    if (!riwayatObjekRepo) return []
    await getObjekById(objekId) // validate exists
    return riwayatObjekRepo.getRiwayatStatusObjek(objekId)
  }

  async function addFotoToObjek(
    id: string,
    fotoUrlsToAdd: string[],
    actorId: string,
  ): Promise<ObjekRecord> {
    const objek = await objekRepo.findObjekById(id)
    if (!objek) throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${id}' tidak ditemukan`)

    const existing: string[] = Array.isArray(objek.fotoUrls) ? (objek.fotoUrls as string[]) : []
    if (existing.length + fotoUrlsToAdd.length > 5) {
      throw new ObjekServiceError('VALIDATION_ERROR', 'Maksimal 5 foto per objek', [
        { path: 'foto', message: `Objek sudah memiliki ${existing.length} foto, kapasitas maksimal 5` },
      ])
    }

    const updated = await objekRepo.updateObjek(id, {
      fotoUrls: [...existing, ...fotoUrlsToAdd],
      updatedBy: actorId,
    })
    if (!updated) throw new ObjekServiceError('NOT_FOUND', `Objek dengan ID '${id}' tidak ditemukan`)
    return updated
  }

  return {
    registerObjek,
    getObjekById,
    listObjek,
    addPbjtDetail,
    updatePbjtDetail,
    addNonPbjtDetail,
    updateNonPbjtDetail,
    changeObjekStatus,
    getObjekRiwayat,
    addFotoToObjek,
  }
}

// ── Singletons ────────────────────────────────────────────────────────────────
import * as objekRepoModule from '@infrastructure/db/repositories/objek.repository.drizzle'
import * as jenisPajakRepoModule from '@infrastructure/db/repositories/jenis-pajak.repository.drizzle'
import * as auditRepoModule from '@infrastructure/db/repositories/audit-log.repository.drizzle'
import * as riwayatRepoModule from '@infrastructure/db/repositories/riwayat.repository.drizzle'
import * as pbjtRepoModule from '@infrastructure/db/repositories/pbjt.repository.drizzle'

// Adapter: wrap module functions as ObjekRepository interface
const objekRepoAdapter: ObjekRepository = {
  createObjek: objekRepoModule.createObjek as ObjekRepository['createObjek'],
  findObjekById: objekRepoModule.findObjekById,
  listObjek: objekRepoModule.listObjek,
  getNextKodeObjek: objekRepoModule.getNextKodeObjek,
  getNextNopd: objekRepoModule.getNextNopd,
  updateObjek: objekRepoModule.updateObjek as ObjekRepository['updateObjek'],
  softDeleteObjek: objekRepoModule.softDeleteObjek,
  countObjekByKecamatan: objekRepoModule.countObjekByKecamatan,
}

const jenisPajakRepoAdapter: JenisPajakRepository = {
  findJenisPajakById: jenisPajakRepoModule.findJenisPajakById,
  listJenisPajak: jenisPajakRepoModule.listJenisPajak,
}

const auditRepoAdapter: AuditRepository = {
  writeAuditLog: auditRepoModule.writeAuditLog,
}

const riwayatObjekRepoAdapter: RiwayatObjekRepository = {
  writeRiwayatStatusObjek: riwayatRepoModule.writeRiwayatStatusObjek as RiwayatObjekRepository['writeRiwayatStatusObjek'],
  getRiwayatStatusObjek: riwayatRepoModule.getRiwayatStatusObjek as RiwayatObjekRepository['getRiwayatStatusObjek'],
}

const pbjtRepoAdapter: PbjtRepository = {
  createPbjt: pbjtRepoModule.createPbjt,
  findPbjtByObjekId: pbjtRepoModule.findPbjtByObjekId,
  updatePbjt: pbjtRepoModule.updatePbjt,
}

import * as rekeningPajakRepoModule from '@infrastructure/db/repositories/rekening-pajak.repository.drizzle'
import * as otherDetailRepoModule from '@infrastructure/db/repositories/other-detail.repository.drizzle'

const rekeningPajakRepoAdapter: RekeningPajakRepository = {
  findRekeningPajakById: rekeningPajakRepoModule.findRekeningPajakById,
  listRekeningByJenisPajak: rekeningPajakRepoModule.listRekeningByJenisPajak,
}

const otherDetailRepoAdapter: OtherDetailRepository = {
  createDetail: otherDetailRepoModule.otherDetailRepo.createDetail,
  findDetailByObjekId: otherDetailRepoModule.otherDetailRepo.findDetailByObjekId,
  updateDetail: otherDetailRepoModule.otherDetailRepo.updateDetail,
}

export const objekService = createObjekService(
  objekRepoAdapter,
  { findWpById: (id, inc) => import('@infrastructure/db/repositories/wp.repository.drizzle').then((m) => m.findWpById(id, inc)) },
  jenisPajakRepoAdapter,
  auditRepoAdapter,
  pbjtRepoAdapter,
  riwayatObjekRepoAdapter,
  rekeningPajakRepoAdapter,
  otherDetailRepoAdapter,
)
