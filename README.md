# Gupay Mitra

Aplikasi manajemen penyewaan kostum berbasis Next.js 14, React 18, Tailwind CSS, dan Supabase.

## Menjalankan aplikasi

1. Simpan file `.env.local` milik proyek yang sudah ada. Jangan pernah membagikan file tersebut.
2. Pastikan variabel berikut tersedia:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Jalankan `npm install`.
4. Jalankan `npm run dev`.
5. Buka `http://localhost:3000` (atau port yang ditampilkan Next.js).

## Area admin yang tersedia

- Ringkasan operasional
- Daftar penyewaan, detail, edit, dan hapus
- Kalender penyewaan
- Inventaris kostum
- Database pelanggan
- Riwayat pembayaran dan ringkasan keuangan
- Laporan transaksi
- Pengaturan dasar sanggar dan denda

## Catatan penting database

Proyek ini telah mengalami pengembangan dari skema penyewaan lama ke struktur transaksi baru. Halaman admin terbaru menggunakan tabel/view seperti `transaksi_penyewaan`, `detail_penyewaan`, `pelanggan`, `pembayaran`, `kostum`, dan `v_ringkasan_transaksi`.

**Jangan menjalankan ulang seluruh `supabase/schema.sql` pada database produksi yang sudah berisi data.** File tersebut memuat skema awal/legacy. Untuk fitur hapus transaksi terbaru, gunakan file `supabase/fungsi-hapus-transaksi.sql` melalui Supabase SQL Editor setelah memastikan fungsi `public.is_admin()` dan tabel `pengembalian` sudah tersedia.

Penghapusan transaksi menolak transaksi yang memiliki riwayat pada tabel `pengembalian`. Data pelanggan tidak ikut dihapus.

## Keamanan

- Jangan unggah `.env.local`, service role key, atau kredensial database.
- Gunakan publishable/anon key pada aplikasi browser.
- Aktifkan dan pertahankan Row Level Security (RLS) di Supabase.
- Jangan reset atau menghapus database untuk memasang pembaruan UI.
