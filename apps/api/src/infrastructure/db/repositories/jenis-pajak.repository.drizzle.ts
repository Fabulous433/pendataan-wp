import { sql } from 'drizzle-orm'
import { db } from '../client'
import { jenisPajakDaerah } from '../schema/jenis-pajak'

export type JenisPajakRecord = typeof jenisPajakDaerah.$inferSelect

/**
 * Find a jenis pajak by primary key. Returns null if not found.
 */
export async function findJenisPajakById(id: string): Promise<JenisPajakRecord | null> {
  const rows = await db
    .select()
    .from(jenisPajakDaerah)
    .where(sql`${jenisPajakDaerah.id} = ${id}`)
    .limit(1)

  return rows[0] ?? null
}

/**
 * List all active jenis pajak.
 */
export async function listJenisPajak(aktifOnly = true): Promise<JenisPajakRecord[]> {
  if (aktifOnly) {
    return db
      .select()
      .from(jenisPajakDaerah)
      .where(sql`${jenisPajakDaerah.aktif} = TRUE`)
  }
  return db.select().from(jenisPajakDaerah)
}
