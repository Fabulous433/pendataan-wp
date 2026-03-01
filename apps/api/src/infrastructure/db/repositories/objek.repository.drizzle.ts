import { desc, sql } from 'drizzle-orm'
import { db } from '../client'
import { objekPajakDaerah, objekStatusEnum } from '../schema/objek-pajak'
import { jenisPajakDaerah } from '../schema/jenis-pajak'

export type ObjekRecord = typeof objekPajakDaerah.$inferSelect
export type NewObjekRecord = typeof objekPajakDaerah.$inferInsert
export type ObjekStatus = (typeof objekStatusEnum.enumValues)[number]

/**
 * Create a new objek_pajak_daerah row. Returns the inserted record.
 * koordinat must be pre-formatted as a PostGIS WKT string or null.
 */
export async function createObjek(
  data: Omit<NewObjekRecord, 'koordinat'> & { koordinatWkt?: string | null },
): Promise<ObjekRecord> {
  const { koordinatWkt, ...rest } = data
  const id = rest.id ?? crypto.randomUUID()

  if (koordinatWkt) {
    // Insert with PostGIS geography literal
    const [created] = await db.execute<ObjekRecord>(sql`
      INSERT INTO objek_pajak_daerah (
        id, kode_objek, nama_objek, wp_id, jenis_pajak_id, status,
        koordinat, alamat, kode_kecamatan, kode_kelurahan, foto_urls, device_id,
        created_by, updated_by, created_at, updated_at
      ) VALUES (
        ${id},
        ${rest.kodeObjek},
        ${rest.namaObjek},
        ${rest.wpId},
        ${rest.jenisPajakId},
        ${rest.status ?? 'AKTIF'},
        ST_GeomFromText(${koordinatWkt}, 4326)::geography,
        ${rest.alamat ?? null},
        ${rest.kodeKecamatan ?? null},
        ${rest.kodeKelurahan ?? null},
        ${JSON.stringify(rest.fotoUrls ?? [])}::jsonb,
        ${rest.deviceId ?? null},
        ${rest.createdBy ?? null},
        ${rest.updatedBy ?? null},
        NOW(),
        NOW()
      )
      RETURNING *,
        ST_AsText(koordinat) AS koordinat
    `)
    return created as ObjekRecord
  }

  const [created] = await db
    .insert(objekPajakDaerah)
    .values({ ...rest, id })
    .returning()
  return created!
}

/**
 * Find objek by primary key. Excludes soft-deleted by default.
 */
export async function findObjekById(
  id: string,
  includeSoftDeleted = false,
): Promise<ObjekRecord | null> {
  const rows = await db.execute<ObjekRecord>(sql`
    SELECT *,
      ST_AsText(koordinat) AS koordinat
    FROM objek_pajak_daerah
    WHERE id = ${id}
      ${includeSoftDeleted ? sql`` : sql`AND deleted_at IS NULL`}
    LIMIT 1
  `)
  const arr = rows as unknown as ObjekRecord[]
  return arr[0] ?? null
}

/**
 * List objek with filters. Excludes soft-deleted by default.
 */
export async function listObjek(options: {
  page?: number
  limit?: number
  wpId?: string
  jenisPajakId?: string
  jenisPajakKode?: string
  kodeKecamatan?: string
  kodeKelurahan?: string
  status?: ObjekStatus
  includeSoftDeleted?: boolean
}): Promise<{ rows: ObjekRecord[]; total: number }> {
  const {
    page = 1,
    limit = 20,
    wpId,
    jenisPajakId,
    jenisPajakKode,
    kodeKecamatan,
    kodeKelurahan,
    status,
    includeSoftDeleted = false,
  } = options
  const offset = (page - 1) * limit

  // Build WHERE clause fragments
  const conditions: ReturnType<typeof sql>[] = []

  if (!includeSoftDeleted) {
    conditions.push(sql`o.deleted_at IS NULL`)
  }
  if (wpId) {
    conditions.push(sql`o.wp_id = ${wpId}`)
  }
  if (jenisPajakId) {
    conditions.push(sql`o.jenis_pajak_id = ${jenisPajakId}`)
  }
  if (jenisPajakKode) {
    conditions.push(sql`jp.kode = ${jenisPajakKode}`)
  }
  if (kodeKecamatan) {
    conditions.push(sql`o.kode_kecamatan = ${kodeKecamatan}`)
  }
  if (kodeKelurahan) {
    conditions.push(sql`o.kode_kelurahan = ${kodeKelurahan}`)
  }
  if (status) {
    conditions.push(sql`o.status = ${status}`)
  }

  const whereClause =
    conditions.length > 0
      ? sql`WHERE ${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}`
      : sql``

  const [countRow] = await db.execute<{ total: string }>(sql`
    SELECT COUNT(*) AS total
    FROM objek_pajak_daerah o
    LEFT JOIN jenis_pajak_daerah jp ON o.jenis_pajak_id = jp.id
    ${whereClause}
  `)
  const total = Number((countRow as unknown as { total: string }).total ?? 0)

  const rows = await db.execute<ObjekRecord>(sql`
    SELECT o.*, ST_AsText(o.koordinat) AS koordinat
    FROM objek_pajak_daerah o
    LEFT JOIN jenis_pajak_daerah jp ON o.jenis_pajak_id = jp.id
    ${whereClause}
    ORDER BY o.updated_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `)

  return { rows: rows as unknown as ObjekRecord[], total }
}

// ── Jenis pajak yang NOPD-nya pakai BB=00, CC=00 (tidak terikat 1 rekening) ──
const NOPD_GENERIC_JENIS = new Set(['REKL', 'MBLB'])

/**
 * Generate the next NOPD for an objek pajak.
 *
 * Format: AA.BB.CC.XXXX (10 digit + 3 separator)
 *   AA   = kode rekening pajak (posisi 4)
 *   BB   = kode sub pajak      (posisi 5)
 *   CC   = 2 digit terakhir kode rincian (posisi 6)
 *   XXXX = nomor urut 4-digit sequential per kombinasi AA.BB.CC
 *
 * Untuk Reklame & MBLB: BB=00, CC=00 (karena tidak terikat 1 rekening pajak)
 */
export async function getNextNopd(
  kodePajak: string,   // AA
  kodeSubPajak: string, // BB (or '00' for REKL/MBLB)
  kodeRincian: string,  // CC (or '00' for REKL/MBLB)
): Promise<string> {
  const prefix = `${kodePajak}.${kodeSubPajak}.${kodeRincian}.`
  const result = await db.execute<{ next_seq: string }>(sql`
    SELECT COALESCE(
      MAX(CAST(split_part(kode_objek, '.', 4) AS INTEGER)),
      0
    ) + 1 AS next_seq
    FROM objek_pajak_daerah
    WHERE kode_objek LIKE ${prefix + '%'}
      AND deleted_at IS NULL
  `)
  const seq = Number(
    (result as unknown as Array<{ next_seq: string }>)[0]?.next_seq ?? 1,
  )
  const padded = String(seq).padStart(4, '0')
  return `${prefix}${padded}`
}

/**
 * @deprecated Use getNextNopd instead. Kept for backward compatibility during migration.
 * Get the next sequential kode_objek for a given kodeJenis + kodeWilayahShort.
 * Format: `{kodeJenis}.{kodeWilayahShort}.{7-digit-seq}`
 */
export async function getNextKodeObjek(
  kodeJenis: string,
  kodeWilayahShort: string,
): Promise<string> {
  const prefix = `${kodeJenis}.${kodeWilayahShort}.`
  const result = await db.execute<{ next_seq: string }>(sql`
    SELECT COALESCE(
      MAX(CAST(split_part(kode_objek, '.', 3) AS INTEGER)),
      0
    ) + 1 AS next_seq
    FROM objek_pajak_daerah
    WHERE kode_objek LIKE ${prefix + '%'}
  `)
  const seq = Number(
    (result as unknown as Array<{ next_seq: string }>)[0]?.next_seq ?? 1,
  )
  const padded = String(seq).padStart(7, '0')
  return `${prefix}${padded}`
}

/**
 * Update mutable fields of an objek. Returns updated record or null.
 */
export async function updateObjek(
  id: string,
  data: Partial<
    Pick<
      ObjekRecord,
      | 'namaObjek'
      | 'alamat'
      | 'kodeKecamatan'
      | 'kodeKelurahan'
      | 'fotoUrls'
      | 'deviceId'
      | 'status'
      | 'updatedBy'
    >
  > & { koordinatWkt?: string | null },
): Promise<ObjekRecord | null> {
  const { koordinatWkt, ...rest } = data

  if (koordinatWkt !== undefined) {
    // Raw update with PostGIS
    const setClauses: ReturnType<typeof sql>[] = [sql`updated_at = NOW()`]
    if (rest.namaObjek !== undefined) setClauses.push(sql`nama_objek = ${rest.namaObjek}`)
    if (rest.alamat !== undefined) setClauses.push(sql`alamat = ${rest.alamat}`)
    if (rest.kodeKecamatan !== undefined) setClauses.push(sql`kode_kecamatan = ${rest.kodeKecamatan}`)
    if (rest.kodeKelurahan !== undefined) setClauses.push(sql`kode_kelurahan = ${rest.kodeKelurahan}`)
    if (rest.status !== undefined) setClauses.push(sql`status = ${rest.status}`)
    if (rest.fotoUrls !== undefined)
      setClauses.push(sql`foto_urls = ${JSON.stringify(rest.fotoUrls)}::jsonb`)
    if (rest.updatedBy !== undefined) setClauses.push(sql`updated_by = ${rest.updatedBy}`)
    if (koordinatWkt) {
      setClauses.push(sql`koordinat = ST_GeomFromText(${koordinatWkt}, 4326)::geography`)
    }

    const setClause = setClauses.reduce((acc, c) => sql`${acc}, ${c}`)
    const rows = await db.execute<ObjekRecord>(sql`
      UPDATE objek_pajak_daerah
      SET ${setClause}
      WHERE id = ${id} AND deleted_at IS NULL
      RETURNING *, ST_AsText(koordinat) AS koordinat
    `)
    const arr = rows as unknown as ObjekRecord[]
    return arr[0] ?? null
  }

  // Normal Drizzle update
  const [updated] = await db
    .update(objekPajakDaerah)
    .set({ ...rest, updatedAt: new Date() })
    .where(sql`${objekPajakDaerah.id} = ${id} AND ${objekPajakDaerah.deletedAt} IS NULL`)
    .returning()
  return updated ?? null
}

/**
 * Soft-delete an objek. Returns deleted record or null.
 */
export async function softDeleteObjek(
  id: string,
  deletedBy: string,
): Promise<ObjekRecord | null> {
  const [deleted] = await db
    .update(objekPajakDaerah)
    .set({
      deletedAt: new Date(),
      status: 'NONAKTIF',
      updatedBy: deletedBy,
      updatedAt: new Date(),
    })
    .where(sql`${objekPajakDaerah.id} = ${id} AND ${objekPajakDaerah.deletedAt} IS NULL`)
    .returning()
  return deleted ?? null
}

/**
 * Count non-deleted objek for a given wilayah prefix.
 */
export async function countObjekByKecamatan(kodeKecamatan: string): Promise<number> {
  const [row] = await db.execute<{ total: string }>(sql`
    SELECT COUNT(*) AS total
    FROM objek_pajak_daerah
    WHERE kode_kecamatan = ${kodeKecamatan} AND deleted_at IS NULL
  `)
  return Number((row as unknown as { total: string }).total ?? 0)
}

// ── Singleton exports ─────────────────────────────────────────────────────────
export const objekRepo = {
  createObjek,
  findObjekById,
  listObjek,
  getNextKodeObjek,  getNextNopd,  updateObjek,
  softDeleteObjek,
  countObjekByKecamatan,
}
