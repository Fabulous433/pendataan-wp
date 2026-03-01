
# Modul Pendataan Pajak Daerah non‑PBB

Modul ini menangani pendataan **Wajib Pajak Daerah (WP Daerah)** dan **Objek Pajak Daerah non‑PBB** secara nasional, mengacu pada **UU 1 Tahun 2022 (UU HKPD)** dan regulasi turunannya, dengan fokus awal pada **PBJT** dan pajak daerah lain selain PBB-P2.[^1][^2][^3][^4]

***

## 1. Tujuan Proyek

- Menyediakan **basis data** terstandardisasi untuk WP Daerah dan objek pajak daerah non‑PBB (PBJT, BPHTB, reklame, air tanah, MBLB, sarang burung walet, opsen PKB/BBNKB).[^2][^3][^5]
- Memudahkan **pendataan WP baru/lama** dan keterkaitan dengan objek pajak masing‑masing.[^5][^6]
- Menjadi fondasi integrasi dengan **data KPP/DJP** (NIK–NPWP–NPWPD) untuk analisis kepatuhan dan pertukaran data pusat–daerah.[^7][^8][^9][^10]

***

## 2. Ruang Lingkup

### 2.1 Termasuk

- Pendataan identitas **Wajib Pajak Daerah**:
    - Orang Pribadi berbasis **NIK**.[^11][^7]
    - Badan/Instansi berbasis **NPWP/NIB/identitas legal**.[^4][^7]
    - Aturan **1 WP = 1 NPWPD** sesuai kerangka PP 35/2023 (satu WP daerah satu nomor).[^7]
- Pendataan **Objek Pajak Daerah non‑PBB** kabupaten/kota sesuai UU HKPD dan pedoman DJPK:[^3][^2][^5]
    - **PBJT (Pajak Barang dan Jasa Tertentu)**: mencakup kegiatan yang dalam rezim lama dipajaki sebagai pajak hotel, restoran, hiburan, parkir, dan pajak penerangan jalan (sesuai implementasi daerah).[^12][^13][^14][^4]
    - **BPHTB** (sebatas identitas WP dan objek perolehan tanah/bangunan, tanpa logika penilaian PBB).[^3][^5]
    - **Pajak Reklame**.[^2][^3]
    - **Pajak Air Tanah**.[^2][^3]
    - **Pajak Mineral Bukan Logam dan Batuan (MBLB)**.[^4][^3][^2]
    - **Pajak Sarang Burung Walet**.[^3][^2]
    - **Opsen PKB dan Opsen BBNKB** di level kabupaten/kota (sepanjang diatur).[^4][^2][^3]
- Relasi **WP ↔ NPWPD ↔ Objek Pajak ↔ Jenis Pajak**.[^6][^5]
- Audit trail dan riwayat status WP/Objek.[^15][^6]


### 2.2 Tidak Termasuk (Out of Scope)

- **PBB-P2** dan detail teknisnya (SPOP, NJOP, SPPT, peta blok, dsb.) tidak dimodelkan di modul ini.[^5][^3]
- Penilaian/penetapan PBB-P2 akan dikembangkan dalam modul terpisah.[^16][^5]

***

## 3. Dasar Hukum \& Referensi

- **UU 1 Tahun 2022 tentang Hubungan Keuangan antara Pemerintah Pusat dan Pemerintah Daerah (UU HKPD)**: restrukturisasi Pajak Daerah dan pengenalan PBJT.[^17][^18][^1]
- **PP 35 Tahun 2023** (dan turunannya): penguatan NPWPD, penggunaan NIK sebagai basis identitas WP Daerah, serta integrasi pusat–daerah.[^7][^4]
- **Buku Pedoman Umum Pajak Daerah \& Retribusi Daerah (Pedum PDRD) DJPK**: proses bisnis pendataan WP dan objek pajak, standar minimal data.[^19][^6][^5]
- Infografis dan materi resmi **jenis pajak daerah** (Kemenko/Kemenkeu/Bapenda).[^13][^20][^2][^3]
- Artikel dan sosialisasi **PBJT** di berbagai daerah.[^14][^21][^22][^12]
- Kebijakan pemadanan **NIK–NPWP** dan integrasi data DJP–Dukcapil.[^10][^11]

***

## 4. Arsitektur Konseptual

### 4.1 Entitas Utama

- **WP_DAERAH**
Menyimpan identitas Wajib Pajak Daerah (OP/BU/IP), dengan kolom kunci seperti: NPWPD, NIK, NPWP/NIB, nama, alamat, kontak, jenis WP, status, dan tanggal pendaftaran.[^6][^4][^7]
- **NPWPD**
Nomor pokok Wajib Pajak Daerah, bersifat unik dan terkait satu‑satunya dengan satu WP. Skema penomoran disesuaikan pemda, namun modul ini mengasumsikan satu NPWPD per WP untuk menjamin konsistensi data.[^4][^7]
- **JENIS_PAJAK_DAERAH**
Tabel referensi jenis pajak daerah kabupaten/kota non‑PBB: PBJT, BPHTB, reklame, air tanah, MBLB, sarang burung walet, opsen PKB, opsen BBNKB.[^13][^2][^3]
- **OBJEK_PAJAK_DAERAH (generik)**
Menyimpan identitas dasar objek pajak: kode objek, nama objek, alamat/lokasi, koordinat (opsional), jenis pajak, status, sumber data (pendataan lapangan, integrasi KPP, izin usaha, dsb.).[^5][^6]
- **Sub‑model PBJT**
Struktur khusus di atas objek generik untuk menyimpan detail PBJT: jenis layanan (restoran, hotel, hiburan, parkir, listrik, dll.), kapasitas, jam operasional, omset, dll.[^21][^12][^14]
- **RIWAYAT_STATUS_WP \& RIWAYAT_STATUS_OBJEK**
Menyimpan perubahan status (aktif, nonaktif, blokir, sengketa, dll.) beserta metadata waktu dan pelaksana.[^6][^5]
- **AUDIT_LOG**
Mencatat perubahan data penting ataupun aksi kritikal terhadap WP dan objek pajak (create/update/delete, siapa, kapan, dari mana).[^15][^6]


### 4.2 Integrasi dengan KPP/DJP

- Kunci integrasi identitas: **NIK** (khusus OP) dan **NPWP** (OP/BU).[^10][^11][^7]
- Disiapkan skema **staging** dan tabel **linking** untuk memadankan data WP Daerah (NPWPD, NIK, NPWP) dengan data WP pusat (NPWP, NIK, data SPT, omzet, dsb.).[^8][^9][^23]
- Use case integrasi meliputi:
    - menemukan WP pusat yang belum terdaftar sebagai WP Daerah,
    - cross‑check omzet PBJT vs data PPh/PPN,
    - penyusunan profil risiko kepatuhan WP Daerah.[^9]

***

## 5. Stack Teknis

- **Database utama**: PostgreSQL.[^24]
- **Desain skema**:
    - Normalisasi ± 3NF untuk entitas inti (WP, objek, jenis pajak, riwayat, audit).[^5][^6]
    - Opsi **JSONB** untuk atribut yang sangat spesifik per jenis pajak (misalnya detail PBJT/MBLB) agar tetap fleksibel.[^24]
    - Primary key: UUID atau BIGSERIAL, dengan NPWPD sebagai kunci bisnis yang dijaga keunikannya.[^24]
- **Target integrasi**:
    - Backend aplikasi (mis. Node/Next.js, Go, dsb.),
    - Modul data warehouse/data mart untuk analitik.

***

## 6. Struktur Direktori (Disarankan)

Struktur ini bisa disesuaikan dengan framework yang digunakan, namun pola dasarnya:

```text
/docs
  ├─ spec/
  │   ├─ 01_spec_overview.md
  │   ├─ 02_data_domain_model_non_pbb.md
  │   ├─ 03_business_rules.md
  │   └─ 04_integration_kpp.md
  ├─ api/
  │   ├─ wp_daerah_api.md
  │   ├─ objek_pajak_api.md
  │   └─ pbjt_api.md
  └─ db/
      ├─ erd/
      ├─ ddl_postgresql_core.sql
      └─ ddl_postgresql_pbjt.sql

/db
  ├─ migrations/
  ├─ seeds/
  └─ scripts/

/src
  ├─ core/
  ├─ modules/
  │   ├─ wp_daerah/
  │   ├─ objek_pajak/
  │   └─ pbjt/
  └─ integration/
      └─ kpp/
```

- Folder `/docs` menyimpan spesifikasi domain, API, dan desain database.[^6][^5]
- Folder `/db` menyimpan migration, seed data (misalnya jenis pajak) dan script utilitas.[^24]
- Folder `/src` menyimpan implementasi modul aplikasi (backend/frontend) dan integrasi.

***

## 7. Roadmap Tahapan

### 7.1 Fase 1 – Spesifikasi \& Model (BMAD)

- Menyusun spesifikasi modul non‑PBB (WP, NPWPD, objek pajak, jenis pajak) berdasarkan UU 1/2022, PP 35/2023, dan Pedum DJPK.[^1][^17][^5][^6]
- Dokumen kunci:
    - `01_spec_overview.md` – overview sistem \& ruang lingkup.
    - `02_data_domain_model_non_pbb.md` – entitas, atribut, dan ERD konseptual.
    - `03_business_rules.md` – aturan bisnis utama (1 WP 1 NPWPD, definisi objek per jenis pajak, dll.).[^5][^6]
    - `04_integration_kpp.md` – sketsa integrasi dan pemadanan dengan data KPP.[^8][^9][^7]


### 7.2 Fase 2 – Desain \& DDL PostgreSQL

- Generate **DDL PostgreSQL Core**:
    - Tabel WP_DAERAH/NPWPD, JENIS_PAJAK_DAERAH, OBJEK_PAJAK_DAERAH, RIWAYAT_STATUS, AUDIT_LOG.[^6][^5]
- Generate **DDL PostgreSQL PBJT**:
    - Tabel tambahan khusus objek PBJT dan referensinya (jenis layanan, segmentasi usaha, dsb.).[^12][^14][^21]
- Siapkan migration \& seed dasar:
    - daftar jenis pajak, jenis layanan PBJT, kode referensi lain.


### 7.3 Fase 3 – API Pendataan

- Mendesain endpoint dasar (bisa REST/GraphQL):
    - Registrasi \& update WP Daerah (baru/lama).[^15][^6]
    - Pendataan \& update objek pajak per jenis pajak (starting from PBJT).[^21][^12]
    - Pencarian/filter WP dan objek, termasuk by NPWPD, NIK, jenis pajak, wilayah, dan status.[^5][^6]


### 7.4 Fase 4 – Integrasi Data KPP

- Mendesain tabel staging dan linking:
    - `STAGING_WP_KPP`, `LINK_WP_PUSAT_DAERAH`, dsb.[^23]
- Menyusun use-case analitik awal:
    - WP pusat yang belum punya NPWPD,
    - selisih omzet PBJT vs data pusat,
    - profil risiko kepatuhan WP Daerah.[^9][^8]


### 7.5 Fase 5 – Hardening \& Governance

- Role-based access control dan otorisasi modul.[^15][^6]
- Quality check pendataan (validasi NIK/NPWP, duplikasi WP/objek).[^11][^10]
- Penguatan audit trail dan monitoring integrasi data.

***

## 8. Cara Memulai (Dev Flow)

1. **Baca spesifikasi domain** di `/docs/spec` untuk memahami konteks hukum dan model data.[^6][^5]
2. **Terapkan skema PostgreSQL** menggunakan DDL di `/docs/db` melalui migration tool pilihan.[^24]
3. **Implementasikan modul WP \& Objek Pajak** di `/src/modules`, mulai dari:
    - WP Daerah (registrasi, update, status),
    - Objek PBJT sebagai pilot objek pajak.[^14][^12][^21]
4. **Integrasikan data KPP** secara bertahap di `/src/integration/kpp` setelah struktur WP \& objek stabil.[^8][^9][^7]

***

Kalau kamu mau, langkah berikutnya aku bisa buatkan skeleton isi untuk `01_spec_overview.md` langsung berdasarkan README ini (outline heading + poin singkat per bagian) supaya tinggal diisi/finetune di repo.

<div align="center">⁂</div>

[^1]: https://djpk.kemenkeu.go.id/wp-content/uploads/2022/01/Salinan-UU-Nomor-1-Tahun-2022.pdf

[^2]: https://jdih.kemenkoinfra.go.id/infografis/jenis-pajak-daerah

[^3]: https://bppkad.blorakab.go.id/jenis-pajak-daerah/

[^4]: https://bkd.kepahiangkab.go.id/blog/transformasi-pajak-daerah-mengupas-undang-undang-nomor-1-tahun-2022-tentang-pajak-barang-dan-jasa-tertentu/

[^5]: https://djpk.kemenkeu.go.id/wp-content/uploads/2023/07/Buku-Pedum-PDRD-Kabupaten-atau-Kota.pdf

[^6]: https://djpk.kemenkeu.go.id/wp-content/uploads/2023/07/Konsep-Buku-Pedum-PDRD-Provinsi-Revisi.pdf

[^7]: https://news.ddtc.co.id/berita/nasional/1796618/permudah-pertukaran-data-djp-minta-pemda-gunakan-nik-sebagai-npwpd

[^8]: https://www.pajak.go.id/id/berita/ajukan-permintaan-data-pajak-natar-jalin-koordinasi-dengan-bpprd

[^9]: https://news.ddtc.co.id/review/wawancara/44651/dengan-data-pihak-ketiga-pemda-bisa-tahu-omzet-wp-sesungguhnya

[^10]: https://www.pajak.go.id/id/artikel/urgensi-pemadanan-nik-npwp

[^11]: https://www.pajak.com/pajak/djp-dan-ditjen-dukcapil-integrasi-data-nik-sebagai-npwp/

[^12]: https://bapenda.jakarta.go.id/artikel/yuk-berkenalan-dengan-pbjt-jenis-pajak-baru-di-dki-jakarta

[^13]: https://jdih.maritim.go.id/infografis/jenis-pajak-daerah

[^14]: https://ortax.org/kenali-jenis-objek-pbjt

[^15]: https://djpk.kemenkeu.go.id/wp-content/uploads/2021/11/Trampil-6-Rev.pdf

[^16]: https://www.pajak.go.id/id/peraturan/pajak-daerah-dan-retribusi-daerah-0

[^17]: https://perpajakan.ddtc.co.id/sumber-hukum/peraturan-pusat/undang-undang-1-tahun-2022

[^18]: https://maluku.bpk.go.id/wp-content/uploads/2023/07/TH-PAJAK-DAN-RETRIBUSI-DAERAH-MENURUT-UU-NO.-1-TAHUN-2022.pdf

[^19]: https://bapenda.tanjabbarkab.go.id/wp-content/uploads/2025/08/BOOK-PEDOMAN-UMUM-PAJAK-DAERAH-DAN-RETRIBUSI-DAERAH-Tambahan-2018-setelah-masukan-PKPAD-1.pdf

[^20]: https://jdih.bengkuluprov.go.id/assets/backend/dist/produk/ARTIKEL_PAJAK_DAERAH_DAN_RETRIBUSI_DAERAH.pdf

[^21]: https://kumparan.com/kumparanbisnis/pbjt-gantikan-pajak-hiburan-lebih-sederhana-dan-dorong-perkembangan-usaha-25dQ5Bim5YT

[^22]: https://news.sar-consulting.co.id/posts/pajak-restoran-sekarang-jadi-pbjt-apa-itu-pbjt-dan-apa-saja-objek-pbjt

[^23]: https://ejournal.unama.ac.id/index.php/jurnalmsi/article/download/1145/954

[^24]: https://www.hostinger.com/id/tutorial/skema-database

