# Struktur Tabel per Jenis Pajak Daerah

Dokumen ini menjelaskan struktur database untuk setiap jenis pajak daerah yang didukung sistem.

---

## Daftar Jenis Pajak

| Kode       | Nama Lengkap | AA (kodePajak) | PBJT? |
|------------|-------------|---------------|-------|
| `PBJT-MK`  | Pajak Barang & Jasa — Makanan & Minuman | `19` | ✓ |
| `PBJT-HT`  | Pajak Barang & Jasa — Hotel / Penginapan | `19` | ✓ |
| `PBJT-HB`  | Pajak Barang & Jasa — Hiburan | `19` | ✓ |
| `PBJT-PK`  | Pajak Barang & Jasa — Parkir | `19` | ✓ |
| `PBJT-LS`  | Pajak Barang & Jasa — Listrik | `19` | ✓ |
| `BPHTB`    | Bea Perolehan Hak atas Tanah dan Bangunan | — | ✗ |
| `REKL`     | Pajak Reklame | `09` | ✗ |
| `AIR-TH`   | Pajak Air Tanah | `12` | ✗ |
| `MBLB`     | Pajak Mineral Bukan Logam dan Batuan | `14` | ✗ |
| `SBW`      | Pajak Sarang Burung Walet | `13` | ✗ |
| `OPS-PKB`  | Opsen Pajak Kendaraan Bermotor | `20` | ✗ |
| `OPS-BBNKB`| Opsen Bea Balik Nama Kendaraan Bermotor | `21` | ✗ |
| `OPS-MBLB` | Opsen Pajak Mineral Bukan Logam dan Batuan | `18` | ✗ |

---

## Tabel Inti: `objek_pajak_daerah`

Semua objek pajak (untuk seluruh jenis pajak) memiliki record di tabel `objek_pajak_daerah`.

| Kolom            | Tipe                  | Keterangan |
|------------------|-----------------------|-----------|
| `id`             | `text` PK             | UUID auto-generated |
| `kode_objek`     | `text` UNIQUE NOT NULL | NOPD — format `AA.BB.CC.XXXX` |
| `nama_objek`     | `text` NOT NULL       | Nama objek pajak |
| `wp_id`          | `text` FK → `wp_daerah.id` | Wajib Pajak pemilik |
| `jenis_pajak_id` | `text` FK → `jenis_pajak_daerah.id` | Jenis pajak terdaftar |
| `rekening_pajak_id` | `text` FK → `ref_rekening_pajak.id` NULLABLE | Rekening pajak terpilih (NULL untuk REKL & MBLB) |
| `status`         | `enum` AKTIF/NONAKTIF/SENGKETA/DITUTUP | Status objek |
| `koordinat`      | `geography(POINT,4326)` NULLABLE | Koordinat GPS (PostGIS) |
| `alamat`         | `text` NULLABLE       | Alamat objek |
| `kode_kecamatan` | `text` FK → `ref_wilayah.kode_wilayah` NULLABLE | Kode PATDA kecamatan |
| `kode_kelurahan` | `text` FK → `ref_wilayah.kode_wilayah` NULLABLE | Kode PATDA kelurahan |
| `foto_urls`      | `jsonb` DEFAULT `[]`  | Array URL foto |
| `device_id`      | `text` NULLABLE       | ID perangkat (offline sync) |
| `deleted_at`     | `timestamptz` NULLABLE | Soft delete marker |
| `created_at`     | `timestamptz` NOT NULL | |
| `updated_at`     | `timestamptz` NOT NULL | |
| `created_by`     | `text` FK → `users.id` NULLABLE | |
| `updated_by`     | `text` FK → `users.id` NULLABLE | |

**Index:** `idx_objek_kode_kecamatan`, `idx_objek_kode_kelurahan`, `idx_objek_jenis_pajak`,
`idx_objek_rekening_pajak`, `idx_objek_wp_id`, `idx_objek_status`, `idx_objek_koordinat` (GIST).

---

## Tabel Detail PBJT

Khusus 5 kelompok PBJT, setiap objek memiliki record tambahan di tabel detail yang terhubung
melalui `objek_id` (FK ke `objek_pajak_daerah.id`, ONE-TO-ONE).

### `objek_pbjt_mk` — Makanan & Minuman (PBJT-MK)

NOPD prefix: `19.01.CC.XXXX`

| Kolom                  | Tipe        | Keterangan |
|------------------------|-------------|-----------|
| `id`                   | `text` PK   | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_usaha`          | `text`       | warung, rumah makan, restoran, cafe, dll |
| `kapasitas_kursi`      | `integer`    | Jumlah kursi |
| `jam_buka`             | `text`       | Format HH:MM |
| `jam_tutup`            | `text`       | Format HH:MM |
| `estimasi_omzet_harian`| `text`       | Estimasi omzet per hari (string untuk presisi) |
| `menyediakan_alkohol`  | `boolean` DEFAULT false | Apakah menyediakan minuman beralkohol |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=19, BB=01):**

| CC | Kode Rekening Lengkap   | Nama Rincian |
|----|-------------------------|-------------|
| `01` | `4.1.01.19.01.0001` | Restoran |
| `02` | `4.1.01.19.01.0002` | Katering |

---

### `objek_pbjt_ht` — Hotel / Penginapan (PBJT-HT)

NOPD prefix: `19.03.CC.XXXX`

| Kolom                  | Tipe         | Keterangan |
|------------------------|--------------|-----------|
| `id`                   | `text` PK    | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_penginapan`     | `text`        | hotel, guest house, losmen, villa, resort |
| `jumlah_kamar`         | `integer`     | Jumlah kamar |
| `bintang`              | `smallint` NULLABLE | Klasifikasi bintang 1–5 |
| `jam_check_in`         | `text`        | Format HH:MM |
| `jam_check_out`        | `text`        | Format HH:MM |
| `estimasi_omzet_harian`| `text`        | Estimasi omzet per hari |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=19, BB=03):**

| CC | Kode Rekening Lengkap   | Nama Rincian |
|----|-------------------------|-------------|
| `01` | `4.1.01.19.03.0001` | Hotel |
| `02` | `4.1.01.19.03.0002` | Hostel |
| `03` | `4.1.01.19.03.0003` | Vila |
| `04` | `4.1.01.19.03.0004` | Pondok Wisata |
| `05` | `4.1.01.19.03.0005` | Motel |
| `06` | `4.1.01.19.03.0006` | Losmen |
| `07` | `4.1.01.19.03.0007` | Wisma |
| `08` | `4.1.01.19.03.0008` | Pesanggarahan |
| `09` | `4.1.01.19.03.0009` | Guesthouse |
| `10` | `4.1.01.19.03.0010` | Tempat Tinggal Pribadi |
| `11` | `4.1.01.19.03.0011` | Glamping |

---

### `objek_pbjt_hb` — Hiburan (PBJT-HB)

NOPD prefix: `19.05.CC.XXXX`

| Kolom                  | Tipe         | Keterangan |
|------------------------|--------------|-----------|
| `id`                   | `text` PK    | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_hiburan`        | `text`        | karaoke, bioskop, billiard, spa, refleksi, diskotek |
| `kapasitas`            | `integer`     | Kapasitas pengunjung |
| `jam_buka`             | `text`        | Format HH:MM |
| `jam_tutup`            | `text`        | Format HH:MM |
| `estimasi_omzet_harian`| `text`        | Estimasi omzet per hari |
| `tarif_terendah`       | `text`        | Harga tiket/sesi terendah |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=19, BB=05):**

| CC | Kode Rekening Lengkap   | Nama Rincian |
|----|-------------------------|-------------|
| `01` | `4.1.01.19.05.0001` | Penayangan Film |
| `02` | `4.1.01.19.05.0002` | Kesenian Tradisional |
| `03` | `4.1.01.19.05.0003` | Kontes Kecantikan |
| `04` | `4.1.01.19.05.0004` | Pameran |
| `05` | `4.1.01.19.05.0005` | Sirkus / Akrobat |
| `06` | `4.1.01.19.05.0006` | Pacuan Kuda |
| `07` | `4.1.01.19.05.0007` | Permainan Ketangkasan |
| `08` | `4.1.01.19.05.0008` | Olahraga Permainan |
| `09` | `4.1.01.19.05.0009` | Rekreasi |
| `10` | `4.1.01.19.05.0010` | Panti Pijat / refleksi / Spa |
| `11` | `4.1.01.19.05.0011` | Diskotek / Kelab Malam / Pub |
| `12` | `4.1.01.19.05.0012` | Karaoke |

---

### `objek_pbjt_pk` — Parkir (PBJT-PK)

NOPD prefix: `19.04.CC.XXXX`

| Kolom                  | Tipe         | Keterangan |
|------------------------|--------------|-----------|
| `id`                   | `text` PK    | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_parkir`         | `text`        | terbuka, gedung, tepi jalan |
| `kapasitas_mobil`      | `integer`     | Kapasitas kendaraan roda 4 |
| `kapasitas_motor`      | `integer`     | Kapasitas kendaraan roda 2 |
| `estimasi_omzet_harian`| `text`        | Estimasi omzet per hari |
| `tarif_mobil`          | `text`        | Tarif per jam untuk mobil |
| `tarif_motor`          | `text`        | Tarif per jam untuk motor |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=19, BB=04):**

| CC | Kode Rekening Lengkap   | Nama Rincian |
|----|-------------------------|-------------|
| `01` | `4.1.01.19.04.0001` | Penyediaan Tempat Parkir |
| `02` | `4.1.01.19.04.0002` | Parkir Valet |

---

### `objek_pbjt_ls` — Listrik / Tenaga Listrik (PBJT-LS)

NOPD prefix: `19.02.CC.XXXX`

| Kolom                          | Tipe         | Keterangan |
|--------------------------------|--------------|-----------|
| `id`                           | `text` PK    | UUID |
| `objek_id`                     | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `sumber_listrik`               | `text`        | PLN, genset diesel, PLTS, PLTM |
| `daya_tersambung_kva`          | `text`        | Daya dalam KVA (disimpan sebagai text) |
| `estimasi_penggunaan_kwh_bulan`| `text`        | Estimasi penggunaan per bulan (KWh) |
| `created_at`                   | `timestamptz` | |
| `updated_at`                   | `timestamptz` | |

**Rekening Pajak (AA=19, BB=02):**

| CC | Kode Rekening Lengkap   | Nama Rincian |
|----|-------------------------|-------------|
| `01` | `4.1.01.19.02.0001` | Konsumsi dari Sumber Lain |
| `02` | `4.1.01.19.02.0002` | Dihasilkan Sendiri |

---

## Jenis Pajak Non-PBJT

Seluruh jenis pajak non-PBJT juga memiliki tabel detail terpisah, terhubung ke `objek_pajak_daerah` via `objek_id` (ONE-TO-ONE), sama seperti PBJT.

### `objek_detail_rekl` — Pajak Reklame (REKL)

NOPD format: `09.00.00.XXXX` (generik)

| Kolom                  | Tipe         | Keterangan |
|------------------------|--------------|-----------|
| `id`                   | `text` PK    | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `judul_reklame`        | `text`        | Teks/nama reklame |
| `jenis_konstruksi`     | `text`        | baru / lama / renovasi |
| `ukuran_panjang`       | `text`        | Panjang dalam meter |
| `ukuran_lebar`         | `text`        | Lebar dalam meter |
| `luas_total`           | `text`        | m² (opsional, bisa dihitung dari P×L) |
| `nilai_sewa`           | `text`        | Estimasi nilai kontrak sewa |
| `lama_pemasangan_hari` | `integer`     | Durasi pemasangan dalam hari |
| `tanggal_pasang`       | `date`        | Tanggal mulai pemasangan |
| `tanggal_lepas`        | `date`        | Tanggal berakhir pemasangan |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=09, BB=01–09):** `4.1.01.09.BB.CCCC` — lihat `ref_rekening_pajak` untuk daftar lengkap.

---

### `objek_detail_air_th` — Pajak Air Tanah (AIR-TH)

NOPD format: `12.BB.CC.XXXX`

| Kolom                      | Tipe         | Keterangan |
|----------------------------|--------------|-----------|
| `id`                       | `text` PK    | UUID |
| `objek_id`                 | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `ada_alat_pengukur`        | `boolean` DEFAULT false | Apakah ada water meter |
| `tipe_kriteria_air`        | `text`        | air bersih, industri, perkebunan, dll |
| `kelompok_usaha`           | `text`        | hotel, industri, pertanian, rumah tangga, dll |
| `kedalaman_sumur_meter`    | `text`        | Kedalaman sumur dalam meter |
| `estimasi_volume_m3_bulan` | `text`        | Estimasi volume pengambilan per bulan (m³) |
| `estimasi_omzet_usaha`     | `text`        | Estimasi omzet usaha pemakai air |
| `created_at`               | `timestamptz` | |
| `updated_at`               | `timestamptz` | |

**Rekening Pajak (AA=12):** `4.1.01.12.01.0001` — Pengambilan Air Tanah.

---

### `objek_detail_sbw` — Pajak Sarang Burung Walet (SBW)

NOPD format: `13.BB.CC.XXXX`

| Kolom                        | Tipe         | Keterangan |
|------------------------------|--------------|-----------|
| `id`                         | `text` PK    | UUID |
| `objek_id`                   | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `tipe_sarang`                | `text`        | buatan / alam |
| `luas_gedung_m2`             | `text`        | Luas gedung/bangunan sarang dalam m² |
| `jumlah_lantai`              | `integer`     | Jumlah lantai gedung |
| `estimasi_produksi_kg_bulan` | `text`        | Estimasi produksi sarang per bulan (kg) |
| `harga_per_kg`               | `text`        | Harga jual per kilogram sarang |
| `created_at`                 | `timestamptz` | |
| `updated_at`                 | `timestamptz` | |

**Rekening Pajak (AA=13, BB=01–02):**

| Kode Rekening       | Nama Rincian |
|---------------------|-------------|
| `4.1.01.13.01.0001` | Sarang Burung Walet Alam |
| `4.1.01.13.02.0001` | Sarang Burung Walet Budi Daya |

---

### `objek_detail_bphtb` — BPHTB

NOPD format: belum diimplementasi (reserved)

| Kolom                       | Tipe         | Keterangan |
|-----------------------------|--------------|-----------|
| `id`                        | `text` PK    | UUID |
| `objek_id`                  | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `luas_tanah_m2`             | `text`        | Luas tanah dalam m² |
| `luas_bangunan_m2`          | `text`        | Luas bangunan dalam m² |
| `njop_tanah`                | `text`        | Nilai Jual Objek Pajak — tanah |
| `njop_bangunan`             | `text`        | Nilai Jual Objek Pajak — bangunan |
| `njop_total`                | `text`        | Total NJOP (tanah + bangunan) |
| `jenis_tanah`               | `text`        | sawah, kebun, perumahan, industri, dll |
| `jenis_penggunaan_bangunan` | `text`        | rumah tinggal, ruko, gudang, kantor, dll |
| `jenis_transaksi`           | `text`        | jual beli / hibah / wasiat / lelang / waris / tukar-menukar |
| `nama_pihak_kedua`          | `text`        | Nama penjual / pemberi hibah / pewaris / pemenang lelang |
| `nik_pihak_kedua`           | `text`        | NIK pihak kedua |
| `alamat_pihak_kedua`        | `text`        | Alamat pihak kedua |
| `created_at`                | `timestamptz` | |
| `updated_at`                | `timestamptz` | |

---

### `objek_detail_mblb` — Pajak Mineral Bukan Logam dan Batuan (MBLB)

NOPD format: `14.00.00.XXXX` (generik)

| Kolom                        | Tipe         | Keterangan |
|------------------------------|--------------|-----------|
| `id`                         | `text` PK    | UUID |
| `objek_id`                   | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_mineral`              | `text`        | pasir, batu, tanah liat, batu kapur, dll |
| `lokasi_tambang`             | `text`        | Keterangan lokasi area penambangan |
| `luas_area_tambang`          | `text`        | Luas area dalam hektar |
| `volume_produksi_m3_bulan`   | `text`        | Estimasi volume produksi per bulan (m³) |
| `izin_usaha_nomor`           | `text`        | Nomor IUP / SIPD izin usaha pertambangan |
| `estimasi_omzet_bulan`       | `text`        | Estimasi omzet per bulan |
| `created_at`                 | `timestamptz` | |
| `updated_at`                 | `timestamptz` | |

**Rekening Pajak (AA=14):** `4.1.01.14.BB.CCCC` — lihat `ref_rekening_pajak` untuk daftar mineral.

---

### `objek_detail_ops_pkb` — Opsen Pajak Kendaraan Bermotor (OPS-PKB)

NOPD format: `20.BB.CC.XXXX`

| Kolom                  | Tipe         | Keterangan |
|------------------------|--------------|-----------|
| `id`                   | `text` PK    | UUID |
| `objek_id`             | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_kendaraan`      | `text`        | sepeda motor, mobil penumpang, truk, bus, alat berat |
| `no_polisi`            | `text`        | Nomor polisi kendaraan |
| `merek_kendaraan`      | `text`        | Merek / tipe kendaraan |
| `tahun_kendaraan`      | `integer`     | Tahun pembuatan kendaraan |
| `cc_mesin`             | `integer`     | Kapasitas mesin dalam cc |
| `bobot_kendaraan_kg`   | `integer`     | Bobot kendaraan dalam kg (untuk kendaraan berat) |
| `created_at`           | `timestamptz` | |
| `updated_at`           | `timestamptz` | |

**Rekening Pajak (AA=20, BB=01–03):**

| Kode Rekening       | Nama Rincian |
|---------------------|-------------|
| `4.1.01.20.01.0001` | Kendaraan Bermotor Bukan Umum |
| `4.1.01.20.02.0001` | Kendaraan Bermotor Umum |
| `4.1.01.20.03.0001` | Kendaraan Bermotor Alat Berat |

---

### `objek_detail_ops_bbnkb` — Opsen Bea Balik Nama Kendaraan Bermotor (OPS-BBNKB)

NOPD format: `21.BB.CC.XXXX`

| Kolom             | Tipe         | Keterangan |
|-------------------|--------------|-----------|
| `id`              | `text` PK    | UUID |
| `objek_id`        | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_kendaraan` | `text`        | sepeda motor, mobil penumpang, truk, bus, alat berat |
| `no_polisi`       | `text`        | Nomor polisi kendaraan |
| `merek_kendaraan` | `text`        | Merek / tipe kendaraan |
| `tahun_kendaraan` | `integer`     | Tahun pembuatan kendaraan |
| `status_kendaraan`| `text`        | baru / bekas |
| `nama_penjual`    | `text`        | Nama penjual / pihak yang mengalihkan kepemilikan |
| `nik_penjual`     | `text`        | NIK penjual |
| `alamat_penjual`  | `text`        | Alamat penjual |
| `created_at`      | `timestamptz` | |
| `updated_at`      | `timestamptz` | |

**Rekening Pajak (AA=21, BB=01–03):**

| Kode Rekening       | Nama Rincian |
|---------------------|-------------|
| `4.1.01.21.01.0001` | BBN Kendaraan Bermotor Bukan Umum |
| `4.1.01.21.02.0001` | BBN Kendaraan Bermotor Umum |
| `4.1.01.21.03.0001` | BBN Kendaraan Bermotor Alat Berat |

---

### `objek_detail_ops_mblb` — Opsen Pajak MBLB (OPS-MBLB)

NOPD format: `18.BB.CC.XXXX`

| Kolom                      | Tipe         | Keterangan |
|----------------------------|--------------|-----------|
| `id`                       | `text` PK    | UUID |
| `objek_id`                 | `text` UNIQUE FK | FK → `objek_pajak_daerah.id` |
| `jenis_mineral`            | `text`        | pasir, batu, tanah liat, dll |
| `volume_produksi_m3_bulan` | `text`        | Volume produksi per bulan (m³) |
| `estimasi_omzet_bulan`     | `text`        | Estimasi omzet per bulan |
| `asal_daerah`              | `text`        | Kabupaten/kota asal mineral yang dikenakan opsen |
| `created_at`               | `timestamptz` | |
| `updated_at`               | `timestamptz` | |

**Rekening Pajak (AA=18):** `4.1.01.18.BB.CCCC` — mengikuti rincian mineral MBLB.

---

## Ringkasan Relasi Tabel

```
wp_daerah
  └── objek_pajak_daerah (via wp_id)
        ├── [PBJT-MK]    → objek_pbjt_mk          (via objek_id, 1:1)
        ├── [PBJT-HT]    → objek_pbjt_ht          (via objek_id, 1:1)
        ├── [PBJT-HB]    → objek_pbjt_hb          (via objek_id, 1:1)
        ├── [PBJT-PK]    → objek_pbjt_pk          (via objek_id, 1:1)
        ├── [PBJT-LS]    → objek_pbjt_ls          (via objek_id, 1:1)
        ├── [REKL]       → objek_detail_rekl      (via objek_id, 1:1)
        ├── [AIR-TH]     → objek_detail_air_th    (via objek_id, 1:1)
        ├── [SBW]        → objek_detail_sbw       (via objek_id, 1:1)
        ├── [BPHTB]      → objek_detail_bphtb     (via objek_id, 1:1)
        ├── [MBLB]       → objek_detail_mblb      (via objek_id, 1:1)
        ├── [OPS-PKB]    → objek_detail_ops_pkb   (via objek_id, 1:1)
        ├── [OPS-BBNKB]  → objek_detail_ops_bbnkb (via objek_id, 1:1)
        └── [OPS-MBLB]   → objek_detail_ops_mblb  (via objek_id, 1:1)
```

**Source Code:**
- Schema tabel inti: `apps/api/src/infrastructure/db/schema/objek-pajak.ts`
- Schema tabel PBJT detail: `apps/api/src/infrastructure/db/schema/pbjt-detail.ts`
- Schema tabel non-PBJT detail: `apps/api/src/infrastructure/db/schema/other-detail.ts`
- Repository PBJT detail: `apps/api/src/infrastructure/db/repositories/pbjt.repository.drizzle.ts`
- Repository non-PBJT detail: `apps/api/src/infrastructure/db/repositories/other-detail.repository.drizzle.ts`
- Seed referensi rekening: `db/seeds/rekening-pajak.seed.ts`
- Seed jenis pajak: `db/seeds/jenis-pajak.seed.ts`
