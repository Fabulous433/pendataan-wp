import { sql } from 'drizzle-orm'
import { db } from '../client'
import { refRekeningPajak } from '../schema/ref-rekening-pajak'

export type RekeningPajakRecord = typeof refRekeningPajak.$inferSelect

/**
 * Find a rekening pajak by primary key. Returns null if not found.
 */
export async function findRekeningPajakById(id: string): Promise<RekeningPajakRecord | null> {
  const rows = await db
    .select()
    .from(refRekeningPajak)
    .where(sql`${refRekeningPajak.id} = ${id}`)
    .limit(1)

  return rows[0] ?? null
}

/**
 * List rekening pajak by jenis pajak daerah ID.
 */
export async function listRekeningByJenisPajak(
  jenisPajakDaerahId: string,
  aktifOnly = true,
): Promise<RekeningPajakRecord[]> {
  const conditions = [sql`${refRekeningPajak.jenisPajakDaerahId} = ${jenisPajakDaerahId}`]
  if (aktifOnly) {
    conditions.push(sql`${refRekeningPajak.aktif} = TRUE`)
  }
  const whereClause = conditions.reduce((acc, c) => sql`${acc} AND ${c}`)
  return db
    .select()
    .from(refRekeningPajak)
    .where(whereClause)
    .orderBy(refRekeningPajak.kodeRekening)
}

/**
 * List all active rekening pajak.
 */
export async function listAllRekeningPajak(aktifOnly = true): Promise<RekeningPajakRecord[]> {
  if (aktifOnly) {
    return db
      .select()
      .from(refRekeningPajak)
      .where(sql`${refRekeningPajak.aktif} = TRUE`)
      .orderBy(refRekeningPajak.kodeRekening)
  }
  return db.select().from(refRekeningPajak).orderBy(refRekeningPajak.kodeRekening)
}

export const rekeningPajakRepo = {
  findRekeningPajakById,
  listRekeningByJenisPajak,
  listAllRekeningPajak,
}
