FORMAT NOPD (10 Digit) Generate by Sistem								

&nbsp;								

AA.BB.CC.1234								

&nbsp;								

Keterangan :								

AA = Kode Rekening Pajak 								

BB = Kode Rekening Sub Pajak								

CC =2 digit terakhir Kode Rekening Sub Sub Pajak								

1234 = No Urut Objek Pajak								

&nbsp;								

Contoh Kode Rekening Pajak diambil dari  Tabel Rekening								

4.1.01.**06.08**.00**01**	Pajak Rumah Kos dengan Jumlah Kamar Lebih dari 10 (Sepuluh)							

ini hanya contoh perlakuan generate NOPD untuk semua pajak yang bisa dibuat di pengaturan Objek Pajak								

&nbsp;								

Contoh NOPD								

WP Rumah KOS	NOPD							

Kos Nuri	06.08.01.0001							

Kos Jaya	06.08.01.0002							

Kos Ameera	06.08.01.0003							

&nbsp;								

&nbsp;								

Khusus untuk Pajak Reklame dan MBLB yang tidak bisa ditentukan berdasarkan kode rekening di pengaturan objek pajak								

untuk kode BB dan CC nya dibuat 00								

&nbsp;								

Contoh NOPD untuk Reklame								

WP Reklame	NOPD							

Menara Advertising	09.**00**.**00**.0001							

Arvindo Jaya	09.00.00.0002							

Indomaret	09.00.00.0003							

Alfamart	09.00.00.0004							

Menara Advertising	09.00.00.0005							

dst	dst							

&nbsp;								

Penjelasan NOPD								

09 = Kode Rekening Reklame								

00 = Sub Pajak karena umum jadi dibuat 00								

00 = Sub sub Pajak juga karena umum jadi sama dibuat 00								

0001 - 0005 = No. Urut pembuatan OP di pengaturan Objek Pajak								

&nbsp;								

Walau Menara Advertising mendaftarkan 2 OP karena pendaftarannya tidak berbarengan maka OP yang ke 2 mendapatkan urutan yang ke 5								

&nbsp;								

&nbsp;								

contoh Reklame di atas berlaku juga dengan MBLB								

&nbsp;								

&nbsp;								

Contoh NOPD untuk MBLB								

WP MBLB	NOPD							

PT. Payung Sakti	14.00.00.0001							

PT. Arvindo Jaya	14.00.00.0002							

CV. Gelombang Samudra	14.00.00.0003							

dst	dst							

&nbsp;								

&nbsp;								

Apabila ada case OP yang merubah jenis rekening pajaknya maka NOPD tidak ikut berubah.Generate NOPD berlaku satu kali kecuali hasil Generatenya dihapus dan dibuat baru lagi								

contoh case A								

|- WP A dibuat NOPDnya dengan kategori A sehingga hasil generatenya menjadi AA.BB.CC.0075 misalnya dan belum ada nomor urut lanjutannya yaitu 76 dan user menghapus OP tersebut maka NOPD hasil generate tadi menjadi available kembali nomornya artinya WP B dengan kategori A hasil generate OPnya bisa menjadi AA.BB.CC.0075								

|- WP A dibuat NOPDnya dengan kategori A sehingga hasil generatenya menjadi AA.BB.CC.0075 misalnya dan sudah ada nomor urut lanjutannya yaitu 76,77,78 dan user menghapus OP tersebut maka NOPD hasil generate tadi tidak bisa digenerate sistem lagidengan catatan OP A belum membuat laporan sebelumnya...apabila sudah ada laporannya maka opsi delete pada OP dihilangkan / ditiadakan								



