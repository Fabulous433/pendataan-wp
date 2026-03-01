import { eq, isNull, sql } from 'drizzle-orm'
import { db } from '../client'
import { wpDaerah } from '../schema/wp-daerah'
import { objekPajakDaerah } from '../schema/objek-pajak'

export type WpRecord = typeof wpDaerah.$inferSelect
export type NewWpRecord = typeof wpDaerah.$inferInsert

/**
 * Create a new wp_daerah row and return the inserted record.
 * Caller is responsible for NPWPD uniqueness — use within a transaction.
 */
export async function createWp(data: NewWpRecord): Promise<WpRecord> {
  const [created] = await db.insert(wpDaerah).values(data).returning()
  return created!
}

/**
 * Find WP by primary key. Excludes soft-deleted by default.
 */
export async function findWpById(id: string, includeSoftDeleted = false): Promise<WpRecord | null> {
  const rows = await db
    .select()
    .from(wpDaerah)
    .where(
      sql`${wpDaerah.id} = ${id}${includeSoftDeleted ? sql`` : sql` AND ${wpDaerah.deletedAt} IS NULL`}`,
    )
    .limit(1)

  return rows[0] ?? null
}

/**
 * Find WP by NIK (unique field). Returns null if not found.
 */
export async function findWpByNik(nik: string): Promise<WpRecord | null> {
  const rows = await db
    .select()
    .from(wpDaerah)
    .where(sql`${wpDaerah.nik} = ${nik} AND ${wpDaerah.deletedAt} IS NULL`)
    .limit(1)

  return rows[0] ?? null
}

/**
 * Find WP by NPWPD (unique field). Returns null if not found.
 */
export async function findWpByNpwpd(npwpd: string): Promise<WpRecord | null> {
  const rows = await db
    .select()
    .from(wpDaerah)
    .where(sql`${wpDaerah.npwpd} = ${npwpd} AND ${wpDaerah.deletedAt} IS NULL`)
    .limit(1)

  return rows[0] ?? null
}

/**
 * Generate the next NPWPD for a given kode_daerah within a transaction.
 * Format: `{kodeDaerah}.{7-digit zero-padded sequence}`
 * e.g. 3578.0000001, 3578.0000002
 *
 * NOTE: Call inside a DB transaction and immediately INSERT to prevent races.
 */
export async function getNextNpwpd(
    jenisWp: 'OP' | 'BU',
    tipeBadanUsaha: string | null | undefined,
    kodeKecamatanBps: string,
    kodeKelurahanBps: string,
  ): Promise<string> {
    const jenisCode = jenisWp === 'OP' ? 'P1' : 'P2'
    let tipeCode = '01'
    if (jenisWp === 'BU') {
      if (tipeBadanUsaha === 'PT') tipeCode = '01'
      else if (tipeBadanUsaha === 'CV') tipeCode = '02'
      else tipeCode = '03' // LAINNYA
    }
    const prefix = `${jenisCode}${tipeCode}`
    const kecStr = kodeKecamatanBps?.trim() || '00'
    const kelStr = kodeKelurahanBps?.trim() || '00'
    const kecBps = kecStr.slice(-2).padStart(2, '0')
    const kelBps = kelStr.slice(-2).padStart(2, '0')
    const suffix = `${kecBps}${kelBps}`

    // Format NPWPD utuh 12 digit: {prefix:4}{seq:4}{suffix:4} (tanpa titik di DB)
    const pattern = `${prefix}____${suffix}`

    const result = await db.execute<{ next_seq: string }>(
      sql`
        SELECT COALESCE(
          MAX(CAST(SUBSTRING(npwpd, 5, 4) AS INTEGER)),
          0
        ) + 1 AS next_seq
        FROM wp_daerah
        WHERE npwpd LIKE ${pattern}
      `,
    )

    const seq = Number(
      (result as unknown as Array<{ next_seq: string }>)[0]?.next_seq ?? 1,
    )
    const padded = String(seq).padStart(4, '0')
    return `${prefix}${padded}${suffix}`
}

/**
 * Update a WP record (mutable fields only). Returns updated record.
 */
export async function updateWp(
  id: string,
  data: Partial<Pick<WpRecord, 'nama' | 'namaUsaha' | 'alamat' | 'kodeKecamatan' | 'kodeKelurahan' | 'kecamatanLuar' | 'kelurahanLuar' | 'asalWp' | 'telepon' | 'email' | 'updatedBy' | 'status'>>,
): Promise<WpRecord | null> {
  const [updated] = await db
    .update(wpDaerah)
    .set({ ...data, updatedAt: new Date() })
    .where(sql`${wpDaerah.id} = ${id} AND ${wpDaerah.deletedAt} IS NULL`)
    .returning()

  return updated ?? null
}

/**
 * Soft-delete a WP and cascade to linked objek_pajak_daerah (both get deleted_at = NOW()).
 */
export async function softDeleteWp(id: string, deletedBy: string): Promise<WpRecord | null> {
  // 1. Cascade: soft-delete linked objek
  await db.execute(
    sql`UPDATE objek_pajak_daerah SET deleted_at = NOW(), updated_at = NOW() WHERE wp_id = ${id} AND deleted_at IS NULL`,
  )

  // 2. Soft-delete WP
  const [deleted] = await db
    .update(wpDaerah)
    .set({
      deletedAt: new Date(),
      status: 'NONAKTIF',
      updatedBy: deletedBy,
      updatedAt: new Date(),
    })
    .where(sql`${wpDaerah.id} = ${id} AND ${wpDaerah.deletedAt} IS NULL`)
    .returning()

  return deleted ?? null
}

/**
 * List WP with optional filters. Always excludes soft-deleted unless includeSoftDeleted=true.
 */
export async function listWp(options: {
  page?: number
  limit?: number
  status?: string
  includeSoftDeleted?: boolean
}): Promise<{ rows: WpRecord[]; total: number }> {
  const { page = 1, limit = 20, status, includeSoftDeleted = false } = options

  const offset = (page - 1) * limit

  const conditions: ReturnType<typeof sql>[] = []
  if (!includeSoftDeleted) conditions.push(sql`${wpDaerah.deletedAt} IS NULL`)
  if (status) conditions.push(sql`${wpDaerah.status} = ${status}`)

  const where = conditions.length > 0
    ? sql`WHERE ${sql.join(conditions, sql` AND `)}`
    : sql``

  const [rows, countResult] = await Promise.all([
    db.execute<WpRecord>(
      sql`SELECT * FROM wp_daerah ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    ),
    db.execute<{ count: string }>(
      sql`SELECT COUNT(*)::text AS count FROM wp_daerah ${where}`,
    ),
  ])

  return {
    rows: [...(rows as unknown as WpRecord[])],
    total: Number((countResult as unknown as Array<{ count: string }>)[0]?.count ?? 0),
  }
}

/**
 * Count objek_pajak_daerah rows linked to a WP (excludes soft-deleted objek).
 */
export async function countObjekByWpId(wpId: string): Promise<number> {
  const result = await db.execute<{ count: string }>(
    sql`SELECT COUNT(*)::text AS count FROM objek_pajak_daerah WHERE wp_id = ${wpId} AND deleted_at IS NULL`,
  )
  return Number((result as unknown as Array<{ count: string }>)[0]?.count ?? 0)
}

/**
 * Search WP by query string. Detects NIK, NPWPD prefix, or nama trigram.
 * Optionally restrict to a kodeWilayah prefix.
 */
export async function searchWp(
  q: string,
  options: { limit?: number } = {},
): Promise<WpRecord[]> {
  const { limit = 20 } = options

  let whereClause: ReturnType<typeof sql>

  if (/^\d{16}$/.test(q)) {
    // NIK exact match
    whereClause = sql`nik = ${q} AND deleted_at IS NULL`
  } else if (/^[A-Z0-9]{4}\d{4}\d{4}/.test(q)) {
    // NPWPD prefix (format baru tanpa titik)
    whereClause = sql`npwpd LIKE ${q + '%'} AND deleted_at IS NULL`
  } else {
    // Name ILIKE search
    whereClause = sql`nama ILIKE ${'%' + q + '%'} AND deleted_at IS NULL`
  }

  const result = await db.execute<WpRecord>(
    sql`SELECT * FROM wp_daerah WHERE ${whereClause} ORDER BY nama LIMIT ${limit}`,
  )

  return [...(result as unknown as WpRecord[])]
}
