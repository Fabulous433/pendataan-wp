import {
  pgTable,
  text,
  timestamp,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { refWilayah } from './ref-wilayah'

export const jenisWpEnum = pgEnum('jenis_wp', ['OP', 'BU'])

export const tipeBadanUsahaEnum = pgEnum('tipe_badan_usaha', ['PT', 'CV', 'LAINNYA'])

export const wpStatusEnum = pgEnum('wp_status', [
  'AKTIF',
  'NONAKTIF',
  'BLOKIR',
  'SENGKETA',
])

/**
 * asalWpEnum: apakah WP berasal dari dalam daerah (PATDA) atau luar daerah.
 * LUAR_DAERAH → suffix NPWPD = "0000" (kecBps='00', kelBps='00')
 */
export const asalWpEnum = pgEnum('asal_wp', ['DALAM_DAERAH', 'LUAR_DAERAH'])

export const wpDaerah = pgTable(
  'wp_daerah',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    npwpd: text('npwpd').notNull().unique(),
    jenisWp: jenisWpEnum('jenis_wp').notNull(),
    tipeBadanUsaha: tipeBadanUsahaEnum('tipe_badan_usaha'),
    status: wpStatusEnum('status').notNull().default('AKTIF'),

    // Identity fields
    nama: text('nama').notNull(),
    // OP: NIK (16 digit). NIK is stored but NEVER logged in audit_log in full.
    nik: text('nik').unique(), // nullable for BU/IP
    // BU/IP: NPWP or NIB
    npwp: text('npwp'),
    nib: text('nib'),

    // Asal WP: dalam daerah (terdaftar SIMPATDA) atau luar daerah
    asalWp: asalWpEnum('asal_wp').notNull().default('DALAM_DAERAH'),

    // Contact & address
    alamat: text('alamat'),

    // Wilayah untuk WP dalam daerah → FK ke ref_wilayah (kode PATDA)
    kodeKecamatan: text('kode_kecamatan')
      .references(() => refWilayah.kodeWilayah),
    kodeKelurahan: text('kode_kelurahan')
      .references(() => refWilayah.kodeWilayah),

    // Wilayah untuk WP luar daerah → teks bebas
    kecamatanLuar: text('kecamatan_luar'),
    kelurahanLuar: text('kelurahan_luar'),

    telepon: text('telepon'),
    email: text('email'),

    // Business name (for BU)
    namaUsaha: text('nama_usaha'),

    // Soft delete
    deletedAt: timestamp('deleted_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: text('created_by').references(() => users.id),
    updatedBy: text('updated_by').references(() => users.id),
  },
  (table) => ({
    // NOTE: CHECK constraint (OP requires NIK) is defined in raw SQL:
    //   db/migrations/0000_extensions_and_triggers.sql
    //   CONSTRAINT wp_daerah_op_nik_required CHECK (jenis_wp != 'OP' OR nik IS NOT NULL)
    // GIN+trgm index on nama is also in that migration file.
    idxStatus: index('idx_wp_daerah_status').on(table.status),
    idxKodeKecamatan: index('idx_wp_daerah_kode_kecamatan').on(table.kodeKecamatan),
    idxKodeKelurahan: index('idx_wp_daerah_kode_kelurahan').on(table.kodeKelurahan),
    idxAsalWp: index('idx_wp_daerah_asal_wp').on(table.asalWp),
  }),
)
