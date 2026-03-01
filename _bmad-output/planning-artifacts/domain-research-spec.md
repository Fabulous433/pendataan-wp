

**PROMPT BMAD – Modul Pendataan WP Daerah \& Objek Pajak Daerah non‑PBB (PostgreSQL)**

> Saya ingin Anda merancang **spek dasar sistem**, **dokumentasi awal**, dan **task development** untuk modul:
>
> > “Pendataan Wajib Pajak Daerah \& Objek Pajak Daerah (NON‑PBB)”
>
> Modul ini akan dibangun di atas **PostgreSQL** dan berlaku **nasional**, bukan spesifik ke satu pemda.
>
> ---
> \#\#\# 1. Lingkup \& Kerangka Regulasi
>
> Mohon pastikan desain selaras dengan:
> - **UU 1 Tahun 2022 tentang Hubungan Keuangan antara Pemerintah Pusat dan Pemerintah Daerah (UU HKPD)**, khususnya:
>   - restrukturisasi jenis Pajak Daerah,
>   - pengenalan **PBJT (Pajak Barang dan Jasa Tertentu)** sebagai pengganti/penggabung beberapa pajak lama seperti pajak hotel, restoran, hiburan, parkir, dan pajak penerangan jalan.[^1][^2][^3][^4]
> - **PP 35 Tahun 2023** (dan turunannya) terutama terkait:
>   - penggunaan **NIK sebagai basis identitas Wajib Pajak Daerah** untuk orang pribadi,
>   - pengaturan **NPWPD satu orang satu nomor**, dan
>   - penguatan integrasi data WP Daerah dengan data KPP (DJP).[^4][^5]
> - **Pedoman Umum Pajak Daerah \& Retribusi Daerah (Pedum PDRD) DJPK Kemenkeu** untuk:
>   - proses bisnis pendataan WP,
>   - proses bisnis pendataan objek pajak daerah non‑PBB,
>   - standar minimal data WP dan data objek pajak.[^6][^7]
>
> **Catatan scope penting:**
> - Modul ini **HANYA mencakup Pajak Daerah selain PBB-P2**.
> - Segala sesuatu yang spesifik tentang PBB-P2 (SPOP, NJOP, SPPT, peta blok, dsb.) **tidak dimodelkan di sini** dan akan dibuat di modul terpisah.
> - PBB-P2 boleh disebut **sekilas** hanya sebagai konteks dalam dokumentasi, tapi jangan dibuat entitas/tabel khusus PBB dalam desain modul ini.[^3][^7]
>
> ---
> \#\#\# 2. Jenis Pajak Daerah yang Dicakup
>
> Fokus ke **Pajak Daerah kabupaten/kota non‑PBB**, sesuai struktur terbaru UU HKPD dan pedoman DJPK, antara lain (boleh dirapikan lagi oleh Anda):
> - **PBJT (Pajak Barang dan Jasa Tertentu)** yang mencakup/ menggantikan:
>   - kegiatan yang dulunya dipajaki sebagai pajak hotel,
>   - pajak restoran,
>   - pajak hiburan,
>   - pajak parkir,
>   - pajak penerangan jalan (dalam kerangka baru PBJT, jika relevan).[^2][^8][^9][^3][^4]
> - **BPHTB (Bea Perolehan Hak atas Tanah dan/atau Bangunan)** – hanya aspek pendataan WP dan objek perolehan (tanah/bangunan) pada level identitas dasar, bukan logika penilaian ala PBB.[^7][^3]
> - **Pajak Reklame**.[^10][^3]
> - **Pajak Air Tanah**.[^3][^10]
> - **Pajak Mineral Bukan Logam dan Batuan (MBLB)**.[^10][^3]
> - **Pajak Sarang Burung Walet**.[^3][^10]
> - Jika relevan di struktur hukum terbaru: **opsen PKB** dan **opsen BBNKB** di level kabupaten/kota, hanya sejauh menyangkut pendataan WP dan objek kendaraan (tanpa PBB-P2).[^4][^10][^3]
>
> Mohon Anda tegaskan dalam dokumen bahwa **semua pemodelan objek hanya untuk pajak-pajak di atas** dan secara eksplisit _exclude_ PBB-P2.
>
> ---
> \#\#\# 3. Tujuan Modul Pendataan
>
> Tolong jelaskan dan turunkan dalam bentuk yang sistematis:
> 1. **Pendataan Wajib Pajak Daerah (WP Daerah)**:
>    - WP Orang Pribadi, WP Badan, dan Instansi terkait,
>    - identitas berbasis NIK (OP) dan NPWP/identitas badan (BU),
>    - 1 WP hanya boleh punya 1 NPWPD, sesuai PP 35/2023.[^5][^4]
> 2. **Pendataan Objek Pajak Daerah non‑PBB**:
>    - definisi objek per jenis pajak (PBJT, BPHTB, reklame, air tanah, MBLB, sarang burung walet, opsen PKB/BBNKB),
>    - atribut minimal yang perlu dicatat per objek untuk mendukung penetapan pajak dan pengawasan.[^6][^7][^3]
> 3. **Relasi WP ↔ Objek Pajak**:
>    - satu WP dapat memiliki banyak objek pajak (multi outlet hotel/restoran, banyak titik reklame, beberapa lahan galian MBLB, dsb.),
>    - jika relevan, satu objek dapat terkait lebih dari satu pihak (misal pemilik vs pengelola).[^7][^6]
> 4. **Kesiapan integrasi dengan data KPP/DJP**:
>    - penggunaan NIK dan NPWP sebagai kunci integrasi,
>    - contoh use-case: cross-check omzet PBJT vs data PPh/PPN di KPP.[^11][^12][^5]
>
> ---
> \#\#\# 4. Data \& Domain Model (Konseptual)
>
> Mohon desain **model konseptual (ERD tingkat konsep)** untuk entitas utama, misalnya:
> - **Wajib Pajak Daerah (WP_DAERAH)**:
>   - Atribut: NPWPD, NIK, NPWP pusat, nama, alamat, kontak, jenis WP (OP/BU/IP), dsb.[^5][^6]
> - **NPWPD**:
>   - 1 WP : 1 NPWPD, selaras PP 35/2023, jelaskan opsi pemakaian NIK sebagai basis nomor.[^4][^5]
> - **OBJEK_PAJAK_DAERAH** (entitas generik):
>   - menampung identitas pokok objek untuk semua jenis pajak non‑PBB,
>   - kemudian dihubungkan ke entitas/tipe khusus per jenis pajak (PBJT, BPHTB, reklame, dll.) melalui relasi atau tipe/enum.[^6][^7]
> - **JENIS_PAJAK_DAERAH**:
>   - daftar jenis pajak kab/kota non‑PBB sesuai UU HKPD, termasuk PBJT dan pajak lainnya seperti yg disebut di atas.[^10][^3][^4]
> - **RIWAYAT_STATUS_WP** dan **RIWAYAT_STATUS_OBJEK**:
>   - aktif, nonaktif, blokir, sengketa, dsb.[^7][^6]
> - **SUMBER_DATA / RIWAYAT_PENDATAAN**:
>   - pendataan lapangan (petugas), integrasi KPP, data pihak ketiga lainnya.[^12][^13][^11]
> - **AUDIT_LOG**:
>   - pencatatan siapa mengubah apa dan kapan (perubahan data WP maupun objek).
>
> Mohon jelaskan hubungan antar entitas ini secara naratif dan, jika memungkinkan, dalam outline ERD.
>
> ---
> \#\#\# 5. Aturan Bisnis (Business Rules)
>
> Tolong susun **aturan bisnis utama** yang akan memandu desain, dengan merujuk ke UU 1/2022, PP 35/2023, dan Pedum DJPK, misalnya:
> - 1 orang/1 badan = 1 NPWPD (tidak boleh lebih dari satu).[^5][^4]
> - WP Orang Pribadi wajib memiliki NIK yang valid; WP Badan/instansi memiliki NPWP/identitas legal.[^5][^6]
> - Setiap objek pajak harus terhubung minimal ke 1 WP yang menjadi penanggung jawab.[^6][^7]
> - Perbedaan atribut minimal per jenis pajak:
>   - PBJT: lokasi usaha, jenis layanan (hotel/resto/hiburan/parkir/penerangan jalan), kapasitas, omzet, dsb.[^8][^9][^2]
>   - BPHTB: pihak penjual \& pembeli (sebagai WP), objek tanah/bangunan secara garis besar (tanpa logika penilaian ala PBB), nilai perolehan, jenis perolehan.[^3][^7]
>   - Reklame: titik lokasi, jenis media, ukuran, masa tayang.[^3][^6]
>   - Air Tanah: titik sumur, volume izin, peruntukan.[^7][^3]
>   - MBLB: lokasi tambang, jenis mineral, volume.[^4][^3]
>   - Sarang Burung Walet: lokasi bangunan, kapasitas, dsb.[^10][^3]
> - PBB-P2 tidak boleh muncul sebagai jenis pajak yang dimodelkan di modul ini (hanya boleh disebut sekilas di teks sebagai konteks).[^7][^3]
>
> ---
> \#\#\# 6. Catatan Teknis untuk PostgreSQL
>
> Tolong berikan panduan teknis tingkat tinggi, misalnya:
> - Rekomendasi tipe data:
>   - penggunaan `UUID` atau `BIGSERIAL` untuk key internal,
>   - pemanfaatan `JSONB` untuk atribut khusus per jenis pajak (misalnya detail yang sangat spesifik di PBJT/MBLB) agar skema tetap fleksibel.
> - Desain **primary key** dan **foreign key** untuk menjamin integritas:
>   - WP ↔ NPWPD ↔ Objek Pajak ↔ Jenis Pajak.[^6][^7]
> - Rekomendasi **index**:
>   - NIK, NPWP, NPWPD,
>   - nama WP, nama usaha,
>   - jenis pajak, jenis objek,
>   - wilayah (provinsi/kab/kota/kecamatan/kelurahan),
>   - status aktif/nonaktif.[^14][^6][^7]
> - Strategi versioning data:
>   - misalnya pakai tabel histori atau kolom `valid_from` / `valid_to` untuk melacak perubahan data objek/wajib pajak dari waktu ke waktu.[^13][^6]
>
> Anda tidak perlu menulis SQL lengkap, cukup **deskripsi skema logis** yang siap diterjemahkan menjadi DDL PostgreSQL.
>
> ---
> \#\#\# 7. Task Breakdown untuk Pengembangan
>
> Mohon susun **daftar high-level task** untuk pengembangan modul ini, dikelompokkan, misalnya:
> - **Analysis \& Design**:
>   - pendalaman referensi UU/PP/Pedum,
>   - finalisasi domain model dan ERD non‑PBB.[^15][^1][^6][^7]
> - **Database \& Data Modeling**:
>   - implementasi schema PostgreSQL,
>   - index, view dasar untuk pelaporan,
>   - desain tabel histori \& audit.
> - **Integrasi \& Data Exchange**:
>   - desain area integrasi dengan KPP (NIK/NPWP),
>   - rencana integrasi data pihak ketiga (perizinan, data usaha).[^11][^12][^5]
> - **Frontend/Backend Pendataan**:
>   - form registrasi WP baru \& konversi WP lama,
>   - form pendataan objek pajak per jenis pajak,
>   - modul pencarian, filtering, dan manajemen status.[^13][^6]
> - **Data Governance \& Audit**:
>   - role-based access control,
>   - prosedur quality check pendataan,
>   - audit log dan pelacakan perubahan data.[^13][^7]
>
> ---
> \#\#\# 8. Format Jawaban yang Saya Harapkan
>
> Mohon susun jawaban Anda dengan struktur:
> - **Section 1: Specification Overview**
> - **Section 2: Data \& Domain Model (non‑PBB)**
> - **Section 3: Business Rules (berbasis UU/PP/Pedoman)**
> - **Section 4: Technical Notes for PostgreSQL**
> - **Section 5: Task Breakdown untuk Pengembangan**
>
> Tujuan saya: bisa langsung menggunakan output Anda sebagai dokumen awal proyek modul Pendataan Wajib Pajak Daerah \& Objek Pajak Daerah **non‑PBB**, yang compliant dengan kerangka regulasi terbaru dan siap diintegrasikan dengan data KPP.

***

Kalau mau, saya bisa buat satu prompt lanjutan khusus: “dari spec BMAD di atas, generate DDL PostgreSQL awal untuk WP \& objek PBJT saja dulu” supaya kamu bisa iterasi bertahap. Mau arahan ke situ juga?

<div align="center">⁂</div>

[^1]: https://djpk.kemenkeu.go.id/wp-content/uploads/2022/01/Salinan-UU-Nomor-1-Tahun-2022.pdf

[^2]: https://bapenda.jakarta.go.id/artikel/yuk-berkenalan-dengan-pbjt-jenis-pajak-baru-di-dki-jakarta

[^3]: https://bppkad.blorakab.go.id/jenis-pajak-daerah/

[^4]: https://bkd.kepahiangkab.go.id/blog/transformasi-pajak-daerah-mengupas-undang-undang-nomor-1-tahun-2022-tentang-pajak-barang-dan-jasa-tertentu/

[^5]: https://news.ddtc.co.id/berita/nasional/1796618/permudah-pertukaran-data-djp-minta-pemda-gunakan-nik-sebagai-npwpd

[^6]: https://djpk.kemenkeu.go.id/wp-content/uploads/2023/07/Konsep-Buku-Pedum-PDRD-Provinsi-Revisi.pdf

[^7]: https://djpk.kemenkeu.go.id/wp-content/uploads/2023/07/Buku-Pedum-PDRD-Kabupaten-atau-Kota.pdf

[^8]: https://kumparan.com/kumparanbisnis/pbjt-gantikan-pajak-hiburan-lebih-sederhana-dan-dorong-perkembangan-usaha-25dQ5Bim5YT

[^9]: https://news.sar-consulting.co.id/posts/pajak-restoran-sekarang-jadi-pbjt-apa-itu-pbjt-dan-apa-saja-objek-pbjt

[^10]: https://jdih.kemenkoinfra.go.id/infografis/jenis-pajak-daerah

[^11]: https://www.pajak.go.id/id/berita/ajukan-permintaan-data-pajak-natar-jalin-koordinasi-dengan-bpprd

[^12]: https://news.ddtc.co.id/review/wawancara/44651/dengan-data-pihak-ketiga-pemda-bisa-tahu-omzet-wp-sesungguhnya

[^13]: https://djpk.kemenkeu.go.id/wp-content/uploads/2021/11/Trampil-6-Rev.pdf

[^14]: https://repository.unikom.ac.id/37004/1/Bab-06-Bekerja Dengan Tabel.pdf

[^15]: https://perpajakan.ddtc.co.id/sumber-hukum/peraturan-pusat/undang-undang-1-tahun-2022

