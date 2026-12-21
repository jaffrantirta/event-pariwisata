# PRD: EventWisata

**Sistem Informasi Pengelolaan Event Pariwisata** · Tugas SIM Pariwisata, Kelompok 2

| | |
|---|---|
| Versi dokumen | 1.1 (draf), disesuaikan dengan dokumen arsitektur teknologi |
| Tanggal | 20 Desember 2026 |
| Status produk | Sembilan modul utama sudah dibangun. Tiket QR dan check-in (7.10), unggah gambar (7.13), serta lupa password (bagian dari 7.14) juga sudah ada. Pembayaran Midtrans (7.12) sudah ada. Petugas dan login Google **belum dibuat**. Test case UAT belum selesai disusun |
| Dokumen terkait | [README](../README.md), [Wireframe di Figma](https://www.figma.com/design/ZuFIQNTR1Y3cOdGwuZVS8W/Untitled?node-id=0-1) |

PRD ini disusun dari aplikasi yang sudah ada dan dokumen arsitektur teknologi. Bagian bertanda **(asumsi)** tidak tertulis di kedua sumber itu, sehingga perlu disetujui tim.

## 1. Ringkasan

EventWisata adalah aplikasi web untuk mempromosikan dan mengelola event pariwisata seperti festival budaya, konser, pameran, dan upacara adat. Masyarakat mencari event, mendaftar, dan membayar secara online, lalu menerima tiket QR. Penyelenggara mengelola event, jadwal, dan peserta. Petugas memindai tiket di lokasi. Admin mengatur data master, pengguna, dan event unggulan.

## 2. Latar belakang masalah (asumsi)

- **Wisatawan** sulit menemukan informasi event yang lengkap karena tersebar di banyak media sosial dan poster.
- **Penyelenggara** mencatat peserta secara manual, sehingga rawan data ganda dan kelebihan kuota.
- **Pengelola pariwisata** tidak punya rekap jumlah event, peserta, dan pendapatan di satu tempat.

## 3. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran | Target |
|---|---|---|
| Fitur sesuai kebutuhan | Test case UAT berhasil | ≥ 90% |
| Fungsi utama tidak gagal | Test case prioritas Tinggi berhasil | 100% |
| Mudah dipakai | Tugas selesai tanpa bantuan | ≥ 78% |
| Pengguna puas | Rata-rata skor SUS | ≥ 68 |

Target ini usulan **(asumsi)** dan bisa disesuaikan dengan ketentuan dosen atau klien. Test case UAT belum selesai disusun, sehingga belum ada hasil pengukuran.

## 4. Pengguna dan hak akses

| Peran | Kebutuhan utama | Status |
|---|---|---|
| Pengunjung (tanpa login) | Mencari dan melihat event | Ada |
| Wisatawan | Mendaftar event, membayar, dan memegang tiket | Ada |
| Penyelenggara | Mempublikasikan event dan mengelola pesertanya | Ada |
| Petugas | Memindai tiket dan mencatat kehadiran di lokasi | Belum dibuat |
| Admin | Mengawasi seluruh event, data master, dan pengguna | Ada |

| Kemampuan | Pengunjung | Wisatawan | Petugas | Penyelenggara | Admin |
|---|:---:|:---:|:---:|:---:|:---:|
| Melihat dan mencari event terbit | ✓ | ✓ | ✓ | ✓ | ✓ |
| Mendaftar event dan membatalkan pendaftaran sendiri | – | ✓ | – | – | – |
| Membayar | – | ✓ | – | – | – |
| Melihat tiket QR sendiri | – | ✓ | – | – | – |
| Memindai tiket dan check-in | – | – | Event tugasnya * | Miliknya | Semua |
| Menugaskan petugas ke event * | – | – | – | Miliknya | Semua |
| Membuat event | – | – | – | ✓ | ✓ |
| Mengelola event, jadwal, dan peserta | – | – | – | Miliknya | Semua |
| Melihat dashboard dan laporan | – | – | – | Miliknya | Semua |
| Mengatur event unggulan | – | – | – | – | ✓ |
| Mengelola kategori, lokasi, dan pengguna | – | – | – | – | ✓ |

\* Belum dibuat. Pembagian hak petugas di tabel ini adalah usulan **(asumsi)**.

## 5. Ruang lingkup

**Sudah dibangun:** sembilan modul di bagian 7.1 s.d. 7.9, tiket QR dan check-in oleh admin dan penyelenggara (7.10), serta pembayaran Midtrans (7.12).

**Termasuk, tetapi belum dibuat:**

- Peran petugas.
- Login dengan akun Google.

**Tidak termasuk:**

- Notifikasi email atau WhatsApp, selain email pemulihan password.
- Pengembalian dana otomatis.
- Verifikasi email dan ubah profil.
- Ulasan dan penilaian event.
- Aplikasi mobile dan tampilan multibahasa.

## 6. Alur utama

Langkah bertanda * belum dibuat.

**Wisatawan:** cari event → buka detail → login atau daftar akun → isi jumlah tiket → bayar lewat Midtrans jika berbayar → buka tiket QR → tunjukkan QR di lokasi.

**Penyelenggara:** buat event (draf) → isi rundown → terbitkan → tugaskan petugas * → pantau peserta → pindai tiket di lokasi → unduh daftar peserta → lihat laporan.

**Petugas:** login * → pilih event tugasnya * → pindai QR dengan kamera * → lihat hasil: sah, sudah dipakai, atau tidak sah *.

**Admin:** siapkan kategori dan lokasi → kelola akun → pilih event unggulan → pantau laporan.

Alur yang sudah ada, dari event dibuat sampai masuk laporan, perlu diuji secara utuh.

### Status pendaftaran

Jika kunci Midtrans tidak diisi, event berbayar dikonfirmasi manual oleh pengelola. Pembayaran yang menyusul lunas setelah gagal atau kedaluwarsa mengaktifkan lagi pendaftarannya selama kuota masih ada.

```mermaid
stateDiagram-v2
    [*] --> Terkonfirmasi: Daftar event gratis
    [*] --> Menunggu: Daftar event berbayar
    Menunggu --> Terkonfirmasi: Pembayaran lunas (Midtrans) atau dikonfirmasi pengelola
    Menunggu --> Dibatalkan: Pembayaran gagal atau kedaluwarsa, atau dibatalkan
    Terkonfirmasi --> Dibatalkan: Dibatalkan peserta atau pengelola
    Terkonfirmasi --> SudahCheckIn: QR dipindai petugas
    Dibatalkan --> Menunggu: Dipulihkan pengelola, atau daftar ulang event berbayar
    Dibatalkan --> Terkonfirmasi: Daftar ulang event gratis
    SudahCheckIn --> [*]
```

### Status event

| Status | Terlihat publik | Bisa didaftari |
|---|:---:|:---:|
| Draf | – | – |
| Terbit | ✓ | ✓, selama belum berakhir dan kuota tersedia |
| Dibatalkan | – | – |

Pengelola boleh mengubah status event ke status mana pun. Event yang tidak terbit tetap bisa dilihat oleh pemiliknya dan admin.

### Wireframe

Wireframe tampilan ponsel: [buka di Figma](https://www.figma.com/design/ZuFIQNTR1Y3cOdGwuZVS8W/Untitled?node-id=0-1). Isinya masih dikerjakan. Tabel ini mencatat kondisi per 20 Desember 2026.

| Kode | Frame di Figma | Isi | Kebutuhan terkait |
|---|---|---|---|
| W-01 | Home | Kategori, pencarian, event unggulan, event mendatang | F-KTL-1 |
| W-02 | Search | Pencarian, filter, hasil pencarian | F-KTL-2 |
| W-03 | Detail Event | Deskripsi, waktu, penyelenggara, kuota, rundown, lokasi, tombol Daftar Sekarang | F-KTL-4, F-KTL-5 |
| W-04 | Payment Flow | Formulir pendaftaran | F-PND-1 |
| W-05 | Payment Flow 1 | Checkout: event, subtotal, diskon, total | F-BYR-1, F-BYR-2 |
| W-06 | Payment Flow 2 | Tampilan pembayaran Midtrans | F-BYR-1 |
| W-07 | Payment Flow 3 | Pembayaran berhasil dan informasi tiket QR | F-TKT-1 |
| W-08 | Dashboard Admin | Belum dirancang, masih sama dengan Home | F-LAP-1 |

Wireframe untuk login, Pendaftaran Saya, halaman penyelenggara, dan halaman pindai petugas belum ada.

**Perbedaan wireframe dengan PRD yang perlu diputuskan tim:**

1. W-04 meminta nama, email, WhatsApp, tempat dan tanggal lahir, serta jenis kelamin. F-PND-1 hanya meminta jumlah tiket dan catatan, dan keduanya tidak ada di W-04.
2. W-01 s.d. W-07 dikelompokkan sebagai "Guest", sedangkan PRD mewajibkan login sebagai wisatawan sebelum mendaftar.
3. W-05 menampilkan diskon, yang tidak ada di PRD.
4. W-07 menyebut tiket QR dikirim lewat email. F-TKT-1 menampilkannya di Pendaftaran Saya, dan notifikasi email berada di luar ruang lingkup (bagian 5).

## 7. Kebutuhan fungsional

Prioritas: **P0** wajib, **P1** penting, **P2** pelengkap. Pembagian ini usulan **(asumsi)**.

Bagian 7.1 s.d. 7.10, 7.12, dan 7.13 **sudah dibangun**, begitu juga lupa password di 7.14. Sisanya **belum dibuat**. Di aplikasi, status Terkonfirmasi ditulis **Terdaftar** dan SudahCheckIn ditulis **Check-in**.

### 7.1 Akun dan hak akses

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-AKN-1 | Pengguna mendaftar sebagai wisatawan atau penyelenggara, lalu langsung login | P0 |
| F-AKN-2 | Validasi: nama min. 3 karakter, email valid dan unik, password min. 6 karakter | P0 |
| F-AKN-3 | Login mengarahkan pengelola ke dashboard dan wisatawan ke daftar event, atau kembali ke event yang tadi dibuka | P0 |
| F-AKN-4 | Pengguna bisa keluar. Sesi berlaku 7 hari | P0 |
| F-AKN-5 | Halaman dan aksi menolak pengguna yang tidak berhak, termasuk lewat alamat langsung | P0 |

### 7.2 Katalog dan promosi event

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-KTL-1 | Beranda menampilkan pencarian, kategori, maks. 3 event unggulan, dan maks. 6 event mendatang | P0 |
| F-KTL-2 | Filter menurut kata kunci, kategori, kabupaten/kota, lokasi, dan rentang tanggal | P0 |
| F-KTL-3 | Event yang sudah lewat disembunyikan, kecuali pengguna memilih menampilkannya | P1 |
| F-KTL-4 | Detail memuat deskripsi, rundown, lokasi, harga, kuota, penyelenggara, dan kontak | P0 |
| F-KTL-5 | Peta tampil jika lokasi punya koordinat, dengan tautan ke Google Maps | P1 |
| F-KTL-6 | Event draf dan dibatalkan tidak bisa dibuka publik | P0 |
| F-KTL-7 | Event bisa dibagikan ke WhatsApp dan X. Tautan memuat pratinjau Open Graph | P2 |

### 7.3 Pendaftaran peserta

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-PND-1 | Wisatawan mendaftar 1–10 tiket dengan catatan opsional | P0 |
| F-PND-2 | Event gratis langsung Terkonfirmasi, event berbayar berstatus Menunggu | P0 |
| F-PND-3 | Setiap pendaftaran punya kode unik berformat `EVT-XXXXXX` | P0 |
| F-PND-4 | Pendaftaran yang melebihi sisa kuota ditolak | P0 |
| F-PND-5 | Pendaftaran ditolak jika event belum terbit atau sudah berakhir | P0 |
| F-PND-6 | Wisatawan melihat dan membatalkan pendaftarannya | P0 |
| F-PND-7 | Wisatawan bisa mendaftar ulang setelah batal dan mendapat kode baru | P1 |
| F-PND-8 | Akun pengelola tidak bisa mendaftar sebagai peserta | P1 |

### 7.4 Manajemen event

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-EVT-1 | Pengelola membuat, mengubah, dan menghapus event | P0 |
| F-EVT-2 | Wajib diisi: judul (min. 5 karakter), deskripsi (min. 20), kategori, lokasi, waktu, harga (min. 0), kapasitas (min. 1), status | P0 |
| F-EVT-3 | Waktu selesai tidak boleh sebelum waktu mulai | P0 |
| F-EVT-4 | Kapasitas tidak boleh di bawah jumlah tiket aktif | P0 |
| F-EVT-5 | Nama dan kontak penyelenggara terisi dari akun jika dikosongkan | P2 |
| F-EVT-6 | Admin menandai atau menghapus tanda event unggulan | P1 |

### 7.5 Jadwal (rundown)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-JDW-1 | Pengelola menambah sesi berisi judul, waktu mulai, serta waktu selesai dan catatan opsional | P1 |
| F-JDW-2 | Pengelola menghapus sesi | P1 |
| F-JDW-3 | Sesi tampil urut waktu di dashboard dan halaman publik | P1 |

### 7.6 Manajemen peserta

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-PST-1 | Pengelola melihat peserta, kontak, jumlah tiket, kode, dan status | P0 |
| F-PST-2 | Pengelola mengonfirmasi dan membatalkan pendaftaran | P0 |
| F-PST-3 | Pengelola memulihkan pendaftaran batal jika kuota masih cukup | P1 |
| F-PST-4 | Daftar peserta bisa diunduh sebagai CSV | P1 |

### 7.7 Kategori dan lokasi

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-MST-1 | Admin menambah dan menghapus kategori. Nama yang sama ditolak | P0 |
| F-MST-2 | Admin menambah, mengubah, dan menghapus lokasi | P0 |
| F-MST-3 | Kabupaten/kota mengikuti provinsi yang dipilih (38 provinsi, 514 kabupaten/kota) | P0 |
| F-MST-4 | Titik lokasi dipilih dengan klik peta, geser pin, atau ketik koordinat | P1 |
| F-MST-5 | Koordinat boleh kosong, tetapi harus valid dan berpasangan jika diisi | P1 |

### 7.8 Dashboard dan laporan

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-LAP-1 | Dashboard menampilkan jumlah event, peserta, pendaftaran menunggu, dan pendapatan. Admin juga melihat jumlah pengguna | P1 |
| F-LAP-2 | Laporan per event memuat tiket terkonfirmasi, menunggu, batal, persentase terisi, dan pendapatan | P0 |
| F-LAP-3 | Penyelenggara hanya melihat data event miliknya | P0 |
| F-LAP-4 | Laporan bisa diunduh sebagai CSV | P1 |

### 7.9 Manajemen pengguna

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-USR-1 | Admin membuat akun dengan peran apa pun | P1 |
| F-USR-2 | Admin mengubah peran dan menghapus pengguna | P0 |
| F-USR-3 | Admin tidak bisa mengubah peran atau menghapus akunnya sendiri | P0 |

### 7.10 Tiket QR dan check-in

Pemindaian dilakukan admin dan penyelenggara. Peran petugas (7.11) belum dibuat.

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-TKT-1 | Tiket QR terbit setelah pendaftaran Terkonfirmasi dan bisa dibuka dari Pendaftaran Saya | P0 |
| F-TKT-2 | E-tiket menampilkan QR dan barcode CODE 128 yang sama-sama memuat kode pendaftaran (`EVT-XXXXXX`), tanpa data pribadi | P0 |
| F-TKT-3 | Petugas memindai QR atau barcode dengan kamera perangkat lewat browser | P0 |
| F-TKT-4 | Server menolak QR yang tidak dikenal, dibatalkan, belum lunas, atau milik event lain, disertai alasannya | P0 |
| F-TKT-5 | Setiap QR hanya bisa check-in satu kali, termasuk jika dipindai bersamaan oleh dua petugas | P0 |
| F-TKT-6 | Sistem mencatat waktu check-in dan petugasnya | P1 |
| F-TKT-7 | Petugas bisa mengetik kode tiket jika kamera bermasalah **(asumsi)** | P1 |
| F-TKT-8 | Penyelenggara melihat jumlah dan daftar peserta yang hadir **(asumsi)** | P1 |

### 7.11 Petugas (belum dibuat)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-PTG-1 | Admin membuat akun dengan peran petugas | P0 |
| F-PTG-2 | Penyelenggara menugaskan petugas ke event miliknya **(asumsi)** | P1 |
| F-PTG-3 | Petugas hanya bisa membuka halaman pindai untuk event tugasnya, bukan dashboard atau laporan | P0 |

### 7.12 Pembayaran Midtrans

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-BYR-1 | Pendaftar event berbayar diarahkan ke pembayaran Midtrans | P0 |
| F-BYR-2 | Jumlah tagihan dihitung di server dan disimpan bersama harga saat mendaftar | P0 |
| F-BYR-3 | Midtrans mengirim status pembayaran lewat webhook. Sistem memverifikasi tanda tangan dan jumlahnya sebelum menerbitkan tiket | P0 |
| F-BYR-4 | Webhook yang terkirim lebih dari sekali tidak menggandakan tiket atau pendapatan | P0 |
| F-BYR-5 | Pembayaran gagal atau kedaluwarsa membatalkan pendaftaran dan mengembalikan kuota | P0 |
| F-BYR-6 | Wisatawan bisa melanjutkan pembayaran yang belum selesai dari Pendaftaran Saya **(asumsi)** | P1 |

### 7.13 Gambar event (disimpan di PostgreSQL)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-GBR-1 | Pengelola mengunggah gambar dari form event. Gambar disimpan di tabel `uploaded_images` | P1 |
| F-GBR-2 | Hanya menerima JPG, PNG, atau WebP, maks. 3 MB | P1 |
| F-GBR-3 | Event lama yang memakai URL gambar tetap tampil | P1 |

### 7.14 Login Google (belum dibuat) dan pemulihan password

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-AKN-6 | Pengguna bisa masuk dengan akun Google | P1 |
| F-AKN-7 | Pengguna Google baru menjadi wisatawan. Email yang sudah terdaftar dan terverifikasi Google masuk ke akun yang sama **(asumsi)** | P1 |
| F-AKN-8 | Pengguna meminta tautan pemulihan password lewat email | P1 |
| F-AKN-9 | Tautan hanya bisa dipakai sekali dan berlaku 30 menit | P1 |
| F-AKN-10 | Pesan setelah permintaan selalu sama, sehingga tidak membocorkan email mana yang terdaftar | P1 |

## 8. Aturan bisnis

1. Satu akun hanya punya satu pendaftaran per event.
2. Tiket Menunggu dan Terkonfirmasi sama-sama memakai kuota. Tiket Dibatalkan tidak.
3. Pendapatan = tiket terkonfirmasi × harga saat mendaftar. Pendaftaran lama yang belum menyimpan harga memakai harga event saat ini.
4. Menghapus event ikut menghapus jadwal dan pendaftarannya.
5. Menghapus pengguna ikut menghapus event dan pendaftarannya.
6. Menghapus kategori atau lokasi tidak menghapus event. Kolom terkait di event menjadi kosong.
7. Semua waktu event ditulis dan ditampilkan sebagai WITA.

8. Tiket hanya terbit untuk pendaftaran Terkonfirmasi.
9. Satu pendaftaran punya satu kode e-tiket. Satu kali scan mencatat kehadiran untuk semua tiket di pendaftaran itu.
10. Status lunas hanya berasal dari webhook yang lolos verifikasi, bukan dari halaman yang dibuka pengguna setelah membayar.
11. Pendaftaran yang tiketnya sudah dipakai check-in tidak bisa dibatalkan, kecuali check-in-nya dibatalkan pengelola lebih dulu.

## 9. Kebutuhan nonfungsional

| Aspek | Kebutuhan |
|---|---|
| Keamanan | Password di-hash dengan bcrypt. Sesi memakai JWT di cookie `httpOnly`, dan `secure` di production. Hak akses dicek di server |
| Keamanan (belum dibuat) | Kunci rahasia Midtrans, Google, dan Cloudinary hanya disimpan di environment variable server. Token pemulihan password disimpan dalam bentuk hash. Halaman pindai memakai HTTPS karena kamera browser membutuhkannya |
| Integritas data | Cek kuota dan penyimpanan pendaftaran dilakukan dalam satu statement SQL |
| Kemudahan pakai | Antarmuka berbahasa Indonesia. Isian form tidak hilang saat ditolak, kecuali password. Penghapusan data meminta konfirmasi |
| Responsif | Halaman publik nyaman di lebar sekitar 375 px. Halaman pindai petugas juga dirancang untuk ponsel (belum dibuat) |
| Ekspor | CSV berformat UTF-8 dan aman dari formula injection di Excel |
| Kinerja | Halaman publik tampil dalam 3 detik di koneksi 4G **(asumsi, belum diukur)** |

## 10. Data dan teknologi

| Tabel | Isi | Relasi utama |
|---|---|---|
| `users` | Akun dan peran | Punya banyak event dan pendaftaran |
| `categories` | Kategori event | Punya banyak event |
| `locations` | Tempat, wilayah, koordinat | Punya banyak event |
| `events` | Data event, harga, kapasitas, status | Milik satu penyelenggara |
| `event_schedules` | Sesi rundown | Milik satu event |
| `payments` | Nomor order, jumlah, status, batas waktu, dan waktu bayar | Milik satu pendaftaran |
| `registrations` | Tiket, harga saat mendaftar, kode, status, waktu check-in, pemindai | Menghubungkan pengguna dan event |

**Perubahan data yang dibutuhkan fitur baru (usulan):**

| Tabel | Perubahan |
|---|---|
| `users` | Peran `petugas`, ID akun Google, dan `password_hash` boleh kosong |
| `event_staff` (baru) | Penugasan petugas ke event |
| `tickets` (baru) | Kode QR unik, pendaftaran, waktu check-in, petugas yang memindai |
| `event_staff` (baru) | Penugasan petugas ke event |
| `payments` (baru) | Nomor order, jumlah, status, dan waktu bayar dari Midtrans |
| `registrations` | Harga saat mendaftar |
| `password_resets` (baru) | Hash token, batas waktu, waktu dipakai |

**Arsitektur teknologi:**

| Bagian | Teknologi | Status |
|---|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS 4 | Ada |
| Peta | Leaflet dan tile OpenStreetMap | Ada |
| Backend | Next.js 16, satu aplikasi dengan frontend | Ada |
| Database | PostgreSQL di Neon lewat Drizzle ORM | Ada |
| Autentikasi | Email dan password, JWT di cookie, bcrypt | Ada |
| Login sosial | Google OAuth | Belum dibuat |
| Tiket | QR dan barcode (`bwip-js`), pemindai kamera (`jsqr`, `@zxing/library`) | Ada |
| Pembayaran | Midtrans Snap dan webhook | Ada |
| Gambar | PostgreSQL (`uploaded_images`) | Ada |
| Email | Layanan pengirim email, belum dipilih | Belum dibuat |

Target deploy di Vercel. Data wilayah disimpan di aplikasi, sedangkan peta membutuhkan internet.

## 11. Celah yang diketahui

Temuan berikut berasal dari pembacaan kode, belum diuji langsung.

| # | Temuan | Dampak | Saran |
|---|---|---|---|
| 1 | Aksi pendaftaran event di server hanya mengecek login, bukan peran wisatawan | F-PND-8 hanya dijaga oleh tampilan | Tambahkan cek peran di server |
| 2 | Waktu daftar peserta memakai jam database, tetapi diberi label WITA | Jika database memakai UTC, waktu di tabel dan CSV peserta terlambat 8 jam | Konversi ke WITA saat ditampilkan |
| 3 | Cek kuota satu statement belum mengunci data event | Dua pendaftaran bersamaan masih mungkin melewati kuota | Kunci baris event saat mendaftar |
| 4 | Akun demo dan passwordnya tampil di halaman login | Siapa pun bisa masuk sebagai admin jika data contoh dipakai di situs publik | Sembunyikan di production dan ganti password |
| 5 | Siapa pun bisa mendaftar sebagai penyelenggara dan langsung menerbitkan event | Risiko event palsu | Tambahkan persetujuan admin |
| 6 | Semua waktu berlabel WITA, padahal lokasi mencakup seluruh Indonesia | Jam event di zona WIB dan WIT bisa membingungkan | Simpan zona waktu per lokasi |
| 7 | Pembatalan event tidak mengubah pendaftaran dan tidak memberi tahu peserta | Peserta tidak tahu event batal | Tampilkan status event di Pendaftaran Saya |
| 8 | (Selesai) Mengubah harga event ikut mengubah pendapatan dari pendaftaran lama | – | Harga disimpan saat mendaftar (F-BYR-2) |
| 9 | Daftar event publik dibatasi 60 tanpa halaman berikutnya | Event ke-61 dan seterusnya tidak terlihat tanpa filter | Tambahkan paginasi |

## 12. Rencana pengembangan (usulan)

| Tahap | Isi | Yang perlu disiapkan |
|---|---|---|
| 1 | Perbaiki celah 1 s.d. 4 | – |
| 2 | Peran petugas (tiket QR dan check-in sudah ada) | – |
| 3 | Unggah gambar (selesai) | – |
| 4 | Pembayaran (kode selesai, perlu uji sandbox) | Akun Midtrans, mulai dari mode sandbox |
| 5 | Login Google dan pemulihan password | Kredensial Google OAuth dan layanan email |
| 6 | Susun test case untuk semua fitur, jalankan UAT dan usability testing, lalu tindak lanjuti temuannya | Responden |
| Berikutnya | Celah 5, 6, 7, dan 9, serta ubah sesi rundown | – |

Celah 8 selesai bersama tahap 4.

## 13. Pertanyaan terbuka

1. Apakah akun penyelenggara perlu disetujui admin?
2. Apakah sistem hanya untuk Bali atau seluruh Indonesia? Jawabannya menentukan penanganan zona waktu.
3. Berapa lama batas waktu pembayaran? Sementara ini 60 menit **(asumsi)**.
4. Sampai kapan peserta boleh membatalkan, dan bagaimana pengembalian dananya?
5. Setelah Midtrans aktif, apakah konfirmasi manual oleh penyelenggara tetap diizinkan, misalnya untuk pembayaran tunai? Sementara ini tetap diizinkan, dan tagihan online-nya ditutup.
6. (Terjawab) Satu QR berlaku per pendaftaran.
7. Siapa yang membuat akun petugas, hanya admin atau juga penyelenggara? Deskripsi modul Hak Akses di dokumen tugas juga belum menyebut petugas, sehingga perlu diselaraskan.
