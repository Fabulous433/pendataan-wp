/**
 * Detail tables for non-PBJT jenis pajak.
 * Each table has a one-to-one FK to objek_pajak_daerah.
 *
 * Tables:
 *   objek_detail_rekl     — Pajak Reklame
 *   objek_detail_air_th   — Pajak Air Tanah
 *   objek_detail_sbw      — Pajak Sarang Burung Walet
 *   objek_detail_bphtb    — BPHTB
 *   objek_detail_mblb     — Pajak Mineral Bukan Logam dan Batuan
 *   objek_detail_ops_pkb  — Opsen Pajak Kendaraan Bermotor
 *   objek_detail_ops_bbnkb— Opsen BBN Kendaraan Bermotor
 *   objek_detail_ops_mblb — Opsen Pajak MBLB
 */
import {
  pgTable,
  text,
  integer,
  boolean,
  date,
  timestamp,
} from 'drizzle-orm/pg-core'
import { objekPajakDaerah } from './objek-pajak'

// ── Reklame ───────────────────────────────────────────────────────────────────

export const objekDetailRekl = pgTable('objek_detail_rekl', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  judulReklame: text('judul_reklame'),
  jenisKonstruksi: text('jenis_konstruksi'),    // baru / lama / renovasi
  ukuranPanjang: text('ukuran_panjang'),         // meter (text utk presisi)
  ukuranLebar: text('ukuran_lebar'),             // meter
  luasTotal: text('luas_total'),                 // m² (opsional, bisa dihitung)
  nilaiSewa: text('nilai_sewa'),                 // estimasi nilai kontrak sewa
  lamaPemasanganHari: integer('lama_pemasangan_hari'),
  tanggalPasang: date('tanggal_pasang'),
  tanggalLepas: date('tanggal_lepas'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Air Tanah ─────────────────────────────────────────────────────────────────

export const objekDetailAirTh = pgTable('objek_detail_air_th', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  adaAlatPengukur: boolean('ada_alat_pengukur').default(false),
  tipeKriteriaAir: text('tipe_kriteria_air'),         // air bersih, industri, perkebunan, dll
  kelompokUsaha: text('kelompok_usaha'),               // hotel, industri, pertanian, dll
  kedalamanSumurMeter: text('kedalaman_sumur_meter'),
  estimasiVolumeM3Bulan: text('estimasi_volume_m3_bulan'),
  estimasiOmzetUsaha: text('estimasi_omzet_usaha'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Sarang Burung Walet ───────────────────────────────────────────────────────

export const objekDetailSbw = pgTable('objek_detail_sbw', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  tipeSarang: text('tipe_sarang'),                     // buatan / alam
  luasGedungM2: text('luas_gedung_m2'),
  jumlahLantai: integer('jumlah_lantai'),
  estimasiProduksiKgBulan: text('estimasi_produksi_kg_bulan'),
  hargaPerKg: text('harga_per_kg'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── BPHTB ─────────────────────────────────────────────────────────────────────

export const objekDetailBphtb = pgTable('objek_detail_bphtb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  luasTanahM2: text('luas_tanah_m2'),
  luasBangunanM2: text('luas_bangunan_m2'),
  njopTanah: text('njop_tanah'),                       // Nilai Jual Objek Pajak tanah
  njopBangunan: text('njop_bangunan'),
  njopTotal: text('njop_total'),
  jenisTanah: text('jenis_tanah'),                     // sawah, kebun, perumahan, dll
  jenisPenggunaanBangunan: text('jenis_penggunaan_bangunan'), // rumah tinggal, ruko, gudang, dll
  jenisTransaksi: text('jenis_transaksi'),             // jual beli, hibah, wasiat, lelang, waris, tukar-menukar
  // Pihak II (penjual / pemberi hibah / pewaris / pemenang lelang)
  namaPihakKedua: text('nama_pihak_kedua'),
  nikPihakKedua: text('nik_pihak_kedua'),
  alamatPihakKedua: text('alamat_pihak_kedua'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── MBLB ─────────────────────────────────────────────────────────────────────

export const objekDetailMblb = pgTable('objek_detail_mblb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisMineral: text('jenis_mineral'),                 // batubara, pasir, batu, tanah liat, dll
  lokasiTambang: text('lokasi_tambang'),
  luasAreaTambang: text('luas_area_tambang'),          // hektar
  volumeProduksiM3Bulan: text('volume_produksi_m3_bulan'),
  izinUsahaNomor: text('izin_usaha_nomor'),            // nomor IUP / SIPD
  estimasiOmzetBulan: text('estimasi_omzet_bulan'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Opsen PKB ─────────────────────────────────────────────────────────────────

export const objekDetailOpsPkb = pgTable('objek_detail_ops_pkb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisKendaraan: text('jenis_kendaraan'),             // sepeda motor, mobil penumpang, truk, bus, alat berat
  noPolisi: text('no_polisi'),
  merekKendaraan: text('merek_kendaraan'),
  tahunKendaraan: integer('tahun_kendaraan'),
  ccMesin: integer('cc_mesin'),
  bobotKendaraanKg: integer('bobot_kendaraan_kg'),     // untuk kendaraan berat / truk
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Opsen BBN-KB ──────────────────────────────────────────────────────────────

export const objekDetailOpsBbnkb = pgTable('objek_detail_ops_bbnkb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisKendaraan: text('jenis_kendaraan'),
  noPolisi: text('no_polisi'),
  merekKendaraan: text('merek_kendaraan'),
  tahunKendaraan: integer('tahun_kendaraan'),
  statusKendaraan: text('status_kendaraan'),           // baru / bekas
  // Data penjual / pihak yang mengalihkan
  namaPenjual: text('nama_penjual'),
  nikPenjual: text('nik_penjual'),
  alamatPenjual: text('alamat_penjual'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ── Opsen MBLB ────────────────────────────────────────────────────────────────

export const objekDetailOpsMblb = pgTable('objek_detail_ops_mblb', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  objekId: text('objek_id')
    .notNull()
    .unique()
    .references(() => objekPajakDaerah.id),
  jenisMineral: text('jenis_mineral'),
  volumeProduksiM3Bulan: text('volume_produksi_m3_bulan'),
  estimasiOmzetBulan: text('estimasi_omzet_bulan'),
  asalDaerah: text('asal_daerah'),                     // daerah kabupaten/kota asal mineral
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
