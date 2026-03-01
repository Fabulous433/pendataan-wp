import {
  pgTable,
  text,
  timestamp,
  pgEnum,
  boolean,
} from 'drizzle-orm/pg-core'

export const userRoleEnum = pgEnum('user_role', [
  'SUPERADMIN',
  'ADMIN_BAPENDA',
  'SUPERVISOR',
  'PETUGAS_LAPANGAN',
  'OPERATOR_INTEGRASI',
])

export const userStatusEnum = pgEnum('user_status', [
  'AKTIF',
  'NONAKTIF',
])

export const users = pgTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  nama: text('nama').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRoleEnum('role').notNull(),
  status: userStatusEnum('status').notNull().default('AKTIF'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdBy: text('created_by'), // nullable for superadmin bootstrap
})
