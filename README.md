# EventWisata — Sistem Informasi Pengelolaan Event Pariwisata

Tugas SIM Pariwisata · Kelompok 2. Aplikasi web untuk mengelola dan mempromosikan event pariwisata
(festival budaya, pameran, konser, upacara adat) lengkap dengan pendaftaran peserta online.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Neon Postgres · Drizzle ORM · login JWT (jose + bcrypt)

## Cara menjalankan

1. **Buat database di [Neon](https://neon.tech)** → buat project → salin *connection string* (pooled).
2. Salin env: `cp .env.example .env.local` lalu isi `DATABASE_URL` dan `AUTH_SECRET` (`openssl rand -base64 32`).
3. Install, buat tabel, dan isi data contoh:
   ```bash
   npm install
   npm run db:setup      # = drizzle-kit push + seed
   npm run dev           # http://localhost:3000
   ```
   (`npm run db:seed -- --force` untuk mereset data contoh.)

### Akun demo (password: `password123`)
| Email | Peran |
|---|---|
| admin@demo.id | Administrator |
| penyelenggara@demo.id / sanggar@demo.id | Penyelenggara |
| wisatawan@demo.id / sarah@demo.id | Wisatawan |

## Deploy ke Vercel
1. Push ke GitHub, lalu *Import Project* di Vercel.
2. Isi Environment Variables: `DATABASE_URL` (Neon) dan `AUTH_SECRET`.
3. Deploy. Jalankan `npm run db:setup` sekali dari laptop (dengan `.env.local` yang menunjuk ke Neon) untuk membuat tabel.

## Pemetaan fitur ke dokumen tugas
| Fitur di dokumen | Implementasi |
|---|---|
| 1. Manajemen Event | `/dashboard/events` (tambah, ubah, hapus, status draf/terbit/batal) |
| 2. Pencarian & Kategori | `/events` — filter nama, kategori, kabupaten/kota, lokasi, rentang tanggal |
| 3. Informasi Detail Event | `/events/[slug]` — deskripsi, rundown, lokasi + peta, harga, kuota, penyelenggara |
| 4. Pendaftaran Online | Form di halaman detail; event gratis langsung terkonfirmasi, berbayar menunggu konfirmasi |
| 5. Manajemen Peserta | `/dashboard/events/[id]/participants` — konfirmasi/batalkan, unduh CSV |
| 5b. E-Tiket & Scan | Wisatawan membuka QR dan barcode di `/my-registrations/[id]`; admin/penyelenggara men-scan di `/dashboard/scan` (kamera atau ketik kode) |
| 6. Jadwal & Lokasi | Rundown per event (`.../schedule`), master lokasi di `/dashboard/locations` (dropdown provinsi → kabupaten/kota, titik peta Leaflet) |
| 7. Promosi Event | Beranda + event unggulan (diatur admin), tombol bagikan WhatsApp/X, meta Open Graph |
| 8. Dashboard & Laporan | `/dashboard` (ringkasan) dan `/dashboard/reports` (+ CSV) |
| 9. Akun & Hak Akses | Peran admin / penyelenggara / wisatawan, kelola pengguna di `/dashboard/users` |

Masyarakat umum bisa melihat semua event tanpa login; login hanya dibutuhkan untuk mendaftar.

## Struktur
```
src/db/schema.ts        skema tabel (users, categories, locations, events, event_schedules, registrations)
src/lib/actions.ts      semua server action (validasi zod + cek hak akses)
src/lib/queries.ts      query baca data
src/lib/auth.ts         sesi JWT, requireRole()
src/app/                halaman publik + /dashboard/*
src/data/wilayah.json   38 provinsi & 514 kabupaten/kota (sumber: wilayah.id)
scripts/seed.ts         data contoh
```

## Catatan
- Kamera untuk scan tiket hanya berfungsi di HTTPS atau `localhost`.
- Setelah mengambil versi ini, jalankan `npm run db:push` sekali untuk menambah status dan kolom check-in serta tabel `uploaded_images` dan `password_reset_tokens`.
- Waktu event disimpan sebagai jam dinding lokasi (WITA) tanpa konversi zona waktu.
- Hak akses dicek di server pada setiap halaman dan action, bukan hanya di menu.
- Pengecekan kuota dilakukan dalam satu statement SQL saat mendaftar.
- Poster event diunggah dari form event dan disimpan di tabel `uploaded_images`. Kalau kosong, tampil gradien.
- Lupa password membutuhkan `APP_URL` dan `SMTP_*` (lihat `.env.example`).
