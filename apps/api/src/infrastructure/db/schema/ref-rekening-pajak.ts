import {
  pgTable,
  text,
  boolean,
  timestamp,
  index,
} from 'drizzle-orm/pg-core'
import { jenisPajakDaerah } from './jenis-pajak'

/**
 * ref_rekening_pajak — Kode Rekening Pajak Daerah per Kepmendagri
 *
 * Source: KEPMENDAGRI NO. 050-5889 TAHUN 2021,
 *         KEPMENDAGRI NO. 900.1.15.5-1317 TAHUN 2023,
 *         SURAT DIRJEN BINA KEUDA NO. 900.1.15.5-20741-KEUDA TAHUN 2023 (HKPD PDL)
 *
 * Used for NOPD generation: AA.BB.CC.XXXX
 *   AA = kodePajak    (posisi 4 kode rekening)
 *   BB = kodeSubPajak (posisi 5)
 *   CC = kodeRincian  (2 digit terakhir posisi 6)
 */
export const refRekeningPajak = pgTable(
  'ref_rekening_pajak',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    kodeRekening: text('kode_rekening').notNull().unique(), // e.g. '4.1.01.09.01.0001'
    namaRekening: text('nama_rekening').notNull(),
    jenisPajakDaerahId: text('jenis_pajak_daerah_id')
      .notNull()
      .references(() => jenisPajakDaerah.id),
    kodePajak: text('kode_pajak').notNull(),       // AA — 2 digit, e.g. '09'
    kodeSubPajak: text('kode_sub_pajak').notNull(), // BB — 2 digit, e.g. '01'
    kodeRincian: text('kode_rincian').notNull(),     // CC — 2 digit (last 2 of sub-sub), e.g. '01'
    keterangan: text('keterangan'),
    aktif: boolean('aktif').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    idxJenisPajak: index('idx_rek_pajak_jenis').on(table.jenisPajakDaerahId),
    idxKodePajak: index('idx_rek_pajak_kode').on(
      table.kodePajak,
      table.kodeSubPajak,
      table.kodeRincian,
    ),
  }),
)
