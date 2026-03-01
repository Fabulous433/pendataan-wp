-- ============================================================
-- MIGRATION: wilayah refactor + PBJT typed tables
-- Run via: docker exec -i pendataan-wp-db psql -U postgres pendataan_wp < ...
-- ============================================================

-- ── 1. ref_wilayah: drop unused columns ──────────────────────────────────────

ALTER TABLE ref_wilayah DROP COLUMN IF EXISTS kode_bps;
ALTER TABLE ref_wilayah DROP COLUMN IF EXISTS kode_kemendagri;

-- ── 2. wp_daerah: add asal_wp enum + new wilayah FK columns ─────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'asal_wp') THEN
    CREATE TYPE asal_wp AS ENUM ('DALAM_DAERAH', 'LUAR_DAERAH');
  END IF;
END $$;

ALTER TABLE wp_daerah
  ADD COLUMN IF NOT EXISTS asal_wp asal_wp NOT NULL DEFAULT 'DALAM_DAERAH',
  ADD COLUMN IF NOT EXISTS kode_kecamatan text
    REFERENCES ref_wilayah(kode_wilayah) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD COLUMN IF NOT EXISTS kode_kelurahan text
    REFERENCES ref_wilayah(kode_wilayah) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD COLUMN IF NOT EXISTS kecamatan_luar text,
  ADD COLUMN IF NOT EXISTS kelurahan_luar text;

-- Drop old free-text columns (data loss acceptable: never populated correctly)
ALTER TABLE wp_daerah
  DROP COLUMN IF EXISTS kelurahan,
  DROP COLUMN IF EXISTS kecamatan,
  DROP COLUMN IF EXISTS kode_wilayah;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_wp_kode_kecamatan ON wp_daerah(kode_kecamatan);
CREATE INDEX IF NOT EXISTS idx_wp_kode_kelurahan ON wp_daerah(kode_kelurahan);

-- ── 3. objek_pajak_daerah: replace kode_wilayah with FK columns ──────────────

ALTER TABLE objek_pajak_daerah
  ADD COLUMN IF NOT EXISTS kode_kecamatan text
    REFERENCES ref_wilayah(kode_wilayah) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD COLUMN IF NOT EXISTS kode_kelurahan text
    REFERENCES ref_wilayah(kode_wilayah) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE objek_pajak_daerah DROP COLUMN IF EXISTS kode_wilayah;

CREATE INDEX IF NOT EXISTS idx_objek_kode_kecamatan ON objek_pajak_daerah(kode_kecamatan);
CREATE INDEX IF NOT EXISTS idx_objek_kode_kelurahan ON objek_pajak_daerah(kode_kelurahan);

-- ── 4. Drop old objek_pbjt table and segmen_pbjt enum ────────────────────────

DROP TABLE IF EXISTS objek_pbjt;
DROP TYPE  IF EXISTS segmen_pbjt;

-- ── 5. Create typed PBJT tables ───────────────────────────────────────────────

-- MK — Makanan & Minuman
CREATE TABLE IF NOT EXISTS objek_pbjt_mk (
  id                     text PRIMARY KEY,
  objek_id               text NOT NULL UNIQUE REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE,
  jenis_usaha            text,
  kapasitas_kursi        int,
  jam_buka               text,
  jam_tutup              text,
  estimasi_omzet_harian  text,
  menyediakan_alkohol    boolean NOT NULL DEFAULT false,
  created_at             timestamptz NOT NULL DEFAULT NOW(),
  updated_at             timestamptz NOT NULL DEFAULT NOW()
);

-- HT — Hotel / Penginapan
CREATE TABLE IF NOT EXISTS objek_pbjt_ht (
  id                     text PRIMARY KEY,
  objek_id               text NOT NULL UNIQUE REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE,
  jenis_penginapan       text,
  jumlah_kamar           int,
  bintang                smallint CHECK (bintang BETWEEN 1 AND 5),
  jam_check_in           text,
  jam_check_out          text,
  estimasi_omzet_harian  text,
  created_at             timestamptz NOT NULL DEFAULT NOW(),
  updated_at             timestamptz NOT NULL DEFAULT NOW()
);

-- HB — Hiburan
CREATE TABLE IF NOT EXISTS objek_pbjt_hb (
  id                     text PRIMARY KEY,
  objek_id               text NOT NULL UNIQUE REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE,
  jenis_hiburan          text,
  kapasitas              int,
  jam_buka               text,
  jam_tutup              text,
  estimasi_omzet_harian  text,
  tarif_terendah         text,
  created_at             timestamptz NOT NULL DEFAULT NOW(),
  updated_at             timestamptz NOT NULL DEFAULT NOW()
);

-- PK — Parkir
CREATE TABLE IF NOT EXISTS objek_pbjt_pk (
  id                     text PRIMARY KEY,
  objek_id               text NOT NULL UNIQUE REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE,
  jenis_parkir           text,
  kapasitas_mobil        int,
  kapasitas_motor        int,
  estimasi_omzet_harian  text,
  tarif_mobil            text,
  tarif_motor            text,
  created_at             timestamptz NOT NULL DEFAULT NOW(),
  updated_at             timestamptz NOT NULL DEFAULT NOW()
);

-- LS — Listrik / Tenaga Listrik
CREATE TABLE IF NOT EXISTS objek_pbjt_ls (
  id                              text PRIMARY KEY,
  objek_id                        text NOT NULL UNIQUE REFERENCES objek_pajak_daerah(id) ON DELETE CASCADE,
  sumber_listrik                  text,
  daya_tersambung_kva             text,
  estimasi_penggunaan_kwh_bulan   text,
  created_at                      timestamptz NOT NULL DEFAULT NOW(),
  updated_at                      timestamptz NOT NULL DEFAULT NOW()
);
