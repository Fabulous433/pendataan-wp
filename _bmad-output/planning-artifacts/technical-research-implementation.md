<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# ya

Berikut tiga prompt lanjutan yang bisa langsung kamu lempar ke BMAD/AI Agent berbeda:

1) generate DDL PostgreSQL,
2) spesifik pendataan objek PBJT,
3) analisis integrasi data KPP–WP Daerah.

***

## 1) Prompt lanjutan: generate DDL PostgreSQL awal

Ini asumsi: BMAD sudah mengeluarkan spec modul non‑PBB tadi, dan kamu mau ubah jadi skema PostgreSQL konkret.

```text
Saya sudah memiliki dokumen spesifikasi modul “Pendataan Wajib Pajak Daerah & Objek Pajak Daerah non‑PBB” berbasis UU 1/2022 (UU HKPD), PP 35/2023, dan pedoman DJPK. Anggap dokumen spesifikasi tersebut sebagai sumber kebenaran domain.

Tugas Anda sekarang: dari spesifikasi itu, buatkan DDL PostgreSQL awal (CREATE TABLE, index, dsb.) untuk bagian berikut saja terlebih dahulu:

1) Tabel identitas Wajib Pajak Daerah
   - WP orang pribadi, badan, dan instansi
   - NPWPD satu orang/badan satu nomor, dihubungkan ke:
     - NIK (untuk orang pribadi)
     - NIB/NPWP (untuk badan)
   - Kolom dasar: npwpd, nik, npwp_pusat/nib, nama_wp, jenis_wp, alamat, kontak, status, tgl_pendaftaran, dsb.
   - Pastikan mengikuti prinsip: 1 WP = 1 NPWPD, dengan constraint unik yang tepat (unique di level WP). [web:63]

2) Tabel jenis pajak dan objek pajak generik non‑PBB
   - Tabel JENIS_PAJAK_DAERAH berisi daftar:
     - PBJT, BPHTB, Pajak Reklame, Pajak Air Tanah, Pajak MBLB, Pajak Sarang Burung Walet, Opsen PKB, Opsen BBNKB (sesuai UU 1/2022). [web:73][web:81]
   - Tabel OBJEK_PAJAK_DAERAH generik yang:
     - terhubung ke WP (pemilik/pengelola),
     - terhubung ke JENIS_PAJAK_DAERAH,
     - punya atribut umum: kode_objek, nama_objek, alamat/lokasi, koordinat opsional, status, sumber_data, dsb. [web:65][web:80]

3) Tabel dasar audit dan riwayat status
   - AUDIT_LOG untuk perubahan penting pada WP dan objek pajak,
   - RIWAYAT_STATUS_WP dan RIWAYAT_STATUS_OBJEK (aktif, nonaktif, sengketa, dll). [web:65][web:80]

KETENTUAN TEKNIS:
- Database: PostgreSQL.
- Gunakan tipe data yang wajar:
  - PRIMARY KEY: boleh BIGSERIAL atau UUID (jelaskan pilihan Anda).
  - Kolom fleksibel (detail spesifik per jenis pajak) boleh menggunakan JSONB, tapi inti identitas tetap kolom normal. [web:87]
- Sertakan:
  - CREATE TABLE lengkap dengan PRIMARY KEY, FOREIGN KEY, dan UNIQUE constraint.
  - INDEX yang relevan untuk:
    - npwpd, nik, npwp_pusat/nib,
    - id_jenis_pajak,
    - status, wilayah (jika ada kolom wilayah). [web:46]
- Pastikan tidak membuat tabel khusus PBB-P2. Fokus hanya ke pajak daerah non‑PBB.

OUTPUT:
1) DDL PostgreSQL (CREATE TABLE + INDEX) yang sudah bisa langsung dijalankan.
2) Komentar singkat di atas tiap tabel menjelaskan fungsinya.
3) Sedikit contoh INSERT 1–2 baris per tabel utama (WP, JENIS_PAJAK_DAERAH, OBJEK_PAJAK_DAERAH) untuk menunjukkan cara pakai.
```


***

## 2) Prompt turunan khusus: pendataan objek PBJT

Ini fokus hanya ke PBJT (hotel/resto/hiburan/parkir/listrik, dsb.) di atas skema dasar tadi.[^1][^2][^3][^4]

```text
Sekarang fokuskan diri Anda hanya pada salah satu jenis pajak dalam modul saya, yaitu **PBJT (Pajak Barang dan Jasa Tertentu)** sesuai UU 1/2022 dan penjelasan teknis terbaru.

Gunakan informasi berikut sebagai konteks:
- PBJT adalah pajak daerah atas penjualan, penyerahan, dan/atau konsumsi barang dan jasa tertentu yang meliputi:
  - makanan dan/atau minuman (restoran, kafe, rumah makan),
  - jasa perhotelan,
  - jasa parkir,
  - tenaga listrik tertentu,
  - jasa kesenian dan hiburan (diskotek, karaoke, bar, kelab malam, dsb.). [web:57][web:73][web:81][web:90]

Tugas Anda:
1. Turunkan **model data konseptual** khusus untuk OBJEK PBJT, di atas skema generik OBJEK_PAJAK_DAERAH, sehingga:
   - Tetap ada tabel generik OBJEK_PAJAK_DAERAH.
   - Ada pemodelan khusus PBJT (boleh dengan:
     - tabel turunan seperti OBJEK_PBJT, atau
     - tipe enum + JSONB, jelaskan plus minusnya). [web:65][web:80]

2. Tentukan atribut minimal yang harus dicatat untuk tiap segmen PBJT, misalnya:
   - PBJT makanan/minuman (restoran/kafe):
     - kapasitas kursi, jam operasional, omset kotor, sistem pembayaran (cash/non tunai), dsb.
   - PBJT jasa perhotelan:
     - jumlah kamar, kelas hotel, tingkat okupansi, fasilitas, dsb.
   - PBJT jasa parkir:
     - kapasitas kendaraan, jenis lokasi (on street/off street), tarif dasar, dsb.
   - PBJT tenaga listrik:
     - daya terpasang, jenis pelanggan, dsb.
   - PBJT jasa hiburan:
     - jenis hiburan (diskotek, karaoke, bioskop, dsb.), kapasitas pengunjung, frekuensi event. [web:72][web:79][web:90]

3. Buatkan rancangan **DDL PostgreSQL** untuk bagian PBJT saja:
   - Tambahan tabel/kolom yang diperlukan di atas OBJEK_PAJAK_DAERAH:
     - misal: tabel OBJEK_PBJT dan tabel referensi JENIS_LAYANAN_PBJT.
   - Pertimbangkan pemakaian JSONB untuk menyimpan atribut khusus per segmen (restoran vs hotel vs parkir), jelaskan kenapa. [web:87]
   - Tetap pastikan:
     - setiap objek PBJT terhubung ke 1 Wajib Pajak Daerah (WP),
     - setiap objek PBJT terhubung ke jenis pajak PBJT di tabel JENIS_PAJAK_DAERAH. [web:73][web:81]

4. Berikan beberapa **contoh data**:
   - 2–3 contoh INSERT objek PBJT (misalnya restoran kecil, hotel bintang 3, dan tempat karaoke).
   - Tunjukkan 1–2 query SELECT yang biasa dipakai:
     - mencari semua objek PBJT milik 1 NPWPD,
     - rekap jumlah objek PBJT per jenis layanan di 1 kota/kabupaten.

Fokus HANYA pada PBJT (non‑PBB). Jangan membuat atau mengubah apapun yang berhubungan dengan PBB-P2.
```


***

## 3) Prompt terpisah: analisis integrasi data KPP dan WP Daerah

Ini untuk desain konsep integrasi \& matching NIK/NPWP ↔ NPWPD, dan use case analitik.[^5][^6][^7][^8][^9]

```text
Saya ingin Anda menyusun analisis dan rancangan awal untuk **integrasi data** antara:
- basis data Wajib Pajak Daerah & Objek Pajak Daerah non‑PBB (yang menggunakan NPWPD dan NIK/NPWP), dan
- data perpajakan pusat di KPP (DJP) yang menggunakan NPWP/NIK sebagai identitas.

Rujukan konteks:
- PP 35/2023 menegaskan:
  - setiap WP orang pribadi hanya memiliki 1 NPWPD dan NPWPD harus dihubungkan dengan NIK,
  - NPWPD untuk badan dihubungkan dengan NIB/NPWP. [web:63]
- DJP mendorong pemadanan NIK–NPWP dan integrasi data kependudukan untuk satu identitas nasional. [web:88][web:94]
- Pertukaran data pusat–daerah penting untuk:
  - mengetahui omzet sebenarnya WP (PBJT, dsb.),
  - pengawasan kepatuhan pajak. [web:66][web:69]

Tugas Anda:
1. Susun **gambaran arsitektur integrasi data**:
   - alur data dari KPP → Pemda (data PPh/PPN/NPWP/NIK),
   - alur dari Pemda → KPP (data NPWPD, data objek PBJT, dsb.),
   - titik kunci identitas (NIK, NPWP, NIB, NPWPD). [web:63][web:66][web:69]

2. Jelaskan **strategi pemadanan (matching) data**:
   - matching primer: NIK (untuk orang pribadi) dan NPWP/NIB (untuk badan),
   - matching sekunder: nama, alamat, nomor kontak jika identitas utama belum lengkap,
   - penanganan kasus:
     - 1 NPWP tapi belum punya NPWPD,
     - NPWPD tanpa NPWP (WP murni lokal),
     - data ganda atau inkonsisten. [web:63][web:88][web:94]

3. Berikan contoh **skema staging / data mart** di PostgreSQL:
   - tabel STAGING_WP_KPP (data WP dari KPP),
   - tabel LINK_WP_PUSAT_DAERAH (relasi NPWP/NIK ↔ NPWPD),
   - kolom untuk menyimpan status hasil matching (match, probable match, no match). [web:92]

4. Buat beberapa **contoh use case analitik**:
   - contoh query untuk:
     - mendeteksi WP daerah PBJT dengan omzet menurut data KPP jauh lebih besar dari omzet yang dilaporkan ke Pemda,
     - daftar WP pusat (NPWP) di suatu kota yang belum terdaftar sebagai WP Daerah (belum punya NPWPD),
     - rekap tingkat kepatuhan WP PBJT berdasarkan kombinasi data KPP + data daerah. [web:69]

5. Hasilkan output dalam format:
   - Section 1: Gambaran Arsitektur Integrasi (naratif + bullet),
   - Section 2: Strategi Matching Identitas (NIK, NPWP, NPWPD),
   - Section 3: Desain Tabel Staging/Linking di PostgreSQL (high-level, belum perlu SQL lengkap),
   - Section 4: Contoh Use Case dan Query Analitik.

Fokus tetap pada pajak daerah non‑PBB, terutama PBJT dan pajak-pajak lain yang relevan, bukan pada logika PBB-P2.
```


***

Kalau mau, aku bisa bantu satukan semua ini ke satu “paket” README awal proyek (arahan buat tim dev) yang menjelaskan: spec BMAD, DDL path, PBJT focus, dan integrasi KPP dalam satu dokumen naratif. Mau dibuatkan juga?
<span style="display:none">[^10][^11][^12][^13][^14][^15][^16][^17]</span>

<div align="center">⁂</div>

[^1]: https://djpk.kemenkeu.go.id/wp-content/uploads/2022/01/Salinan-UU-Nomor-1-Tahun-2022.pdf

[^2]: https://perpajakan.ddtc.co.id/sumber-hukum/peraturan-pusat/undang-undang-1-tahun-2022

[^3]: https://jdih.kemenkoinfra.go.id/infografis/jenis-pajak-daerah

[^4]: https://ortax.org/kenali-jenis-objek-pbjt

[^5]: https://news.ddtc.co.id/berita/nasional/1796618/permudah-pertukaran-data-djp-minta-pemda-gunakan-nik-sebagai-npwpd

[^6]: https://www.pajak.com/pajak/djp-dan-ditjen-dukcapil-integrasi-data-nik-sebagai-npwp/

[^7]: https://www.pajak.go.id/id/artikel/urgensi-pemadanan-nik-npwp

[^8]: https://www.pajak.go.id/id/berita/ajukan-permintaan-data-pajak-natar-jalin-koordinasi-dengan-bpprd

[^9]: https://news.ddtc.co.id/review/wawancara/44651/dengan-data-pihak-ketiga-pemda-bisa-tahu-omzet-wp-sesungguhnya

[^10]: https://bapenda.jakarta.go.id/artikel/yuk-berkenalan-dengan-pbjt-jenis-pajak-baru-di-dki-jakarta

[^11]: https://maluku.bpk.go.id/wp-content/uploads/2023/07/TH-PAJAK-DAN-RETRIBUSI-DAERAH-MENURUT-UU-NO.-1-TAHUN-2022.pdf

[^12]: https://www.hostinger.com/id/tutorial/skema-database

[^13]: https://jdih.maritim.go.id/infografis/jenis-pajak-daerah

[^14]: https://www.reddit.com/r/PostgreSQL/comments/1birump/please_roast_my_db_schema_design/

[^15]: https://web.baubaukota.go.id/berita_detail/kemenkeu-dan-kemendagri-integrasikan-data-implementasi-nik-menjadi-npwp

[^16]: https://ejournal.unama.ac.id/index.php/jurnalmsi/article/download/1145/954

[^17]: https://peraturan.bpk.go.id/Details/195696/uu-no-1-tahun-2022

