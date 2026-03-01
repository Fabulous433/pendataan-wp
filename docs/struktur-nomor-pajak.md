# Struktur Nomor Identifikasi Pajak Daerah

Dokumen ini menjelaskan format dan cara pembangkitan dua nomor identifikasi utama:
- **NPWPD** — Nomor Pokok Wajib Pajak Daerah (untuk Wajib Pajak)
- **NOPD** — Nomor Objek Pajak Daerah (untuk Objek Pajak)

---

## NPWPD (Nomor Pokok Wajib Pajak Daerah)

### Format

```
{JenisWP:2}{Tipe:2}{Seq:4}{KecBPS:2}{KelBPS:2}
```

Total **12 karakter**, disimpan tanpa separator di database (`wp_daerah.npwpd`).

| Segmen    | Posisi | Panjang | Keterangan |
|-----------|--------|---------|-----------|
| `JenisWP` | 1–2    | 2       | Kode jenis wajib pajak |
| `Tipe`    | 3–4    | 2       | Kode tipe badan usaha (atau `01` untuk OP) |
| `Seq`     | 5–8    | 4       | Nomor urut 4-digit, zero-padded |
| `KecBPS`  | 9–10   | 2       | 2 digit terakhir kode PATDA Kecamatan |
| `KelBPS`  | 11–12  | 2       | 2 digit terakhir kode PATDA Kelurahan |

### Nilai Kode

**JenisWP**

| Nilai | Jenis WP |
|-------|----------|
| `P1`  | Orang Pribadi (OP) |
| `P2`  | Badan Usaha (BU) |

**Tipe** (posisi 3–4)

| Nilai | Tipe Badan Usaha |
|-------|-----------------|
| `01`  | PT (Perseroan Terbatas) — default untuk OP |
| `02`  | CV (Commanditaire Vennootschap) |
| `03`  | LAINNYA |

> Untuk WP Orang Pribadi (JenisWP = `P1`), `Tipe` selalu `01`.

### KecBPS dan KelBPS

Diambil dari 2 digit **terakhir** kode wilayah PATDA:

| Kode PATDA              | Hasil |
|-------------------------|-------|
| Kecamatan `1609040`     | `KecBPS = 40` |
| Kelurahan `1609040059`  | `KelBPS = 59` |
| WP berasal dari `LUAR_DAERAH` | `KecBPS = 00`, `KelBPS = 00` |

### Nomor Urut (Seq)

Seq adalah counter 4-digit yang di-scope per kombinasi:  
**JenisWP × Tipe × KecBPS × KelBPS**

Query mengambil `MAX(SUBSTRING(npwpd, 5, 4))` dari tabel `wp_daerah` menggunakan `LIKE` pada pola  
`{JenisWP}{Tipe}____{KecBPS}{KelBPS}` lalu menambahkan 1.

### Contoh

| NPWPD        | Arti |
|--------------|------|
| `P2010001xxxx` → `P2010001 04 59` | BU / PT / urut-0001 / Kec-04 / Kel-59 |
| `P1010003 00 00` | OP / urut-0003 / LUAR_DAERAH |
| `P2030012 40 59` | BU / LAINNYA / urut-0012 / Kec-40 / Kel-59 |

_(spasi di atas hanya untuk keterbacaan, tidak ada di data asli)_

### Source Code

- **Generate logic**: `apps/api/src/domain/wp/wp.service.ts` — fungsi `registerWp`
- **SQL query**: `apps/api/src/infrastructure/db/repositories/wp.repository.drizzle.ts` — fungsi `getNextNpwpd`

---

## NOPD (Nomor Objek Pajak Daerah)

### Format

```
AA.BB.CC.XXXX
```

Total **13 karakter** (10 digit + 3 separator titik), disimpan di `objek_pajak_daerah.kode_objek`.

| Segmen | Posisi | Panjang | Keterangan |
|--------|--------|---------|-----------|
| `AA`   | 1–2    | 2       | `kodePajak` — posisi ke-4 kode rekening pajak |
| `BB`   | 4–5    | 2       | `kodeSubPajak` — posisi ke-5 kode rekening pajak |
| `CC`   | 7–8    | 2       | `kodeRincian` — 2 digit terakhir posisi ke-6 kode rekening |
| `XXXX` | 10–13  | 4       | Nomor urut 4-digit, zero-padded, per prefix AA.BB.CC |

### Hubungan dengan Kode Rekening Pajak

Format kode rekening pajak: `4.1.01.AA.BB.CCCC`

| Level | Segment   | Contoh  | Keterangan |
|-------|-----------|---------|-----------|
| 1     | `4`       | `4`     | Kelompok Pendapatan |
| 2     | `1`       | `1`     | PAD (Pendapatan Asli Daerah) |
| 3     | `01`      | `01`    | Pajak Daerah |
| 4     | `AA`      | `19`    | Jenis pajak (PBJT) |
| 5     | `BB`      | `01`    | Sub-jenis (MK = Makanan & Minuman) |
| 6     | `CCCC`    | `0001`  | Rincian; `CC` dalam NOPD = `CCCC.slice(-2)` = `01` |

### Nilai Kode AA (kodePajak)

| AA | Jenis Pajak |
|----|------------|
| `09` | Pajak Reklame (REKL) |
| `12` | Pajak Air Tanah (AIR-TH) |
| `13` | Pajak Sarang Burung Walet (SBW) |
| `14` | Pajak MBLB (Mineral Bukan Logam & Batuan) |
| `18` | Opsen Pajak MBLB (OPS-MBLB) |
| `19` | Pajak Barang dan Jasa Tertentu (PBJT) |
| `20` | Opsen Pajak Kendaraan Bermotor (OPS-PKB) |
| `21` | Opsen BBN Kendaraan Bermotor (OPS-BBNKB) |

### Nilai Kode BB untuk PBJT (AA = 19)

| BB | Segmen PBJT |
|----|------------|
| `01` | MK — Makanan & Minuman |
| `02` | LS — Listrik / Tenaga Listrik |
| `03` | HT — Hotel / Penginapan |
| `04` | PK — Parkir |
| `05` | HB — Hiburan |

### Aturan Khusus: Jenis Generik (REKL & MBLB)

Untuk jenis pajak **Reklame** (`AA=09`) dan **MBLB** (`AA=14`), satu objek pajak bisa memiliki
lebih dari satu rekening pajak sekaligus. Karena itu NOPD-nya **tidak diikat pada satu rekening**:

```
BB = 00, CC = 00
```

Contoh: `09.00.00.0001` = Reklame ke-1

### Nomor Urut (XXXX)

Counter 4-digit, di-scope per kombinasi `AA.BB.CC`.  
Query mengambil `MAX(CAST(split_part(kode_objek, '.', 4) AS INTEGER))` dari `objek_pajak_daerah`
dengan filter `LIKE 'AA.BB.CC.%'` lalu menambahkan 1.

### Contoh NOPD

| NOPD           | Arti |
|----------------|------|
| `19.01.01.0003` | PBJT-MK / Restoran (rincian ke-01) / urut ke-3 |
| `19.03.05.0001` | PBJT-HT / Pondok Wisata (rincian ke-05) / urut ke-1 |
| `19.05.12.0002` | PBJT-HB / Diskotek/Karaoke (rincian ke-12) / urut ke-2 |
| `09.00.00.0005` | Reklame (generik) / urut ke-5 |
| `14.00.00.0001` | MBLB (generik) / urut ke-1 |
| `12.01.01.0001` | Air Tanah / rincian 01 / urut ke-1 |

### Source Code

- **Generate logic & konstanta NOPD_GENERIC_JENIS**: `apps/api/src/infrastructure/db/repositories/objek.repository.drizzle.ts` — fungsi `getNextNopd`
- **Pemanggilan**: `apps/api/src/domain/objek/objek.service.ts` — fungsi `registerObjek`
