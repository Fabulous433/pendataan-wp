-- ============================================================
-- MIGRATION: detail tables for non-PBJT jenis pajak
-- Run via: docker exec -i pendataan-wp-db psql -U postgres pendataan_wp < ...
--
-- Tables created:
--   objek_detail_rekl      — Pajak Reklame
--   objek_detail_air_th    — Pajak Air Tanah
--   objek_detail_sbw       — Pajak Sarang Burung Walet
--   objek_detail_bphtb     — BPHTB
--   objek_detail_mblb      — Pajak Mineral Bukan Logam dan Batuan
--   objek_detail_ops_pkb   — Opsen Pajak Kendaraan Bermotor
--   objek_detail_ops_bbnkb — Opsen BBN Kendaraan Bermotor
--   objek_detail_ops_mblb  — Opsen Pajak MBLB
-- ============================================================

-- ── 1. Reklame ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_rekl (
  id                      text        PRIMARY KEY,
  objek_id                text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  judul_reklame           text,
  jenis_konstruksi        text,         -- baru / lama / renovasi
  ukuran_panjang          text,         -- meter (text untuk presisi)
  ukuran_lebar            text,         -- meter
  luas_total              text,         -- m²
  nilai_sewa              text,         -- estimasi nilai kontrak sewa
  lama_pemasangan_hari    integer,
  tanggal_pasang          date,
  tanggal_lepas           date,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

-- ── 2. Air Tanah ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_air_th (
  id                          text        PRIMARY KEY,
  objek_id                    text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  ada_alat_pengukur           boolean     DEFAULT false,
  tipe_kriteria_air           text,   -- air bersih, industri, perkebunan, dll
  kelompok_usaha              text,   -- hotel, industri, pertanian, dll
  kedalaman_sumur_meter       text,
  estimasi_volume_m3_bulan    text,
  estimasi_omzet_usaha        text,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);

-- ── 3. Sarang Burung Walet ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_sbw (
  id                            text        PRIMARY KEY,
  objek_id                      text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  tipe_sarang                   text,   -- buatan / alam
  luas_gedung_m2                text,
  jumlah_lantai                 integer,
  estimasi_produksi_kg_bulan    text,
  harga_per_kg                  text,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now()
);

-- ── 4. BPHTB ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_bphtb (
  id                          text        PRIMARY KEY,
  objek_id                    text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  luas_tanah_m2               text,
  luas_bangunan_m2            text,
  njop_tanah                  text,   -- Nilai Jual Objek Pajak tanah
  njop_bangunan               text,
  njop_total                  text,
  jenis_tanah                 text,   -- sawah, kebun, perumahan, dll
  jenis_penggunaan_bangunan   text,   -- rumah tinggal, ruko, gudang, dll
  jenis_transaksi             text,   -- jual beli, hibah, wasiat, lelang, waris, tukar-menukar
  nama_pihak_kedua            text,
  nik_pihak_kedua             text,
  alamat_pihak_kedua          text,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);

-- ── 5. Mineral Bukan Logam dan Batuan ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_mblb (
  id                          text        PRIMARY KEY,
  objek_id                    text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  jenis_mineral               text,   -- batubara, pasir, batu, tanah liat, dll
  lokasi_tambang              text,
  luas_area_tambang           text,   -- hektar
  volume_produksi_m3_bulan    text,
  izin_usaha_nomor            text,   -- nomor IUP / SIPD
  estimasi_omzet_bulan        text,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);

-- ── 6. Opsen Pajak Kendaraan Bermotor ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_ops_pkb (
  id                  text        PRIMARY KEY,
  objek_id            text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  jenis_kendaraan     text,   -- sepeda motor, mobil penumpang, truk, bus, alat berat
  no_polisi           text,
  merek_kendaraan     text,
  tahun_kendaraan     integer,
  cc_mesin            integer,
  bobot_kendaraan_kg  integer,    -- untuk kendaraan berat / truk
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ── 7. Opsen BBN Kendaraan Bermotor ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_ops_bbnkb (
  id                  text        PRIMARY KEY,
  objek_id            text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  jenis_kendaraan     text,
  no_polisi           text,
  merek_kendaraan     text,
  tahun_kendaraan     integer,
  status_kendaraan    text,   -- baru / bekas
  nama_penjual        text,
  nik_penjual         text,
  alamat_penjual      text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ── 8. Opsen Pajak MBLB ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS objek_detail_ops_mblb (
  id                          text        PRIMARY KEY,
  objek_id                    text        NOT NULL UNIQUE
    REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE ON UPDATE CASCADE,
  jenis_mineral               text,
  volume_produksi_m3_bulan    text,
  estimasi_omzet_bulan        text,
  asal_daerah                 text,   -- kabupaten/kota asal mineral
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
