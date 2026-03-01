import {
  pgTable,
  text,
  timestamp,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { users } from './users'

export const auditActionEnum = pgEnum('audit_action', [
  'CREATE',
  'UPDATE',
  'DELETE',
])

/**
 * Append-only audit log.
 * UPDATE and DELETE are blocked by PostgreSQL trigger:
 *   prevent_audit_log_mutation() — defined in 0000_extensions_and_triggers.sql
 *
 * NIK values in old_value/new_value MUST be masked before INSERT
 * using maskNik() from @core/utils/nik.ts
 */
export const auditLog = pgTable('audit_log', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  action: auditActionEnum('action').notNull(),
  entityType: text('entity_type').notNull(), // e.g. 'wp_daerah', 'objek_pajak_daerah'
  entityId: text('entity_id').notNull(),
  // Snapshot of values. NIK masked to '351234******5678' before storage.
  oldValue: jsonb('old_value'),
  newValue: jsonb('new_value'),
  performedBy: text('performed_by').references(() => users.id),
  deviceId: text('device_id'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
