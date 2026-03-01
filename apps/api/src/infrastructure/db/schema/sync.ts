import {
  pgTable,
  text,
  timestamp,
  boolean,
  jsonb,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core'
import { users } from './users'

export const conflictTypeEnum = pgEnum('conflict_type', [
  'CONCURRENT_UPDATE',
  'UPDATE_AFTER_DELETE',
  'CLOCK_SKEW',
])

export const conflictResolutionEnum = pgEnum('conflict_resolution', [
  'LWW_SERVER',    // last-write-wins, server version kept
  'LWW_CLIENT',    // last-write-wins, client version applied
  'MERGED',        // non-overlapping field merge, no conflict
  'REJECTED',      // rejected by server
])

/**
 * Tracks the last sync watermark per user per entity type.
 * Used by pull endpoint to serve delta since lastSyncAt.
 */
export const syncCheckpoint = pgTable('sync_checkpoint', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  deviceId: text('device_id').notNull(),
  entityType: text('entity_type').notNull(),
  lastSyncAt: timestamp('last_sync_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Append-only conflict log (Story 5.4, 5.5).
 * Only needs_review, reviewed_by, reviewed_at, review_note are ever updated.
 */
export const syncConflictLog = pgTable(
  'sync_conflict_log',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    conflictType: conflictTypeEnum('conflict_type').notNull(),
    resolution: conflictResolutionEnum('resolution').notNull(),
    // JSONB snapshots of both versions
    serverVersion: jsonb('server_version').notNull(),
    clientVersion: jsonb('client_version').notNull(),
    deviceId: text('device_id'),
    pushedBy: text('pushed_by').references(() => users.id),
    occurredAt: timestamp('occurred_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Review fields — only these 4 columns may be updated post-insert
    needsReview: boolean('needs_review').notNull().default(true),
    reviewedBy: text('reviewed_by').references(() => users.id),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewNote: text('review_note'),
  },
  (table) => ({
    idxNeedsReview: index('idx_conflict_needs_review').on(table.needsReview),
    idxEntityType: index('idx_conflict_entity_type').on(table.entityType),
  }),
)
