import {
  pgTable,
  text,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core'

export const jenisPajakDaerah = pgTable('jenis_pajak_daerah', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  kode: text('kode').notNull().unique(),
  nama: text('nama').notNull(),
  warnaHex: text('warna_hex').notNull(), // e.g., '#F97316'
  isPbjt: boolean('is_pbjt').notNull().default(false),
  // Kode Rekening Pajak level 4 (posisi AA dalam format NOPD AA.BB.CC.XXXX)
  // e.g. '09' (Reklame), '14' (MBLB), '19' (PBJT), null (BPHTB — no NOPD)
  kodeRekPajak: text('kode_rek_pajak'),
  aktif: boolean('aktif').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
