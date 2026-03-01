import {
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { wpDaerah, wpStatusEnum } from './wp-daerah'
import { objekPajakDaerah, objekStatusEnum } from './objek-pajak'
import { users } from './users'

/**
 * Immutable history of WP status changes (Story 2.4)
 * Rows are append-only — no UPDATE or DELETE allowed at application level
 */
export const riwayatStatusWp = pgTable('riwayat_status_wp', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  wpId: text('wp_id')
    .notNull()
    .references(() => wpDaerah.id),
  statusLama: wpStatusEnum('status_lama').notNull(),
  statusBaru: wpStatusEnum('status_baru').notNull(),
  alasan: text('alasan').notNull(),
  diubahOleh: text('diubah_oleh')
    .notNull()
    .references(() => users.id),
  diubahPada: timestamp('diubah_pada', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Immutable history of objek pajak status changes (Story 3.4)
 */
export const riwayatStatusObjek = pgTable('riwayat_status_objek', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .references(() => objekPajakDaerah.id),
  statusLama: objekStatusEnum('status_lama').notNull(),
  statusBaru: objekStatusEnum('status_baru').notNull(),
  alasan: text('alasan').notNull(),
  diubahOleh: text('diubah_oleh')
    .notNull()
    .references(() => users.id),
  diubahPada: timestamp('diubah_pada', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
