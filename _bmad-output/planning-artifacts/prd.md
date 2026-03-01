---
stepsCompleted: [step-01-init, step-02-discovery, step-02b-vision, step-02c-executive-summary, step-03-success, step-04-journeys, step-05-domain, step-06-innovation, step-07-project-type, step-08-scoping, step-09-functional, step-10-nonfunctional, step-11-polish, step-12-complete]
inputDocuments:
  - product-brief.md
  - domain-research-spec.md
  - technical-research-implementation.md
workflowType: 'prd'
briefCount: 1
researchCount: 2
brainstormingCount: 0
projectDocsCount: 0
projectType: greenfield
classification:
  projectType: mobile_app + api_backend
  domain: govtech
  complexity: high
  projectContext: greenfield
vision:
  summary: "Aplikasi mobile/tablet-first dengan pemetaan terintegrasi untuk pendataan WP Daerah & Objek Pajak non-PBB, dibangun TypeScript end-to-end, service-oriented architecture, PostgreSQL+PostGIS, offline-capable PWA untuk petugas lapangan"
  differentiator: "Data-first bukan billing-first, DJP-ready by design, map-centric mobile field app, offline-first, wilayah kerja assignment"
  targetUser: "Bapenda/BPKAD kabupaten/kota"
  platformPriority: "1.Mobile/Tablet(field) 2.Web/Desktop(admin)"
  techStack: "TypeScript E2E, Node.js backend (Fastify/NestJS/Express), React SPA/PWA frontend, PostgreSQL+PostGIS, Prisma/Drizzle ORM"
---

# Product Requirements Document - pendataan-wp

**Author:** Yusuf - Tiga Sama
**Date:** 2026-02-28
**Status:** Complete

---

## Executive Summary

Bapenda/BPKAD kabupaten/kota se-Indonesia saat ini tidak memiliki data Wajib Pajak Daerah dan Objek Pajak non-PBB yang lengkap dan terstandarisasi. Pendataan masih dilakukan manual dengan spreadsheet, petugas lapangan tidak punya pegangan terstruktur, dan data yang dihasilkan tidak bisa dicocokkan dengan data DJP/KPP. Kondisi ini berlangsung meski UU 1/2022 (HKPD) dan PP 35/2023 telah mewajibkan penguatan pendataan dan integrasi data pusat-daerah.

**Pendataan-WP** menyelesaikan masalah ini dengan aplikasi **mobile/tablet-first** yang dilengkapi **pemetaan** dan kemampuan **offline** untuk pendataan langsung di lapangan. Petugas cukup membuka aplikasi di tablet, melihat peta wilayah kerjanya, menandai objek pajak baru di lokasi, mengisi formulir terstruktur, dan mengambil foto — data lengkap tersimpan dalam hitungan menit, bukan hari.

Sistem mencakup seluruh pajak daerah kabupaten/kota non-PBB sesuai UU HKPD: **PBJT, BPHTB, Pajak Reklame, Air Tanah, MBLB, Sarang Burung Walet, dan Opsen PKB/BBNKB**. Desain mengacu pada **UU 1/2022**, **PP 35/2023**, dan **Pedoman Umum PDRD DJPK**, dengan prinsip 1 WP = 1 NPWPD dan NIK sebagai basis identitas orang pribadi.

### What Makes This Special

- **Petugas punya alat** — menggantikan spreadsheet dengan aplikasi mobile terstruktur yang memandu pendataan per jenis pajak, dilengkapi GPS auto-capture, foto objek, dan kemampuan offline.
- **Data langsung lengkap dan rapi** — formulir per jenis pajak memastikan atribut minimal tercatat, koordinat lokasi otomatis tertangkap, dan setiap perubahan data teraudit.
- **Siap dicocokkan dengan DJP** — NIK dan NPWP sebagai kunci utama, sehingga data bisa langsung di-cross-reference dengan KPP untuk deteksi gap WP dan verifikasi omzet.
- **Peta potensi pajak daerah** — pemetaan objek pajak menghasilkan visualisasi cakupan pendataan per wilayah, termasuk area yang belum terdata dan pola distribusi objek pajak.

## Project Classification

| Aspect | Value |
|---|---|
| **Project Type** | Mobile App (field) + API Backend (server) |
| **Domain** | Govtech — tax administration |
| **Complexity** | High — regulated (UU HKPD, PP 35/2023), multi-entity data model, cross-government integration (DJP), geospatial, offline-sync |
| **Project Context** | Greenfield |
| **Primary Platform** | Mobile/Tablet (petugas lapangan) |
| **Secondary Platform** | Web/Desktop SPA (admin, supervisor, dashboard) |
| **Tech Stack** | TypeScript end-to-end, Node.js + Fastify backend, React PWA/SPA frontend, PostgreSQL + PostGIS |
| **Target User** | Bapenda/BPKAD kabupaten/kota |

---

## Success Criteria

### User Success

| ID | Criterion | Metric | Target |
|---|---|---|---|
| US-1 | Petugas bisa mendata objek pajak baru di lapangan dalam satu kunjungan | Waktu per pendataan objek | < 10 menit per objek |
| US-2 | Petugas bisa mendata tanpa koneksi internet | Offline completion rate | 100% formulir bisa diisi offline |
| US-3 | Koordinat lokasi objek pajak tercatat otomatis | GPS capture rate | > 95% objek punya koordinat valid |
| US-4 | Admin bisa melihat cakupan pendataan di peta | Map visualization load time | < 3 detik untuk 10.000 pin |
| US-5 | Petugas menemukan WP/objek yang sudah terdaftar dengan cepat | Waktu pencarian | < 2 detik untuk search by NPWPD/NIK/nama |

### Business Success

| ID | Criterion | Metric | Target |
|---|---|---|---|
| BS-1 | Peningkatan jumlah WP terdaftar setelah deployment | Delta WP registered per kab/kota | +20% dalam 6 bulan pertama |
| BS-2 | Data WP bisa dicocokkan dengan data DJP | Match rate NIK/NPWP | > 80% WP OP bisa di-link ke data KPP |
| BS-3 | Pengurangan waktu proses pendataan | Waktu total pendataan 1 kelurahan | -50% dibanding manual |
| BS-4 | Cakupan wilayah yang terdata meningkat | % kelurahan dengan data complete | > 70% kelurahan dalam 1 tahun |

### Technical Success

| ID | Criterion | Metric | Target |
|---|---|---|---|
| TS-1 | Data integrity — 1 WP = 1 NPWPD | Duplicate NPWPD count | 0 |
| TS-2 | Offline sync reliability | Sync success rate | > 99.5% |
| TS-3 | API response time | P95 latency | < 500ms |
| TS-4 | Audit trail completeness | % critical operations logged | 100% |
| TS-5 | Data schema compliance dengan regulasi | Atribut minimal per jenis pajak | 100% sesuai Pedum PDRD |

---

## User Journeys

### User Types

| Role | Platform | Description |
|---|---|---|
| **Petugas Lapangan** | Mobile/Tablet | Mendata WP dan objek pajak di lapangan. Primary user. |
| **Admin Pendataan** | Web Desktop | Mengelola data WP/OP, assign wilayah kerja, quality check, import/export data. |
| **Supervisor/Kabid** | Web Desktop | Monitoring cakupan pendataan, dashboard, laporan, approval. |
| **Operator Integrasi** | Web Desktop | Mengelola proses matching data dengan DJP/KPP, staging, linking. |

### Journey 1: Petugas Lapangan — Pendataan Objek PBJT Baru

Budi, petugas lapangan Bapenda Kab. Sleman, ditugaskan mendata objek PBJT di Kecamatan Depok. Pagi ini, ia membuka aplikasi di tablet. Peta menampilkan wilayah kerjanya dengan pin warna-warni: biru (PBJT sudah terdata), abu-abu (izin usaha ada tapi belum didata). Budi menuju Jl. Kaliurang — ada 3 restoran baru belum ber-pin.

Di depan restoran pertama, Budi ketuk "+ Objek Baru" di peta. GPS otomatis menangkap koordinat. Ia pilih jenis pajak "PBJT — Makanan/Minuman", lalu mengisi: nama usaha, nama pemilik, NIK (scan KTP jika ada), kapasitas kursi (40), jam operasional (10:00-22:00). Ia foto tampak depan restoran. Simpan — pin biru muncul di peta. 8 menit.

Restoran kedua, ternyata pemiliknya sudah terdaftar sebagai WP untuk reklame. Budi search NIK → WP ditemukan, tinggal tambah objek PBJT baru di bawah WP yang sama. 5 menit.

Sore hari, Budi kembali ke kantor. Tablet terhubung WiFi, data sync otomatis ke server. 12 objek terdata hari ini, semua dengan koordinat dan foto.

### Journey 2: Admin Pendataan — Assign Wilayah & Quality Check

Sari, admin pendataan di Bapenda Kab. Sleman, membuka dashboard web. Ia melihat peta kecamatan dengan overlay cakupan: Depok 78% (hijau), Mlati 45% (kuning), Ngemplak 12% (merah). Ia assign Budi ke Mlati untuk minggu depan.

Sari cek data masuk hari ini: 12 objek dari Budi. Ia filter yang belum lengkap — 2 objek tanpa NIK pemilik. Ia tandai untuk follow-up. Ia juga jalankan validasi duplikasi: "NPWPD-2026-001234 sudah terdaftar ganda?" — sistem mendeteksi dan flag.

### Journey 3: Supervisor — Monitoring & Reporting

Pak Hendra, Kabid Pendataan, buka dashboard bulanan. Grafik menunjukkan trend: 450 objek baru terdata bulan ini, 380 bulan lalu. Peta heat map menunjukkan konsentrasi PBJT di koridor Jl. Kaliurang dan Jl. Solo. Ia drill-down: 85% WP PBJT sudah punya NIK valid — siap kirim ke KPP untuk cross-check.

Ia export laporan "WP Terdaftar vs Potensi per Kecamatan" untuk rapat dengan Kepala Bapenda.

### Journey 4: Operator Integrasi — Matching Data DJP

Dian, operator integrasi, menerima file CSV dari KPP Sleman berisi 5.000 NPWP orang pribadi dengan alamat di Sleman. Ia upload ke modul staging. Sistem auto-match by NIK: 3.200 matched (64%), 800 probable match (nama+alamat mirip), 1.000 no match.

Ia review probable matches manual — konfirmasi 600, reject 200. Sisa 1.400 NPWP tanpa NPWPD → daftar ini jadi target pendataan baru. Dian export sebagai "assignment list" yang akan di-assign ke petugas lapangan per wilayah.

---

## Domain Requirements (Govtech / Tax Administration)

### Regulatory Compliance

| Regulation | Requirement | Impact on System |
|---|---|---|
| **UU 1/2022 (HKPD)** | Restrukturisasi pajak daerah, PBJT sebagai pengganti pajak hotel/restoran/hiburan/parkir | Tabel JENIS_PAJAK_DAERAH harus mengacu struktur UU HKPD, bukan struktur lama |
| **PP 35/2023** | 1 WP = 1 NPWPD, NIK sebagai basis identitas OP | UNIQUE constraint NPWPD per WP, validasi NIK format 16 digit |
| **Pedum PDRD DJPK** | Standar minimal data WP dan objek pajak | Atribut formulir per jenis pajak mengikuti standar Pedum |
| **UU ITE & PP 71/2019** | Perlindungan data pribadi (NIK, NPWP) | Enkripsi data sensitif, RBAC, audit trail |

### Tax Types Covered (non-PBB)

| Kode | Jenis Pajak | Atribut Objek Minimal |
|---|---|---|
| PBJT-MK | PBJT Makanan/Minuman | Nama usaha, alamat, kapasitas, jam operasional, omzet |
| PBJT-HT | PBJT Jasa Perhotelan | Nama hotel, kelas, jumlah kamar, okupansi, fasilitas |
| PBJT-HB | PBJT Jasa Hiburan | Jenis hiburan, kapasitas pengunjung, frekuensi |
| PBJT-PK | PBJT Jasa Parkir | Lokasi, kapasitas kendaraan, jenis (on/off street), tarif |
| PBJT-LS | PBJT Tenaga Listrik | Daya terpasang, jenis pelanggan |
| BPHTB | Bea Perolehan Hak Tanah/Bangunan | Pihak penjual & pembeli, nilai perolehan, jenis perolehan |
| REKL | Pajak Reklame | Titik lokasi, jenis media, ukuran, masa tayang |
| AIRT | Pajak Air Tanah | Titik sumur, volume izin, peruntukan |
| MBLB | Pajak Mineral Bukan Logam & Batuan | Lokasi tambang, jenis mineral, volume |
| SBW | Pajak Sarang Burung Walet | Lokasi bangunan, kapasitas |
| OPS-PKB | Opsen PKB | Data kendaraan, pemilik |
| OPS-BBNKB | Opsen BBNKB | Data kendaraan, transaksi |

### Explicit Exclusion

**PBB-P2** (SPOP, NJOP, SPPT, peta blok) **TIDAK termasuk** dalam modul ini dan akan dibangun terpisah. PBB-P2 boleh disebut sebagai konteks tapi tidak ada entitas/tabel PBB di sistem ini.

---

## Scoping & MVP Phases

### MVP (Phase 1) — Pendataan Lapangan Core

**Goal:** Petugas bisa mendata WP dan objek PBJT di lapangan via tablet, data tersimpan dan bisa dilihat di peta.

| Feature | Priority | Included |
|---|---|---|
| Registrasi WP Daerah (OP/Badan) | Must Have | ✅ |
| NPWPD generation (1 WP = 1 NPWPD) | Must Have | ✅ |
| Pendataan Objek PBJT (semua 5 segmen) | Must Have | ✅ |
| GPS auto-capture koordinat | Must Have | ✅ |
| Foto objek pajak | Must Have | ✅ |
| Peta dengan pin objek pajak | Must Have | ✅ |
| Offline data capture + sync | Must Have | ✅ |
| Search WP by NPWPD/NIK/nama | Must Have | ✅ |
| Audit trail (create/update/delete) | Must Have | ✅ |
| Admin: assign wilayah kerja | Should Have | ✅ |
| Admin: quality check dashboard | Should Have | ✅ |
| Riwayat status WP & objek | Should Have | ✅ |

### Phase 2 — Perluasan Jenis Pajak + Reporting

| Feature | Priority |
|---|---|
| Pendataan BPHTB, Reklame, Air Tanah, MBLB, SBW | Must Have |
| Opsen PKB/BBNKB | Should Have |
| Dashboard supervisor (grafik, trend, coverage map) | Must Have |
| Export laporan (CSV, PDF) | Must Have |
| Heat map & coverage overlay | Should Have |
| Validasi duplikasi WP/objek | Must Have |

### Phase 3 — Integrasi DJP/KPP

| Feature | Priority |
|---|---|
| Staging table import data KPP (CSV/API) | Must Have |
| Auto-matching NIK/NPWP ↔ NPWPD | Must Have |
| Probable match review workflow | Must Have |
| Gap analysis: NPWP tanpa NPWPD | Must Have |
| Cross-check omzet PBJT vs data KPP | Should Have |
| Profil risiko kepatuhan WP | Nice to Have |

### Phase 4 — Hardening & Governance

| Feature | Priority |
|---|---|
| Role-based access control (RBAC) granular | Must Have |
| Enkripsi data sensitif (NIK, NPWP) at rest | Must Have |
| Data quality scoring per WP/objek | Should Have |
| Multi-tenant (multi kab/kota) | Should Have |
| API public untuk integrasi pihak ketiga | Nice to Have |

---

## Functional Requirements

### FR-WP: Manajemen Wajib Pajak Daerah

| ID | Requirement | MVP |
|---|---|---|
| FR-WP-01 | Registrasi WP baru (OP: NIK wajib, Badan: NPWP/NIB wajib) | ✅ |
| FR-WP-02 | Generate NPWPD unik otomatis, 1 WP = 1 NPWPD | ✅ |
| FR-WP-03 | Update data WP (nama, alamat, kontak, status) | ✅ |
| FR-WP-04 | Search WP by NPWPD, NIK, NPWP, nama, alamat | ✅ |
| FR-WP-05 | Ubah status WP (aktif, nonaktif, blokir, sengketa) dengan riwayat | ✅ |
| FR-WP-06 | Validasi format NIK (16 digit), validasi format NPWP | ✅ |
| FR-WP-07 | Cegah duplikasi: unique constraint NIK (OP), NPWP (Badan) | ✅ |
| FR-WP-08 | Lihat semua objek pajak milik 1 WP | ✅ |

### FR-OP: Manajemen Objek Pajak Daerah

| ID | Requirement | MVP |
|---|---|---|
| FR-OP-01 | Tambah objek pajak baru, linked ke WP dan jenis pajak | ✅ |
| FR-OP-02 | Formulir dinamis per jenis pajak (atribut minimal sesuai Pedum) | ✅ |
| FR-OP-03 | GPS auto-capture koordinat saat pendataan | ✅ |
| FR-OP-04 | Foto objek pajak (min 1, max 5) | ✅ |
| FR-OP-05 | Status objek (aktif, nonaktif, sengketa) dengan riwayat | ✅ |
| FR-OP-06 | Search/filter objek by jenis pajak, wilayah, status, WP | ✅ |
| FR-OP-07 | Detail PBJT: jenis layanan, kapasitas, omzet, jam operasional | ✅ |
| FR-OP-08 | Detail non-PBJT: atribut per Pedum (BPHTB, Reklame, Air Tanah, MBLB, SBW) | Phase 2 |

### FR-MAP: Pemetaan & GIS

| ID | Requirement | MVP |
|---|---|---|
| FR-MAP-01 | Tampilkan peta interaktif dengan pin objek pajak | ✅ |
| FR-MAP-02 | Pin warna berbeda per jenis pajak | ✅ |
| FR-MAP-03 | Tap pin → detail objek pajak | ✅ |
| FR-MAP-04 | Tambah objek baru dari peta (tap lokasi → formulir) | ✅ |
| FR-MAP-05 | Filter pin by jenis pajak, status, petugas | ✅ |
| FR-MAP-06 | Tampilkan batas wilayah kerja petugas | ✅ |
| FR-MAP-07 | Heat map coverage pendataan | Phase 2 |
| FR-MAP-08 | Overlay data perizinan/izin usaha | Phase 3 |

### FR-SYNC: Offline & Sinkronisasi

| ID | Requirement | MVP |
|---|---|---|
| FR-SYNC-01 | Semua formulir bisa diisi tanpa koneksi internet | ✅ |
| FR-SYNC-02 | Data tersimpan lokal di device | ✅ |
| FR-SYNC-03 | Auto-sync saat koneksi tersedia | ✅ |
| FR-SYNC-04 | Conflict resolution (last-write-wins atau manual review) | ✅ |
| FR-SYNC-05 | Download reference data (jenis pajak, wilayah) untuk offline | ✅ |
| FR-SYNC-06 | Indikator sync status (pending, synced, conflict) | ✅ |

### FR-ADMIN: Administrasi

| ID | Requirement | MVP |
|---|---|---|
| FR-ADMIN-01 | Assign wilayah kerja ke petugas (kelurahan/kecamatan) | ✅ |
| FR-ADMIN-02 | Dashboard: jumlah WP, objek, cakupan per wilayah | ✅ |
| FR-ADMIN-03 | Quality check: flag data tidak lengkap | ✅ |
| FR-ADMIN-04 | Export data (CSV) | Phase 2 |
| FR-ADMIN-05 | Import data bulk (migrasi dari spreadsheet lama) | Phase 2 |
| FR-ADMIN-06 | Manage user accounts & roles | Phase 2 |

### FR-AUDIT: Audit Trail

| ID | Requirement | MVP |
|---|---|---|
| FR-AUDIT-01 | Log setiap create/update/delete pada WP dan objek | ✅ |
| FR-AUDIT-02 | Record: siapa, kapan, dari device mana, field apa yang berubah | ✅ |
| FR-AUDIT-03 | Audit log immutable (append-only) | ✅ |
| FR-AUDIT-04 | Admin bisa view audit trail per WP/objek | ✅ |

### FR-INT: Integrasi DJP/KPP

| ID | Requirement | Phase |
|---|---|---|
| FR-INT-01 | Import data WP KPP ke staging table | Phase 3 |
| FR-INT-02 | Auto-match by NIK (OP) dan NPWP (Badan) | Phase 3 |
| FR-INT-03 | Review UI untuk probable matches | Phase 3 |
| FR-INT-04 | Generate daftar NPWP tanpa NPWPD (gap list) | Phase 3 |
| FR-INT-05 | Cross-check omzet PBJT vs data PPh/PPN | Phase 3 |

---

## Non-Functional Requirements

### Performance

| ID | Requirement | Target |
|---|---|---|
| NFR-PERF-01 | API response time (CRUD operations) | P95 < 500ms |
| NFR-PERF-02 | Map render with 10,000 pins | < 3 detik |
| NFR-PERF-03 | Search results return | < 2 detik |
| NFR-PERF-04 | Offline form save | < 1 detik |
| NFR-PERF-05 | Sync batch upload (100 records) | < 30 detik |

### Security

| ID | Requirement |
|---|---|
| NFR-SEC-01 | Autentikasi JWT/session-based, HTTPS wajib |
| NFR-SEC-02 | RBAC: petugas hanya akses wilayah assigned, admin full access |
| NFR-SEC-03 | Data sensitif (NIK, NPWP) encrypted at rest |
| NFR-SEC-04 | Audit log immutable, tidak bisa dihapus |
| NFR-SEC-05 | Rate limiting pada API public |

### Reliability

| ID | Requirement | Target |
|---|---|---|
| NFR-REL-01 | Backend uptime | > 99.5% |
| NFR-REL-02 | Offline sync success rate | > 99.5% |
| NFR-REL-03 | Zero data loss pada sync conflict | 100% |
| NFR-REL-04 | Automated backups | Daily, 30-day retention |

### Scalability

| ID | Requirement |
|---|---|
| NFR-SCA-01 | Support 1 kab/kota: ~50,000 WP, ~100,000 objek pajak |
| NFR-SCA-02 | Support 50 concurrent petugas per deployment |
| NFR-SCA-03 | Database schema supports multi-kab/kota tanpa schema change |

### Usability (Mobile-First)

| ID | Requirement |
|---|---|
| NFR-USB-01 | Optimasi layar tablet 10" sebagai primary, HP 6" sebagai secondary |
| NFR-USB-02 | Touch-friendly UI: minimum tap target 44x44px |
| NFR-USB-03 | Max 3 tap untuk mulai pendataan objek baru dari peta |
| NFR-USB-04 | Formulir progressive disclosure: field wajib dulu, detail expand |
| NFR-USB-05 | Bahasa Indonesia sebagai bahasa UI utama |

### Data Integrity

| ID | Requirement |
|---|---|
| NFR-DAT-01 | 1 WP = 1 NPWPD (enforced at DB level) |
| NFR-DAT-02 | NIK format validation (16 digit numerik) |
| NFR-DAT-03 | Koordinat valid range (-11 to 6 lat, 95 to 141 long — Indonesia bounds) |
| NFR-DAT-04 | Foreign key integrity: objek → WP, objek → jenis pajak |
| NFR-DAT-05 | Soft delete only, no hard delete pada WP/objek |

---

## Technical Architecture Summary

### Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js + TypeScript + Fastify |
| **Database** | PostgreSQL 16+ with PostGIS extension |
| **ORM** | Prisma or Drizzle ORM |
| **Frontend (Admin)** | React + TypeScript SPA/PWA |
| **Frontend (Field)** | PWA (Phase 1) → React Native/Flutter (future) |
| **Maps** | Leaflet or Mapbox GL (client), PostGIS (server) |
| **Offline Storage** | IndexedDB / Dexie.js (PWA) |
| **Auth** | JWT + refresh token |
| **Infra** | Docker Compose (dev), cloud VM (prod) |

### Domain-First Structure

```
/src
  /core          → shared types, utils, config
  /domain        → business logic (WP, objek pajak, PBJT, audit)
  /http          → Fastify routes, middleware, validation
  /services      → application services, sync, integration
  /infrastructure → DB repositories, external APIs
/db
  /migrations    → Prisma/Drizzle migrations
  /seeds         → jenis pajak, wilayah reference data
/docs            → spec, ERD, API docs
```

### Data Model (Core Entities)

```
WP_DAERAH (1) ←→ (1) NPWPD
WP_DAERAH (1) ←→ (N) OBJEK_PAJAK_DAERAH
OBJEK_PAJAK_DAERAH (N) ←→ (1) JENIS_PAJAK_DAERAH
OBJEK_PAJAK_DAERAH (1) ←→ (0..1) OBJEK_PBJT (detail)
WP_DAERAH (1) ←→ (N) RIWAYAT_STATUS_WP
OBJEK_PAJAK_DAERAH (1) ←→ (N) RIWAYAT_STATUS_OBJEK
ALL ENTITIES → AUDIT_LOG
```

---

## Out of Scope

- PBB-P2 (SPOP, NJOP, SPPT, peta blok) — modul terpisah
- Penetapan/penagihan pajak — modul terpisah
- Pembayaran online — modul terpisah
- Mobile native app build (Phase 1 menggunakan PWA)
- Multi-language UI (Bahasa Indonesia only)

---

## Regulatory References

- UU 1 Tahun 2022 tentang HKPD
- PP 35 Tahun 2023 (NPWPD, NIK basis identitas)
- Pedoman Umum PDRD DJPK (Kabupaten/Kota)
- Pedoman Umum PDRD DJPK (Provinsi)
- UU ITE & PP 71/2019 (perlindungan data)

