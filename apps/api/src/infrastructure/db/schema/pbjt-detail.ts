/**
 * Separate PBJT detail tables — one per segmen PBJT.
 * Each table has a one-to-one FK to objek_pajak_daerah.
 *
 * Segmen:
 *   MK  Makanan & Minuman
 *   HT  Hotel / Penginapan
 *   HB  Hiburan
 *   PK  Parkir
 *   LS  Listrik / Tenaga Listrik
 */
import {
  pgTable,
  text,
  integer,
  smallint,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core'
import { objekPajakDaerah } from './objek-pajak'

// ── Makanan & Minuman ─────────────────────────────────────────────────────────

export const objekPbjtMk = pgTable('objek_pbjt_mk', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisUsaha: text('jenis_usaha'),              // warung, rumah makan, restoran, cafe, dll
  kapasitasKursi: integer('kapasitas_kursi'),
  jamBuka: text('jam_buka'),                    // HH:MM
  jamTutup: text('jam_tutup'),                  // HH:MM
  estimasiOmzetHarian: text('estimasi_omzet_harian'),
  menyediakanAlkohol: boolean('menyediakan_alkohol').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Hotel / Penginapan ────────────────────────────────────────────────────────

export const objekPbjtHt = pgTable('objek_pbjt_ht', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisPenginapan: text('jenis_penginapan'),    // hotel, guest house, losmen, villa, resort
  jumlahKamar: integer('jumlah_kamar'),
  bintang: smallint('bintang'),                 // 1-5, nullable
  jamCheckIn: text('jam_check_in'),             // HH:MM
  jamCheckOut: text('jam_check_out'),           // HH:MM
  estimasiOmzetHarian: text('estimasi_omzet_harian'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Hiburan ───────────────────────────────────────────────────────────────────

export const objekPbjtHb = pgTable('objek_pbjt_hb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisHiburan: text('jenis_hiburan'),          // karaoke, bioskop, billiard, spa, refleksi, diskotek
  kapasitas: integer('kapasitas'),
  jamBuka: text('jam_buka'),                    // HH:MM
  jamTutup: text('jam_tutup'),                  // HH:MM
  estimasiOmzetHarian: text('estimasi_omzet_harian'),
  tarifTerendah: text('tarif_terendah'),         // harga tiket/sesi terendah
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Parkir ────────────────────────────────────────────────────────────────────

export const objekPbjtPk = pgTable('objek_pbjt_pk', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisParkir: text('jenis_parkir'),            // terbuka, gedung, tepi jalan
  kapasitasMobil: integer('kapasitas_mobil'),
  kapasitasMotor: integer('kapasitas_motor'),
  estimasiOmzetHarian: text('estimasi_omzet_harian'),
  tarifMobil: text('tarif_mobil'),              // tarif per jam
  tarifMotor: text('tarif_motor'),              // tarif per jam
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Listrik / Tenaga Listrik ──────────────────────────────────────────────────

export const objekPbjtLs = pgTable('objek_pbjt_ls', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  sumberListrik: text('sumber_listrik'),                           // PLN, genset diesel, PLTS, PLTM
  dayaTersambungKva: text('daya_tersambung_kva'),                  // stored as text to avoid float precision
  estimasiPenggunaanKwhBulan: text('estimasi_penggunaan_kwh_bulan'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
