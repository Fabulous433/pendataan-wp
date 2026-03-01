import type { WpRecord, NewWpRecord } from '@infrastructure/db/repositories/wp.repository.drizzle'
import type { WriteAuditLogInput } from '@infrastructure/db/repositories/audit-log.repository.drizzle'
import type { RiwayatStatusRecord, NewRiwayatStatusRecord } from '@infrastructure/db/repositories/riwayat.repository.drizzle'

// ── Types ─────────────────────────────────────────────────────────────────────

export type JenisWp = 'OP' | 'BU'
export type WpStatus = 'AKTIF' | 'NONAKTIF' | 'BLOKIR' | 'SENGKETA'

export type WpDetail = WpRecord & { jumlahObjek: number }

export interface RegisterWpInput {
  jenisWp: 'OP' | 'BU'
  tipeBadanUsaha?: 'PT' | 'CV' | 'LAINNYA'
  nama: string
  nik?: string
  npwp?: string
  nib?: string
  alamat?: string
  // Asal WP: DALAM_DAERAH (terdaftar SIMPATDA) atau LUAR_DAERAH
  asalWp?: 'DALAM_DAERAH' | 'LUAR_DAERAH'
  // Untuk WP dalam daerah: FK ke ref_wilayah (kode PATDA 7/10 digit)
  kodeKecamatan?: string
  kodeKelurahan?: string
  // Untuk WP luar daerah: teks bebas
  kecamatanLuar?: string
  kelurahanLuar?: string
  telepon?: string
  email?: string
  namaUsaha?: string
  createdBy: string
}

export interface UpdateWpInput {
  nama?: string
  namaUsaha?: string
  alamat?: string
  asalWp?: 'DALAM_DAERAH' | 'LUAR_DAERAH'
  kodeKecamatan?: string
  kodeKelurahan?: string
  kecamatanLuar?: string
  kelurahanLuar?: string
  telepon?: string
  email?: string
}

// ── Repositories interfaces ───────────────────────────────────────────────────

export interface WpRepository {
  createWp(data: NewWpRecord): Promise<WpRecord>
  findWpById(id: string, includeSoftDeleted?: boolean): Promise<WpRecord | null>
  findWpByNik(nik: string): Promise<WpRecord | null>
  findWpByNpwpd(npwpd: string): Promise<WpRecord | null>
  getNextNpwpd(
    jenisWp: 'OP' | 'BU',
    tipeBadanUsaha: string | null | undefined,
    kodeKecamatanBps: string,
    kodeKelurahanBps: string,
  ): Promise<string>
  updateWp(id: string, data: Partial<Pick<WpRecord, 'nama' | 'namaUsaha' | 'alamat' | 'kodeKecamatan' | 'kodeKelurahan' | 'kecamatanLuar' | 'kelurahanLuar' | 'asalWp' | 'telepon' | 'email' | 'updatedBy' | 'status'>>): Promise<WpRecord | null>
  softDeleteWp(id: string, deletedBy: string): Promise<WpRecord | null>
  listWp(options: { page?: number; limit?: number; status?: string; includeSoftDeleted?: boolean }): Promise<{ rows: WpRecord[]; total: number }>
  searchWp(q: string, options?: { limit?: number }): Promise<WpRecord[]>
  countObjekByWpId(wpId: string): Promise<number>
}

export interface AuditRepository {
  writeAuditLog(input: WriteAuditLogInput): Promise<void>
}

export interface RiwayatRepository {
  writeRiwayatStatusWp(data: NewRiwayatStatusRecord): Promise<RiwayatStatusRecord>
  getRiwayatStatusWp(wpId: string): Promise<RiwayatStatusRecord[]>
}

export interface ChangeWpStatusInput {
  status: WpStatus
  alasan: string
  actorId: string
  actorRole: string
}

// ── Errors ────────────────────────────────────────────────────────────────────

export class WpServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'WpServiceError'
  }
}

// ── Validation ────────────────────────────────────────────────────────────────

const NIK_RE = /^\d{16}$/

function validateWpInput(input: RegisterWpInput): void {
  const errors: Array<{ path: string; message: string }> = []

  if (input.jenisWp === 'OP') {
    if (!input.nik) {
      errors.push({ path: 'nik', message: 'NIK wajib untuk Wajib Pajak Orang Pribadi' })
    } else if (!NIK_RE.test(input.nik)) {
      errors.push({ path: 'nik', message: 'NIK harus 16 digit angka' })
    }
  }

  if (input.jenisWp === 'BU') {
    if (!input.nib && !input.npwp) {
      errors.push({ path: 'nib', message: 'NIB atau NPWP wajib untuk Badan Usaha' })
    }
  }

  if (errors.length > 0) {
    throw new WpServiceError('VALIDATION_ERROR', 'Validasi gagal', errors)
  }
}

// ── Service Factory ───────────────────────────────────────────────────────────

export interface WpServiceConfig {
  kodeDaerah?: string
}

export function createWpService(
  wpRepo: WpRepository,
  auditRepo: AuditRepository,
  riwayatRepo: RiwayatRepository,
  config: WpServiceConfig = {},
) {
  const kodeDaerah = config.kodeDaerah ?? process.env['KODE_DAERAH'] ?? '3578'

  async function registerWp(input: RegisterWpInput): Promise<WpRecord> {
    // 1. Validate
    validateWpInput(input)

    // 2. Check NIK uniqueness (for OP)
    if (input.jenisWp === 'OP' && input.nik) {
      const existing = await wpRepo.findWpByNik(input.nik)
      if (existing) {
        throw new WpServiceError('CONFLICT', `WP dengan NIK ini sudah terdaftar`)
      }
    }

    // 3. Region BPS mapping (2 digit terakhir kode PATDA, atau '00' untuk luar daerah)
    let kecBps = '00'
    let kelBps = '00'
    if (input.asalWp !== 'LUAR_DAERAH') {
      if (input.kodeKecamatan) {
        kecBps = input.kodeKecamatan.slice(-2)
      }
      if (input.kodeKelurahan) {
        kelBps = input.kodeKelurahan.slice(-2)
      }
    }

    // 4. Generate NPWPD
    const npwpd = await wpRepo.getNextNpwpd(
      input.jenisWp,
      input.tipeBadanUsaha,
      kecBps,
      kelBps
    )

    // 5. Create WP
    const wp = await wpRepo.createWp({
      id: crypto.randomUUID(),
      npwpd,
      jenisWp: input.jenisWp,
      tipeBadanUsaha: input.tipeBadanUsaha,
      status: 'AKTIF',
      nama: input.nama,
      nik: input.nik ?? null,
      npwp: input.npwp ?? null,
      nib: input.nib ?? null,
      alamat: input.alamat ?? null,
      asalWp: input.asalWp ?? 'DALAM_DAERAH',
      kodeKecamatan: input.kodeKecamatan ?? null,
      kodeKelurahan: input.kodeKelurahan ?? null,
      kecamatanLuar: input.kecamatanLuar ?? null,
      kelurahanLuar: input.kelurahanLuar ?? null,
      telepon: input.telepon ?? null,
      email: input.email ?? null,
      namaUsaha: input.namaUsaha ?? null,
      createdBy: input.createdBy,
      updatedBy: input.createdBy,
    })

    // 5. Write audit log (NIK is masked inside writeAuditLog)
    await auditRepo.writeAuditLog({
      action: 'CREATE',
      entityType: 'wp_daerah',
      entityId: wp.id,
      newValue: wpToAuditValue(wp),
      performedBy: input.createdBy,
    })

    return wp
  }

  async function getWpById(id: string): Promise<WpRecord> {
    const wp = await wpRepo.findWpById(id)
    if (!wp) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)
    return wp
  }

  async function getWpDetail(id: string): Promise<WpDetail> {
    const wp = await wpRepo.findWpById(id)
    if (!wp) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)
    const jumlahObjek = await wpRepo.countObjekByWpId(id)
    return { ...wp, jumlahObjek }
  }

  async function updateWpProfile(
    id: string,
    data: UpdateWpInput,
    actorId: string,
    actorRole: string,
  ): Promise<WpRecord> {
    if (actorRole === 'PETUGAS_LAPANGAN') {
      throw new WpServiceError('FORBIDDEN', 'Petugas lapangan tidak dapat mengubah profil WP')
    }

    const before = await wpRepo.findWpById(id)
    if (!before) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    const updated = await wpRepo.updateWp(id, { ...data, updatedBy: actorId })
    if (!updated) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    // Audit: only changed fields
    const oldValue: Record<string, unknown> = {}
    const newValue: Record<string, unknown> = {}
    for (const key of Object.keys(data) as (keyof UpdateWpInput)[]) {
      const typedKey = key as keyof WpRecord
      if (before[typedKey] !== updated[typedKey]) {
        oldValue[key] = before[typedKey]
        newValue[key] = updated[typedKey]
      }
    }

    if (Object.keys(oldValue).length > 0) {
      await auditRepo.writeAuditLog({
        action: 'UPDATE',
        entityType: 'wp_daerah',
        entityId: id,
        oldValue,
        newValue,
        performedBy: actorId,
      })
    }

    return updated
  }

  async function softDeleteWp(id: string, actorId: string, actorRole: string): Promise<WpRecord> {
    if (actorRole !== 'ADMIN_BAPENDA' && actorRole !== 'SUPERADMIN') {
      throw new WpServiceError('FORBIDDEN', 'Hanya Admin Bapenda atau Superadmin yang dapat menghapus WP')
    }

    const before = await wpRepo.findWpById(id)
    if (!before) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    const deleted = await wpRepo.softDeleteWp(id, actorId)
    if (!deleted) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    await auditRepo.writeAuditLog({
      action: 'DELETE',
      entityType: 'wp_daerah',
      entityId: id,
      oldValue: wpToAuditValue(before),
      performedBy: actorId,
    })

    return deleted
  }

  async function listWp(options: {
    page?: number
    limit?: number
    status?: string
    includeSoftDeleted?: boolean
    actorRole: string
  }): Promise<{ rows: WpRecord[]; total: number; page: number; limit: number; totalPages: number }> {
    const { actorRole, includeSoftDeleted, ...repoOptions } = options

    if (includeSoftDeleted && actorRole !== 'SUPERADMIN') {
      throw new WpServiceError('FORBIDDEN', 'Hanya Superadmin yang dapat melihat data yang dihapus')
    }

    const { page = 1, limit = 20 } = options
    const result = await wpRepo.listWp({ ...repoOptions, includeSoftDeleted: includeSoftDeleted ?? false })

    return {
      ...result,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    }
  }

  async function searchWp(
    q: string,
  ): Promise<WpRecord[]> {
    return wpRepo.searchWp(q)
  }

  // ── Status Management (Story 2.4) ─────────────────────────────────────────

  const VALID_TRANSITIONS: Record<WpStatus, WpStatus[]> = {
    AKTIF: ['NONAKTIF', 'BLOKIR', 'SENGKETA'],
    NONAKTIF: ['AKTIF'],
    BLOKIR: ['AKTIF'],
    SENGKETA: ['AKTIF'],
  }
  const UNBLOCK_ONLY_ROLES = new Set(['SUPERADMIN', 'ADMIN_BAPENDA'])
  const ALASAN_REQUIRED: WpStatus[] = ['BLOKIR', 'SENGKETA']

  async function changeWpStatus(id: string, input: ChangeWpStatusInput): Promise<WpRecord> {
    const { status: newStatus, alasan, actorId, actorRole } = input

    if (actorRole === 'PETUGAS_LAPANGAN') {
      throw new WpServiceError('FORBIDDEN', 'Petugas lapangan tidak dapat mengubah status WP')
    }

    const wp = await wpRepo.findWpById(id)
    if (!wp) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    const allowed = VALID_TRANSITIONS[wp.status] ?? []
    if (!allowed.includes(newStatus)) {
      throw new WpServiceError(
        'INVALID_TRANSITION',
        `Transisi status dari ${wp.status} ke ${newStatus} tidak diizinkan`,
      )
    }

    // BLOKIR/SENGKETA → AKTIF requires elevated role
    if ((wp.status === 'BLOKIR' || wp.status === 'SENGKETA') && !UNBLOCK_ONLY_ROLES.has(actorRole)) {
      throw new WpServiceError('FORBIDDEN', 'Hanya Admin Bapenda atau Superadmin yang dapat mengaktifkan WP yang diblokir')
    }

    // alasan required for BLOKIR/SENGKETA
    if (ALASAN_REQUIRED.includes(newStatus) && !alasan.trim()) {
      throw new WpServiceError(
        'VALIDATION_ERROR',
        'Alasan wajib diisi untuk status BLOKIR atau SENGKETA',
        [{ path: 'alasan', message: 'Alasan tidak boleh kosong' }],
      )
    }

    const statusUpdated = await wpRepo.updateWp(id, { status: newStatus, updatedBy: actorId })
    if (!statusUpdated) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${id}' tidak ditemukan`)

    // Write riwayat (alasan is notNull — fall back to empty string for NONAKTIF)
    await riwayatRepo.writeRiwayatStatusWp({
      id: crypto.randomUUID(),
      wpId: id,
      statusLama: wp.status,
      statusBaru: newStatus,
      alasan: alasan.trim() || '-',
      diubahOleh: actorId,
    })

    // Write audit log
    await auditRepo.writeAuditLog({
      action: 'UPDATE',
      entityType: 'wp_daerah',
      entityId: id,
      oldValue: { status: wp.status },
      newValue: { status: newStatus },
      performedBy: actorId,
    })

    return statusUpdated
  }

  async function getWpRiwayat(wpId: string): Promise<RiwayatStatusRecord[]> {
    const wp = await wpRepo.findWpById(wpId)
    if (!wp) throw new WpServiceError('NOT_FOUND', `WP dengan ID '${wpId}' tidak ditemukan`)
    return riwayatRepo.getRiwayatStatusWp(wpId)
  }

  return { registerWp, getWpById, getWpDetail, updateWpProfile, softDeleteWp, listWp, searchWp, changeWpStatus, getWpRiwayat }
}

// ── Helper ────────────────────────────────────────────────────────────────────

function wpToAuditValue(wp: WpRecord): Record<string, unknown> {
  return {
    id: wp.id,
    npwpd: wp.npwpd,
    jenisWp: wp.jenisWp,
    status: wp.status,
    nama: wp.nama,
    nik: wp.nik, // will be masked by writeAuditLog via maskNikInObject
    alamat: wp.alamat,
    asalWp: wp.asalWp,
    kodeKecamatan: wp.kodeKecamatan,
    kodeKelurahan: wp.kodeKelurahan,
    kecamatanLuar: wp.kecamatanLuar,
    kelurahanLuar: wp.kelurahanLuar,
    telepon: wp.telepon,
    email: wp.email,
  }
}

// ── Singleton (runtime) ───────────────────────────────────────────────────────

import * as wpRepo from '@infrastructure/db/repositories/wp.repository.drizzle'
import * as auditRepo from '@infrastructure/db/repositories/audit-log.repository.drizzle'
import * as riwayatRepo from '@infrastructure/db/repositories/riwayat.repository.drizzle'

export const wpService = createWpService(wpRepo, auditRepo, riwayatRepo)
