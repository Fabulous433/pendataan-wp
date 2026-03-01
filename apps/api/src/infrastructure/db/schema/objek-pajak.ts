import {
  pgTable,
  text,
  timestamp,
  jsonb,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { geography } from '../types'
import { jenisPajakDaerah } from './jenis-pajak'
import { refRekeningPajak } from './ref-rekening-pajak'
import { wpDaerah } from './wp-daerah'
import { refWilayah } from './ref-wilayah'
import { users } from './users'

export const objekStatusEnum = pgEnum('objek_status', [
  'AKTIF',
  'NONAKTIF',
  'SENGKETA',
  'DITUTUP',
])

export const objekPajakDaerah = pgTable(
  'objek_pajak_daerah',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    kodeObjek: text('kode_objek').notNull().unique(),
    namaObjek: text('nama_objek').notNull(),
    wpId: text('wp_id')
      .notNull()
      .references(() => wpDaerah.id),
    jenisPajakId: text('jenis_pajak_id')
      .notNull()
      .references(() => jenisPajakDaerah.id),
    // Rekening pajak yang dipilih saat pendaftaran OP
    // NULL untuk Reklame & MBLB (tidak terikat 1 rekening pajak)
    rekeningPajakId: text('rekening_pajak_id')
      .references(() => refRekeningPajak.id),
    status: objekStatusEnum('status').notNull().default('AKTIF'),

    // Location
    // GEOGRAPHY(POINT, 4326) with GIST index (idx_objek_koordinat)
    koordinat: geography('koordinat'),
    alamat: text('alamat'),
    // Wilayah lokasi objek pajak → FK ke ref_wilayah (kode PATDA)
    kodeKecamatan: text('kode_kecamatan')
      .references(() => refWilayah.kodeWilayah),
    kodeKelurahan: text('kode_kelurahan')
      .references(() => refWilayah.kodeWilayah),

    // Photos (array of URL strings stored as JSONB)
    fotoUrls: jsonb('foto_urls').$type<string[]>().notNull().default(sql`'[]'::jsonb`),

    // Device that captured this record (for offline sync)
    deviceId: text('device_id'),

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
    // GIST index for PostGIS bounding box queries (Story 4.1, Story 3.1 AC)
    // NOTE: Actual GIST index created via raw SQL in 0000_extensions_and_triggers.sql
    // because Drizzle does not support .using('gist') on custom types natively
    idxKodeKecamatan: index('idx_objek_kode_kecamatan').on(table.kodeKecamatan),
    idxKodeKelurahan: index('idx_objek_kode_kelurahan').on(table.kodeKelurahan),
    idxJenisPajak: index('idx_objek_jenis_pajak').on(table.jenisPajakId),
    idxRekeningPajak: index('idx_objek_rekening_pajak').on(table.rekeningPajakId),
    idxWpId: index('idx_objek_wp_id').on(table.wpId),
    idxStatus: index('idx_objek_status').on(table.status),
  }),
)
