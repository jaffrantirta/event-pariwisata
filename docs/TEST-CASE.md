# Test Case UAT: EventWisata

**Sistem Informasi Pengelolaan Event Pariwisata** · Tugas SIM Pariwisata, Kelompok 2

| | |
|---|---|
| Versi dokumen | 1.0 (draf) |
| Tanggal | 20 Desember 2026 |
| Acuan | [PRD](PRD.md) versi 1.1 |
| Status pengujian | **Belum dijalankan.** Semua kolom Hasil masih kosong |

Dokumen ini disusun dari PRD dan pembacaan kode. Bagian 3 s.d. 13 menguji fitur yang sudah dibangun. Bagian 14 menyiapkan test case untuk fitur yang belum dibuat.

## 1. Persiapan

### Data uji

Pakai database khusus pengujian, lalu isi dengan data contoh:

```bash
npm run db:seed -- --force
npm run dev
```

> **Perhatian:** `--force` menghapus **seluruh** isi database di `DATABASE_URL`. Jangan jalankan ke database yang datanya masih dipakai.

Jika muncul pesan "Database sudah berisi data" padahal `--force` sudah ditulis, jalankan perintahnya dari Git Bash atau CMD.

Setiap bagian dimulai dari data contoh yang baru. Dalam satu bagian, jalankan test case secara berurutan, kecuali ada catatan lain.

### Akun

Password semua akun: `password123`.

| Sebutan | Email | Peran |
|---|---|---|
| Admin | admin@demo.id | Administrator |
| Dinas | penyelenggara@demo.id | Penyelenggara |
| Sanggar | sanggar@demo.id | Penyelenggara |
| Made | wisatawan@demo.id | Wisatawan |
| Sarah | sarah@demo.id | Wisatawan |

### Event contoh

H adalah tanggal data contoh diisi.

| Sebutan | Judul | Pemilik | Waktu | Harga | Terisi | Status |
|---|---|---|---|---|---|---|
| Barong | Festival Tari Barong Ubud | Dinas | H+7 | Rp 75.000 | 3/200 | Terbit, unggulan |
| Jazz | Sanur Sunset Jazz | Sanggar | H+14 | Rp 150.000 | 0/120 | Terbit, unggulan |
| Pameran | Pameran Lukisan Tradisional Kamasan | Dinas | H+3 s.d. H+10 | Gratis | 1/300 | Terbit |
| Kuliner | Bali Street Food Night | Sanggar | H+21 | Rp 25.000 | 0/500 | Terbit, unggulan |
| Melasti | Upacara Melasti & Pawai Ogoh-ogoh | Dinas | H+35 | Gratis | 4/5 | Terbit |
| Gamelan | Workshop Gamelan untuk Pemula (Draf) | Sanggar | H+40 | Rp 100.000 | 0/30 | Draf |

Pendaftaran contoh: Made di Barong (2 tiket, Terkonfirmasi) dan Pameran (1, Terkonfirmasi). Sarah di Barong (1, Menunggu) dan Melasti (4, Terkonfirmasi).

### Teknik dua tab

Sebagian aturan dijaga tampilan **dan** server. Untuk menguji server saja:

1. Buka halaman yang diuji di tab A.
2. Di tab B pada browser yang sama, keluar lalu masuk dengan akun lain, atau ubah datanya.
3. Kembali ke tab A **tanpa memuat ulang**, lalu kirim form atau klik tombolnya.

## 2. Cara mengisi

| Kolom | Isi |
|---|---|
| Ref | ID kebutuhan di PRD. "Aturan" merujuk ke PRD bagian 8, "NF" ke bagian 9 |
| Prioritas | **Tinggi** = P0, **Sedang** = P1, **Rendah** = P2 |
| Hasil | `Berhasil`, `Gagal`, atau `Terblokir`. Jika gagal, tulis juga nomor temuannya dari bagian 16 |

Tanda ⚠ berarti test case **diperkirakan gagal** berdasarkan pembacaan kode. Penjelasannya ada di bagian 15. Tetap jalankan dan catat hasil sebenarnya.

Target dari PRD: minimal 90% test case berhasil, dan 100% untuk prioritas Tinggi.

## 3. Akun dan login

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-AKN-01 | F-AKN-1 | Tinggi | Buka `/register`. Isi data valid dengan email baru, pilih Wisatawan, klik Daftar | Langsung login dan masuk ke `/events`. Nama dan peran Wisatawan tampil di navbar | |
| TC-AKN-02 | F-AKN-1 | Tinggi | Keluar. Daftar dengan email baru lain, pilih Penyelenggara | Langsung login dan masuk ke `/dashboard` | |
| TC-AKN-03 | F-AKN-2 | Tinggi | Daftar dengan nama `Al` | Ditolak: "Nama minimal 3 karakter" | |
| TC-AKN-04 | F-AKN-2 | Tinggi | Daftar dengan nama `Ali` dan password 6 karakter (batas minimal) | Akun berhasil dibuat | |
| TC-AKN-05 | F-AKN-2 | Tinggi | Daftar dengan password 5 karakter | Ditolak: "Password minimal 6 karakter" | |
| TC-AKN-06 | F-AKN-2 | Tinggi | Daftar dengan email `budi`, lalu ulangi dengan `budi@mail` | `budi` ditahan browser. `budi@mail` ditolak: "Email tidak valid" | |
| TC-AKN-07 | F-AKN-2 | Tinggi | Daftar dengan email `WISATAWAN@demo.id` | Ditolak: "Email sudah terdaftar". Huruf besar dan kecil dianggap sama | |
| TC-AKN-08 | NF | Sedang | Ulangi TC-AKN-05, lalu periksa isian form | Nama, email, No. HP, dan pilihan peran tetap terisi. Password kosong | |
| TC-AKN-09 | F-AKN-3 | Tinggi | Login sebagai Made dari menu Masuk | Masuk ke `/events` | |
| TC-AKN-10 | F-AKN-3 | Tinggi | Login sebagai Dinas, keluar, lalu login sebagai Admin | Keduanya masuk ke `/dashboard` | |
| TC-AKN-11 | F-AKN-3 | Tinggi | Tanpa login, buka detail Jazz, klik "Masuk untuk mendaftar", login sebagai Made | Kembali ke halaman Jazz dan form pendaftaran tampil | |
| TC-AKN-12 | F-AKN-3 | Tinggi | Login dengan password salah, lalu dengan email yang tidak terdaftar | Keduanya menampilkan pesan yang sama: "Email atau password salah" | |
| TC-AKN-13 | F-AKN-4 | Tinggi | Saat login sebagai Made, klik Keluar, lalu buka `/my-registrations` | Keluar ke beranda. Halaman kedua mengarahkan ke `/login` | |
| TC-AKN-14 | F-AKN-4, NF | Tinggi | Login, lalu periksa cookie `session` di DevTools | Masa berlaku 7 hari dan `HttpOnly` aktif. Di production, `Secure` juga aktif | |
| TC-AKN-15 | F-AKN-3 | Sedang | Saat sudah login, buka `/login` dan `/register` | Keduanya mengarahkan ke beranda | |
| TC-AKN-16 | NF | Sedang | Keluar. Buka `/login?next=//example.com`, lalu login | Tetap di aplikasi, tidak pindah ke situs lain | |
| TC-AKN-17 | NF | Sedang | Keluar. Buka `/login?next=/%5Cexample.com`, lalu login | Tetap di aplikasi, tidak pindah ke situs lain | |

## 4. Hak akses

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-HAK-01 | F-AKN-5 | Tinggi | Tanpa login, buka `/dashboard`, `/dashboard/users`, dan `/my-registrations` | Semua mengarahkan ke `/login` | |
| TC-HAK-02 | F-AKN-5 | Tinggi | Sebagai Made, buka `/dashboard`, `/dashboard/events/new`, dan `/dashboard/reports` | Semua mengarahkan ke beranda. Navbar tidak memuat menu Dashboard | |
| TC-HAK-03 | F-AKN-5 | Tinggi | Sebagai Dinas, buka `/dashboard/categories`, `/dashboard/locations`, dan `/dashboard/users` | Semua mengarahkan ke beranda. Menu Kategori, Lokasi, dan Pengguna tidak tampil | |
| TC-HAK-04 | F-AKN-5 | Tinggi | Sebagai Sanggar, buka Jazz dari dashboard dan catat angka ID di alamatnya. Login sebagai Dinas, lalu buka `/dashboard/events/ID`, juga dengan akhiran `/schedule` dan `/participants` | Ketiganya mengarahkan ke `/dashboard/events` | |
| TC-HAK-05 | F-AKN-5 | Tinggi | Sebagai Dinas, buka `/dashboard/events/ID/participants/export` dengan ID Jazz | Ditolak dengan status 403. Tidak ada file terunduh | |
| TC-HAK-06 | F-AKN-5 | Tinggi | Tanpa login, lalu sebagai Made, buka `/dashboard/reports/export` dan alamat ekspor peserta | Ditolak dengan status 401 | |
| TC-HAK-07 | F-AKN-5 | Tinggi | Dua tab: sebagai Admin buka `/dashboard/categories` di tab A. Di tab B login sebagai Dinas. Tambahkan kategori dari tab A | Diarahkan ke beranda dan kategori tidak tersimpan | |
| TC-HAK-08 | F-AKN-5 | Tinggi | Dua tab: sebagai Made buka Pendaftaran Saya di tab A. Di tab B login sebagai Sarah. Batalkan pendaftaran dari tab A | Pendaftaran Made tidak berubah | |
| TC-HAK-09 | F-AKN-5 | Tinggi | Dua tab: sebagai Dinas buka form ubah Barong di tab A. Di tab B login sebagai Sanggar. Simpan perubahan dari tab A | Diarahkan ke daftar event dan Barong tidak berubah | |
| TC-HAK-10 | F-AKN-5 | Tinggi | Login sebagai Sarah di browser kedua. Admin menghapus akun Sarah, lalu muat ulang browser kedua | Sarah dianggap belum login | |

## 5. Katalog dan detail event

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-KTL-01 | F-KTL-1 | Tinggi | Tanpa login, buka beranda | Tampil kotak pencarian, 5 kategori, 3 event unggulan (Barong, Jazz, Kuliner), dan 5 event mendatang. Gamelan tidak tampil | |
| TC-KTL-02 | F-KTL-1 | Tinggi | Ketik `jazz` di pencarian beranda, klik Cari | Pindah ke `/events` dengan hasil 1 event: Jazz | |
| TC-KTL-03 | F-KTL-1 | Tinggi | Klik kategori Pameran di beranda | Hasil 1 event: Pameran | |
| TC-KTL-04 | F-KTL-2 | Tinggi | Di `/events`, cari `beachwalk` (nama lokasi) | Hasil 1 event: Kuliner | |
| TC-KTL-05 | F-KTL-2 | Tinggi | Reset, lalu pilih Kabupaten Badung | Hasil 2 event: Pameran dan Kuliner | |
| TC-KTL-06 | F-KTL-2 | Tinggi | Reset, lalu pilih lokasi Pantai Sanur | Hasil 2 event: Jazz dan Melasti | |
| TC-KTL-07 | F-KTL-2 | Tinggi | Tambahkan kategori Konser Musik ke filter TC-KTL-06 | Hasil 1 event: Jazz | |
| TC-KTL-08 | F-KTL-2 | Tinggi | Reset, lalu isi Dari dan Sampai dengan tanggal H+5 | Hasil 1 event: Pameran, karena masih berlangsung pada tanggal itu | |
| TC-KTL-09 | F-KTL-2 | Sedang | Isi Dari lebih akhir daripada Sampai | Tampil pesan "Rentang tanggal tidak valid". Tidak ada daftar event | |
| TC-KTL-10 | F-KTL-2 | Sedang | Cari `zzzz`, lalu klik Reset | Tampil "Tidak ada event yang cocok". Setelah reset, 5 event tampil lagi | |
| TC-KTL-11 | F-KTL-3 | Sedang | Sebagai Dinas, buat event berstatus Terbit dengan waktu minggu lalu. Buka `/events`, lalu centang "Tampilkan juga event yang sudah lewat" dan klik Terapkan | Event itu baru tampil setelah dicentang | |
| TC-KTL-12 | F-KTL-4 | Tinggi | Buka detail Barong | Tampil deskripsi, 3 sesi rundown, lokasi, Rp 75.000, kuota 3/200, waktu WITA, penyelenggara, dan kontak | |
| TC-KTL-13 | F-KTL-4 | Sedang | Buka detail Pameran | Harga tertulis "Gratis" dan rundown tertulis "Rundown belum tersedia" | |
| TC-KTL-14 | F-KTL-5 | Sedang | Di detail Barong, periksa peta dan klik "Buka di Google Maps" | Pin tampil di Ubud. Tautan terbuka di tab baru | |
| TC-KTL-15 | F-KTL-6 | Tinggi | Buka `/events/workshop-gamelan-draf-f6` tanpa login, sebagai Made, dan sebagai Dinas | Ketiganya menampilkan halaman 404 | |
| TC-KTL-16 | F-KTL-6 | Tinggi | Buka alamat yang sama sebagai Sanggar, lalu sebagai Admin | Halaman terbuka dengan keterangan berstatus Draf. Form pendaftaran tidak ada | |
| TC-KTL-17 | F-KTL-7 | Rendah | Di detail Barong, klik WhatsApp, lalu X | Keduanya terbuka dengan teks berisi judul, tanggal, lokasi, dan tautan event | |
| TC-KTL-18 | F-KTL-7 | Rendah | Lihat source halaman Barong | Ada `og:title` dan `og:description`. `og:image` juga ada jika event punya gambar | |
| TC-KTL-19 | F-KTL-4 | Sedang | Buka `/events/tidak-ada` | Tampil halaman 404 berbahasa Indonesia dengan tombol ke beranda dan daftar event | |
| TC-KTL-20 | F-KTL-2 | Sedang | Buka `/events?category=abc` | Halaman tetap tampil tanpa error server | |

## 6. Pendaftaran peserta

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-PND-01 | F-PND-1, F-PND-2 | Tinggi | Sebagai Made, daftar Jazz sebanyak 2 tiket dengan catatan `Kursi roda` | Panel berubah menjadi "Kamu sudah terdaftar (Menunggu)". Kuota 2/120 | |
| TC-PND-02 | F-PND-3 | Tinggi | Periksa kode di panel Jazz | Kode berformat `EVT-` diikuti 6 karakter 0–9 atau A–F | |
| TC-PND-03 | F-PND-2 | Tinggi | Sebagai Made, daftar Melasti sebanyak 1 tiket | Status langsung Terkonfirmasi. Kuota 5/5 | |
| TC-PND-04 | F-PND-4 | Tinggi | Sebagai wisatawan baru, buka Melasti | Tampil "Kuota penuh" tanpa form pendaftaran | |
| TC-PND-05 | F-PND-1 | Tinggi | Sebagai Made, buka Kuliner. Coba jumlah tiket `0`, `11`, dan `1,5` | Semua ditahan browser dan tidak ada pendaftaran | |
| TC-PND-06 | F-PND-1 | Tinggi | Hapus atribut `min` dan `max` pada isian tiket lewat DevTools, lalu kirim `11` | Ditolak server: "Jumlah tiket harus 1–10" | |
| TC-PND-07 | F-PND-1 | Tinggi | Buka Kuliner di tab A dan B sebagai Made. Daftar 10 tiket di tab A, lalu kirim form di tab B | Tab A berhasil. Tab B ditolak: "Kamu sudah terdaftar di event ini" | |
| TC-PND-08 | F-PND-6 | Tinggi | Sebagai Made, buka Pendaftaran Saya | Semua pendaftaran Made tampil dengan kode, jumlah tiket, total harga, dan status. Data Sarah tidak tampil | |
| TC-PND-09 | F-PND-6 | Tinggi | Klik Batalkan pada Jazz, pilih Batal di dialog. Ulangi dan pilih OK | Dialog pertama tidak mengubah apa pun. Setelah OK, status menjadi Dibatalkan dan kuota Jazz kembali 0/120 | |
| TC-PND-10 | F-PND-7 | Sedang | Daftar ulang Jazz sebanyak 1 tiket | Berhasil dengan kode baru. Hanya ada satu baris Jazz di Pendaftaran Saya | |
| TC-PND-11 | F-PND-4 | Tinggi | Made membatalkan Melasti sehingga tersisa 1 kuota. Buka Melasti sebagai dua wisatawan baru di dua browser. Daftar dari browser pertama, lalu kirim form di browser kedua | Browser kedua ditolak: "Kuota tidak mencukupi untuk jumlah tiket tersebut" | |
| TC-PND-12 | F-PND-5 | Tinggi | Sebagai Made, buka Pameran setelah membatalkan pendaftarannya. Di browser lain, Dinas mengubah status Pameran menjadi Draf. Kirim form Made | Ditolak: "Event tidak tersedia" | |
| TC-PND-13 | F-PND-5 | Tinggi | Ulangi TC-PND-12, tetapi status tetap Terbit dan waktu Pameran diubah ke minggu lalu | Ditolak: "Event ini sudah berakhir". Setelah dimuat ulang, form tidak tampil | |
| TC-PND-14 | F-PND-8 | Sedang | Buka Jazz sebagai Dinas, lalu sebagai Admin | Tampil "Pendaftaran peserta khusus akun wisatawan." tanpa form | |
| TC-PND-15 ⚠ | F-PND-8 | Sedang | Dua tab: sebagai wisatawan baru, buka form Jazz di tab A. Di tab B login sebagai Dinas. Kirim form di tab A | Ditolak. Dinas tidak masuk daftar peserta Jazz | |
| TC-PND-16 ⚠ | F-PND-4, NF | Tinggi | Dengan skrip atau alat uji beban, kirim dua pendaftaran dari dua akun pada saat yang sama untuk 1 kuota terakhir. Ulangi 20 kali | Hanya satu pendaftaran yang berhasil di setiap percobaan | |

## 7. Manajemen event

Jalankan sebagai Dinas, kecuali disebutkan lain.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-EVT-01 | F-EVT-1, F-EVT-5 | Tinggi | Buat event dengan data valid berstatus Draf. Kosongkan nama dan kontak penyelenggara | Pindah ke halaman Jadwal. Nama dan kontak terisi dari akun Dinas. Event tidak tampil di `/events` | |
| TC-EVT-02 | F-EVT-1 | Tinggi | Ubah event itu menjadi Terbit, lalu simpan | Tampil "Event berhasil diperbarui" dan event tampil di `/events` | |
| TC-EVT-03 | F-EVT-2 | Tinggi | Kirim form event baru tanpa judul, lalu tanpa kategori, lokasi, dan waktu | Browser menahan form dan menunjuk isian yang kosong | |
| TC-EVT-04 | F-EVT-2 | Tinggi | Isi judul dengan 5 spasi. Lalu perbaiki judul dan isi deskripsi dengan 20 spasi | Ditolak: "Judul minimal 5 karakter", lalu "Deskripsi minimal 20 karakter". Isian lain tidak hilang | |
| TC-EVT-05 | F-EVT-2 | Tinggi | Isi harga `-1000`, lalu kapasitas `0` | Keduanya ditahan browser | |
| TC-EVT-06 | F-EVT-2 | Tinggi | Buat event dengan judul 5 karakter, deskripsi 20 karakter, harga 0, dan kapasitas 1 (batas minimal) | Event tersimpan | |
| TC-EVT-07 | F-EVT-3 | Tinggi | Isi waktu selesai 1 menit sebelum waktu mulai | Ditolak: "Waktu selesai harus setelah waktu mulai" | |
| TC-EVT-08 | F-EVT-3 | Sedang | Isi waktu selesai sama dengan waktu mulai | Event tersimpan | |
| TC-EVT-09 | F-EVT-4 | Tinggi | Ubah kapasitas Melasti menjadi 3, lalu menjadi 4 | Angka 3 ditolak: "Kapasitas tidak boleh di bawah jumlah peserta saat ini (4)". Angka 4 tersimpan | |
| TC-EVT-10 | F-EVT-1 | Tinggi | Ubah status Barong menjadi Dibatalkan, lalu buka halaman publiknya tanpa login | Tampil halaman 404 | |
| TC-EVT-11 | F-EVT-1, Aturan 4 | Tinggi | Hapus Barong. Pilih Batal di dialog, lalu ulangi dan pilih OK | Setelah OK, Barong hilang dari daftar. Pendaftaran Made dan Sarah di Barong juga hilang | |
| TC-EVT-12 | F-EVT-6 | Sedang | Sebagai Admin, jadikan Pameran unggulan, lalu buka beranda | Unggulan tetap 3 event: Pameran, Jazz, dan Kuliner, karena Barong sudah dihapus | |
| TC-EVT-13 | F-EVT-6 | Sedang | Sebagai Admin, klik "Hapus unggulan" pada Pameran. Lalu login sebagai Dinas dan buka daftar event | Pameran hilang dari unggulan. Dinas tidak melihat tombol unggulan | |
| TC-EVT-14 | NF | Tinggi | Buat event terbit berjudul `<script>alert(1)</script>`, lalu buka halaman publiknya | Judul tampil sebagai teks biasa dan tidak ada dialog muncul | |
| TC-EVT-15 | F-EVT-2 | Sedang | Buat event dengan harga `12500` | Event tersimpan dengan harga Rp 12.500 | |
| TC-EVT-16 | F-EVT-2 | Sedang | Buat event dengan harga `3000000000` | Ditolak: "Harga maksimal Rp 1.000.000.000". Isian lain tidak hilang | |

## 8. Jadwal (rundown)

Jalankan sebagai Dinas di tab Jadwal milik Barong.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-JDW-01 | F-JDW-1 | Sedang | Tambah sesi berisi judul dan waktu mulai saja | Tampil "Sesi ditambahkan". Sesi tampil tanpa waktu selesai | |
| TC-JDW-02 | F-JDW-1, F-JDW-3 | Sedang | Tambah sesi `Registrasi` satu jam sebelum sesi pertama, lengkap dengan waktu selesai dan catatan | Sesi tampil paling atas di dashboard dan halaman publik | |
| TC-JDW-03 | F-JDW-1 | Sedang | Tambah sesi berjudul `AB` | Ditolak: "Judul sesi minimal 3 karakter" | |
| TC-JDW-04 | F-JDW-1 | Sedang | Tambah sesi yang selesai sebelum mulai | Ditolak: "Waktu selesai harus setelah waktu mulai" | |
| TC-JDW-05 | F-JDW-2 | Sedang | Hapus sesi `Registrasi` dan setujui dialognya | Sesi hilang dari dashboard dan halaman publik | |

## 9. Manajemen peserta

Jalankan sebagai Dinas, kecuali disebutkan lain.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-PST-01 | F-PST-1 | Tinggi | Buka tab Peserta milik Barong | Tampil Made (2 tiket, Terkonfirmasi) dan Sarah (1, Menunggu) beserta kontak dan kode. Ringkasan: kuota 3/200, terkonfirmasi 2, menunggu 1, dibatalkan 0 | |
| TC-PST-02 | F-PST-2 | Tinggi | Konfirmasi pendaftaran Sarah, lalu buka Pendaftaran Saya sebagai Sarah | Status Terkonfirmasi di kedua halaman | |
| TC-PST-03 | F-PST-2 | Tinggi | Batalkan pendaftaran Made di Barong | Status Dibatalkan dan kuota menjadi 1/200 | |
| TC-PST-04 | F-PST-3 | Sedang | Pulihkan pendaftaran Made | Status menjadi **Menunggu** dan kuota kembali 3/200 | |
| TC-PST-05 | F-PST-3 | Sedang | Di Melasti, batalkan pendaftaran Sarah (4 tiket). Made mendaftar 2 tiket. Lalu pulihkan pendaftaran Sarah | Ditolak dengan pesan kuota sudah penuh. Status Sarah tetap Dibatalkan dan kuota tetap 2/5 | |
| TC-PST-06 | F-PST-4 | Sedang | Unduh CSV peserta Barong dan buka di Excel | Ada 8 kolom dengan data yang sama seperti di halaman, dan huruf tampil benar | |
| TC-PST-07 | F-PST-4, NF | Tinggi | Sebagai Sarah, daftar Pameran dengan catatan `=1+1`. Unduh CSV peserta Pameran dan buka di Excel | Catatan tampil sebagai teks, bukan angka 2 | |
| TC-PST-08 ⚠ | F-PST-1, Aturan 7 | Sedang | Catat jam WITA saat Sarah mendaftar di TC-PST-07, lalu bandingkan dengan kolom Daftar dan CSV | Waktunya sama dengan jam WITA | |
| TC-PST-09 | F-PST-1 | Rendah | Sebagai Sanggar, buka tab Peserta milik Kuliner | Tampil "Belum ada peserta terdaftar." | |

## 10. Kategori dan lokasi

Jalankan sebagai Admin.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-MST-01 | F-MST-1 | Tinggi | Tambah kategori `Olahraga` | Tampil "Kategori ditambahkan". Kategori muncul di daftar, beranda, dan form event | |
| TC-MST-02 | F-MST-1 | Tinggi | Tambah kategori `festival budaya`, lalu `AB` | Ditolak: "Kategori sudah ada", lalu "Nama kategori minimal 3 karakter" | |
| TC-MST-03 | F-MST-1, Aturan 6 | Tinggi | Hapus kategori Konser Musik, lalu buka detail Jazz | Jazz tetap ada tanpa label kategori | |
| TC-MST-04 | F-MST-3 | Tinggi | Di form lokasi, periksa isian kabupaten/kota sebelum dan sesudah memilih provinsi Bali | Awalnya nonaktif. Setelah itu berisi 9 kabupaten/kota di Bali | |
| TC-MST-05 | F-MST-3 | Tinggi | Pilih Kota Denpasar, lalu ganti provinsi menjadi Jawa Timur | Pilihan kota kosong dan daftarnya berganti menjadi wilayah Jawa Timur | |
| TC-MST-06 | F-MST-2, F-MST-4 | Tinggi | Tambah lokasi dengan mengklik peta, lalu geser pinnya. Kosongkan link peta dan simpan | Koordinat ikut berubah setiap kali. Lokasi tersimpan, form kosong lagi, dan tautan Peta membuka titik itu di Google Maps | |
| TC-MST-07 | F-MST-4 | Sedang | Ketik latitude `-8.65` dan longitude `115.21`, lalu klik "Hapus titik" | Pin muncul di Denpasar, lalu pin dan koordinat hilang | |
| TC-MST-08 | F-MST-5 | Sedang | Tambah lokasi tanpa koordinat | Tersimpan dengan keterangan "Belum ada titik peta" | |
| TC-MST-09 | F-MST-5 | Sedang | Isi latitude saja, lalu simpan | Ditolak: "Isi latitude dan longitude, atau kosongkan keduanya" | |
| TC-MST-10 | F-MST-5 | Sedang | Simpan dengan latitude `91`, lalu `abc`. Perbaiki latitude dan isi longitude `181` | Latitude ditolak: "Latitude harus angka antara -90 dan 90". Longitude ditolak dengan pesan serupa untuk -180 dan 180 | |
| TC-MST-11 | F-MST-2 | Sedang | Isi link peta `ftp://contoh.com` | Ditolak: "Link peta harus diawali http(s)://" | |
| TC-MST-12 | F-MST-2 | Tinggi | Ubah nama Pantai Sanur, lalu simpan | Kembali ke daftar lokasi. Nama baru tampil di daftar dan di detail Jazz | |
| TC-MST-13 | F-MST-2, Aturan 6 | Tinggi | Hapus lokasi Garuda Wisnu Kencana, lalu buka detail Pameran | Pameran tetap ada. Lokasi tertulis "-" tanpa peta | |

## 11. Dashboard dan laporan

TC-LAP-01 s.d. TC-LAP-04 memakai data contoh yang belum diubah.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-LAP-01 | F-LAP-1 | Sedang | Sebagai Admin, buka dashboard | Total event 6 (5 terbit, 1 draf), mendatang 5, peserta 8 dari 4 pendaftaran, menunggu 1, pendapatan Rp 150.000, pengguna 5 | |
| TC-LAP-02 | F-LAP-1, F-LAP-3 | Tinggi | Sebagai Dinas, buka dashboard | Total event 3 (3 terbit, 0 draf), peserta 8, menunggu 1, pendapatan Rp 150.000. Jumlah pengguna tidak tampil | |
| TC-LAP-03 | F-LAP-2 | Tinggi | Sebagai Dinas, buka Laporan | Barong: terkonfirmasi 2, menunggu 1, batal 0, terisi 2%, pendapatan Rp 150.000. Melasti: terkonfirmasi 4, terisi 80% | |
| TC-LAP-04 | F-LAP-3 | Tinggi | Sebagai Sanggar, buka Laporan dan unduh CSV | Hanya ada Jazz, Kuliner, dan Gamelan, di halaman maupun CSV | |
| TC-LAP-05 | F-LAP-1 | Rendah | Sebagai Sanggar, periksa pendapatan di dashboard dan laporan | Tertulis Rp 0 | |
| TC-LAP-06 | F-LAP-4 | Sedang | Sebagai Dinas, unduh CSV laporan dan buka di Excel | Ada 11 kolom dan angkanya sama dengan halaman | |
| TC-LAP-07 | F-LAP-2, Aturan 3 | Tinggi | Konfirmasi pendaftaran Sarah di Barong, lalu buka Laporan | Barong: terkonfirmasi 3, menunggu 0, pendapatan Rp 225.000 | |
| TC-LAP-08 | F-LAP-2, Aturan 3 | Sedang | Ubah harga Barong menjadi 100000, lalu buka Laporan | Pendapatan menjadi Rp 300.000. Aturan ini berubah setelah Midtrans dibuat | |
| TC-LAP-09 | F-LAP-1 | Sedang | Buat event terbit seharga 300000000. Made mendaftar 10 tiket dan Dinas mengonfirmasinya. Buka dashboard | Dashboard tampil dan pendapatan bertambah Rp 3.000.000.000 | |

## 12. Manajemen pengguna

Jalankan sebagai Admin.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-USR-01 | F-USR-1 | Sedang | Buat satu akun untuk setiap peran, lalu login dengan ketiganya | Tampil "Akun dibuat". Setiap akun bisa login dan melihat menu sesuai perannya | |
| TC-USR-02 | F-USR-1 | Sedang | Buat akun dengan email sarah@demo.id | Ditolak: "Email sudah terdaftar" | |
| TC-USR-03 | F-USR-2 | Tinggi | Login sebagai Sarah di browser kedua. Admin mengubah perannya menjadi Penyelenggara. Muat ulang browser kedua | Menu Dashboard langsung tampil tanpa login ulang | |
| TC-USR-04 | F-USR-2, Aturan 5 | Tinggi | Hapus Sanggar dan setujui dialognya | Sanggar serta Jazz, Kuliner, dan Gamelan hilang. Sanggar tidak bisa login lagi | |
| TC-USR-05 | F-USR-3 | Tinggi | Periksa baris Admin yang sedang dipakai | Ada tanda "(kamu)" tanpa tombol ubah peran atau Hapus | |

## 13. Alur utuh dan nonfungsional

### Alur utuh

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-E2E-01 | PRD 6 | Tinggi | Admin menambah kategori dan lokasi. Dinas membuat event gratis dengan keduanya, mengisi rundown, lalu menerbitkannya. Made mencari event itu dan mendaftar. Dinas membuka Peserta, CSV, dan Laporan | Event tampil lengkap untuk publik. Made langsung Terkonfirmasi. Datanya sama di Peserta, CSV, dan Laporan | |
| TC-E2E-02 | PRD 6 | Tinggi | Dinas menerbitkan event seharga Rp 50.000 dengan kapasitas 3. Made mendaftar 2 tiket dan Dinas mengonfirmasinya. Made membatalkan, lalu mendaftar ulang 3 tiket | Status: Menunggu, Terkonfirmasi, Dibatalkan, lalu Menunggu dengan kode baru. Pendapatan Rp 100.000 setelah konfirmasi, lalu kembali nol. Kuota akhir 3/3 | |

### Nonfungsional

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-NF-01 | NF | Tinggi | Periksa kolom `password_hash` di tabel `users` | Berisi hash bcrypt (diawali `$2`), bukan password asli | |
| TC-NF-02 | NF | Sedang | Buka beranda, daftar event, detail, login, dan Pendaftaran Saya di lebar 375 px | Tidak ada geser ke samping. Semua teks terbaca dan tombol bisa ditekan | |
| TC-NF-03 | NF | Sedang | Buka halaman dashboard di lebar 375 px | Menu dan tabel bisa digeser di dalam areanya, dan semua tombol terjangkau | |
| TC-NF-04 | NF | Sedang | Di situs production, ukur beranda, daftar event, dan detail dengan simulasi 4G | Konten utama tampil dalam 3 detik | |
| TC-NF-05 | NF | Sedang | Jalankan alur utama di Chrome, Firefox, dan Safari atau Edge | Semua alur berjalan sama | |
| TC-NF-06 ⚠ | PRD 11 no. 4 | Tinggi | Buka `/login` di situs production, lalu coba login dengan akun demo | Akun demo tidak ditampilkan dan tidak bisa dipakai | |

## 14. Fitur yang belum dibuat

Kecuali TC-TKT, test case ini **belum bisa dijalankan**. Semuanya tidak ikut dihitung dalam target. Beberapa di antaranya bergantung pada asumsi di PRD, jadi tinjau ulang setelah fiturnya selesai.

### Tiket QR dan petugas

Tiket QR dan scan **sudah dibuat**, jadi TC-TKT-01 s.d. TC-TKT-09 bisa dijalankan. Peran petugas belum ada, sehingga "petugas" pada TC-TKT dijalankan sebagai Dinas atau Admin lewat menu **Scan Tiket**. TC-PTG belum bisa dijalankan.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-TKT-01 | F-TKT-1 | Tinggi | Buka tiket dari pendaftaran Menunggu, lalu setelah Terkonfirmasi | QR baru tersedia setelah Terkonfirmasi | |
| TC-TKT-02 | F-TKT-2, Aturan 9 | Tinggi | Daftar 3 tiket, lalu baca isi QR dan barcode | Keduanya berisi kode pendaftaran yang sama, tanpa nama atau email | |
| TC-TKT-03 | F-TKT-3, F-TKT-6 | Tinggi | Petugas memindai QR yang sah dengan kamera ponsel | Tampil "sah". Waktu check-in dan nama petugas tercatat | |
| TC-TKT-04 | F-TKT-5 | Tinggi | Pindai QR yang sama sekali lagi | Ditolak sebagai sudah dipakai | |
| TC-TKT-05 | F-TKT-5 | Tinggi | Dua petugas memindai QR yang sama bersamaan | Hanya satu check-in yang berhasil | |
| TC-TKT-06 | F-TKT-4 | Tinggi | Pindai QR sembarang, QR dari pendaftaran batal, QR belum lunas, dan QR event lain | Semua ditolak dengan alasan masing-masing | |
| TC-TKT-07 | F-TKT-7 | Sedang | Tolak izin kamera, lalu ketik kode tiket | Check-in berhasil lewat kode | |
| TC-TKT-08 | F-TKT-8 | Sedang | Penyelenggara membuka daftar hadir setelah TC-TKT-03 | Jumlah dan nama peserta yang hadir sesuai | |
| TC-TKT-09 | Aturan 11 | Sedang | Batalkan pendaftaran yang tiketnya sudah dipakai check-in | Pembatalan ditolak | |
| TC-PTG-01 | F-PTG-1 | Tinggi | Admin membuat akun petugas, lalu login dengan akun itu | Masuk ke halaman pindai | |
| TC-PTG-02 | F-PTG-2 | Sedang | Penyelenggara menugaskan petugas ke event miliknya, lalu mencoba event milik orang lain | Yang pertama berhasil, yang kedua ditolak | |
| TC-PTG-03 | F-PTG-3 | Tinggi | Sebagai petugas, buka dashboard, laporan, dan halaman pindai event yang bukan tugasnya | Semua ditolak | |

### Pembayaran Midtrans

Pakai mode sandbox.

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-BYR-01 | F-BYR-1, F-BYR-3 | Tinggi | Daftar event berbayar dan selesaikan pembayaran | Diarahkan ke Midtrans. Setelah webhook diterima, status Terkonfirmasi dan tiket terbit | |
| TC-BYR-02 | F-BYR-2 | Tinggi | Ubah jumlah tagihan dari browser saat mendaftar | Tagihan tetap memakai hitungan server | |
| TC-BYR-03 | F-BYR-2, Aturan 3 | Tinggi | Ubah harga event setelah ada yang membayar | Pendapatan lama tidak berubah | |
| TC-BYR-04 | F-BYR-3 | Tinggi | Kirim webhook dengan tanda tangan salah, lalu dengan jumlah yang tidak sesuai | Keduanya ditolak dan status tetap Menunggu | |
| TC-BYR-05 | F-BYR-4 | Tinggi | Kirim webhook lunas yang sama dua kali | Tiket dan pendapatan tidak berlipat | |
| TC-BYR-06 | F-BYR-5 | Tinggi | Biarkan satu pembayaran kedaluwarsa dan buat satu lagi gagal | Keduanya menjadi Dibatalkan dan kuotanya kembali | |
| TC-BYR-07 | F-BYR-6 | Sedang | Tutup halaman pembayaran, lalu lanjutkan dari Pendaftaran Saya | Pembayaran bisa diselesaikan tanpa mendaftar ulang | |
| TC-BYR-08 | Aturan 10 | Tinggi | Buka halaman selesai pembayaran secara langsung tanpa membayar | Status tetap Menunggu | |

### Gambar, login Google, dan pemulihan password

| ID | Ref | Prioritas | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|---|---|
| TC-GBR-01 | F-GBR-1 | Sedang | Unggah gambar JPG dari form event | Gambar tampil di kartu dan detail. Database berisi alamat Cloudinary | |
| TC-GBR-02 | F-GBR-2 | Sedang | Unggah PDF, lalu JPG berukuran lebih dari 5 MB | Keduanya ditolak dengan pesan yang jelas | |
| TC-GBR-03 | F-GBR-3 | Sedang | Buka event lama yang memakai URL gambar | Gambar tetap tampil | |
| TC-GGL-01 | F-AKN-6, F-AKN-7 | Sedang | Masuk dengan akun Google yang belum terdaftar | Akun baru dibuat sebagai Wisatawan | |
| TC-GGL-02 | F-AKN-7 | Sedang | Masuk dengan akun Google yang emailnya sudah terdaftar | Masuk ke akun yang sama tanpa akun ganda | |
| TC-PWD-01 | F-AKN-8 | Sedang | Minta pemulihan, buka tautan di email, lalu buat password baru | Bisa login dengan password baru. Password lama ditolak | |
| TC-PWD-02 | F-AKN-9 | Sedang | Pakai tautan yang sama lagi, lalu pakai tautan yang berumur lebih dari 1 jam | Keduanya ditolak | |
| TC-PWD-03 | F-AKN-10 | Sedang | Minta pemulihan untuk email terdaftar dan tidak terdaftar | Pesan yang tampil sama | |

## 15. Test case yang diperkirakan gagal

Perkiraan ini berasal dari pembacaan kode dan belum dibuktikan.

| ID | Dugaan penyebab | Ada di PRD bagian 11 |
|---|---|---|
| TC-PND-15 | Server hanya mengecek login, bukan peran | No. 1 |
| TC-PND-16 | Cek kuota belum mengunci baris event | No. 3 |
| TC-PST-08 | Waktu daftar memakai jam database tetapi diberi label WITA. Gagal jika database memakai UTC | No. 2 |
| TC-NF-06 | Akun demo selalu tampil di halaman login | No. 4 |

Enam dugaan lain sudah diperbaiki di kode pada 20 Desember 2026, yaitu TC-AKN-17, TC-KTL-20, TC-EVT-15, TC-EVT-16, TC-LAP-05, dan TC-LAP-09. Keenamnya tetap perlu dijalankan saat UAT.

## 16. Catatan temuan

| No. | ID test case | Yang terjadi | Tingkat (Kritis, Sedang, Ringan) | Bukti | Status perbaikan |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

## 17. Rekap hasil

Isi setelah pengujian selesai. Persentase berhasil = jumlah berhasil ÷ jumlah test case × 100%.

| Bagian | Tinggi | Sedang | Rendah | Jumlah | Berhasil | Gagal | Terblokir |
|---|---:|---:|---:|---:|---|---|---|
| 3. Akun dan login | 13 | 4 | 0 | 17 | | | |
| 4. Hak akses | 10 | 0 | 0 | 10 | | | |
| 5. Katalog dan detail event | 11 | 7 | 2 | 20 | | | |
| 6. Pendaftaran peserta | 13 | 3 | 0 | 16 | | | |
| 7. Manajemen event | 11 | 5 | 0 | 16 | | | |
| 8. Jadwal (rundown) | 0 | 5 | 0 | 5 | | | |
| 9. Manajemen peserta | 4 | 4 | 1 | 9 | | | |
| 10. Kategori dan lokasi | 8 | 5 | 0 | 13 | | | |
| 11. Dashboard dan laporan | 4 | 4 | 1 | 9 | | | |
| 12. Manajemen pengguna | 3 | 2 | 0 | 5 | | | |
| 13. Alur utuh dan nonfungsional | 4 | 4 | 0 | 8 | | | |
| **Total** | **81** | **43** | **4** | **128** | | | |

Bagian 14 berisi 28 test case tambahan yang belum dihitung.

| Target | Hasil | Tercapai |
|---|---|---|
| Semua test case ≥ 90% | | |
| Prioritas Tinggi 100% | | |

| | Nama | Tanggal | Tanda tangan |
|---|---|---|---|
| Penguji | | | |
| Penanggung jawab | | | |
