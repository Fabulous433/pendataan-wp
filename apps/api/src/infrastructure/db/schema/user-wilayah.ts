import {
  pgTable,
  text,
  boolean,
  timestamp,
  index,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { refWilayah } from './ref-wilayah'

/**
 * Assigns petugas lapangan to one or more kelurahan/kecamatan.
 * Drives scope enforcement for all wilayah-scoped API calls (Story 6.2).
 */
export const userWilayahAssignment = pgTable(
  'user_wilayah_assignment',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    kodeWilayah: text('kode_wilayah')
      .notNull()
      .references(() => refWilayah.kodeWilayah),
    active: boolean('active').notNull().default(true),
    assignedBy: text('assigned_by').references(() => users.id),
    assignedAt: timestamp('assigned_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
  },
  (table) => ({
    idxUserId: index('idx_uwilayah_user_id').on(table.userId),
    idxKodeWilayah: index('idx_uwilayah_kode_wilayah').on(table.kodeWilayah),
    idxActive: index('idx_uwilayah_active').on(table.active),
  }),
)
