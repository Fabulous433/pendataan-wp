import { desc, sql } from 'drizzle-orm'
import { db } from '../client'
import { riwayatStatusWp, riwayatStatusObjek } from '../schema/riwayat-status'

export type RiwayatStatusRecord = typeof riwayatStatusWp.$inferSelect
export type NewRiwayatStatusRecord = typeof riwayatStatusWp.$inferInsert

export type RiwayatStatusObjekRecord = typeof riwayatStatusObjek.$inferSelect
export type NewRiwayatStatusObjekRecord = typeof riwayatStatusObjek.$inferInsert

/**
 * Append a new status-change entry. Caller must supply alasan (notNull in schema).
 */
export async function writeRiwayatStatusWp(
  data: NewRiwayatStatusRecord,
): Promise<RiwayatStatusRecord> {
  const [row] = await db.insert(riwayatStatusWp).values(data).returning()
  return row!
}

/**
 * Return full status history for a WP, newest-first.
 */
export async function getRiwayatStatusWp(wpId: string): Promise<RiwayatStatusRecord[]> {
  return db
    .select()
    .from(riwayatStatusWp)
    .where(sql`${riwayatStatusWp.wpId} = ${wpId}`)
    .orderBy(desc(riwayatStatusWp.diubahPada))
}

// ── Objek Status Riwayat (Story 3.4) ─────────────────────────────────────────

/**
 * Append a new status-change entry for objek_pajak_daerah.
 */
export async function writeRiwayatStatusObjek(
  data: NewRiwayatStatusObjekRecord,
): Promise<RiwayatStatusObjekRecord> {
  const [row] = await db.insert(riwayatStatusObjek).values(data).returning()
  return row!
}

/**
 * Return full status history for an objek, newest-first.
 */
export async function getRiwayatStatusObjek(objekId: string): Promise<RiwayatStatusObjekRecord[]> {
  return db
    .select()
    .from(riwayatStatusObjek)
    .where(sql`${riwayatStatusObjek.objekId} = ${objekId}`)
    .orderBy(desc(riwayatStatusObjek.diubahPada))
}
