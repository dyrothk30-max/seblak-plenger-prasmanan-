# Seblak Plenger Prasmanan

Aplikasi pemesanan seblak berbasis HTML, CSS, JavaScript, dan Supabase.

## Isi repository
- `index.html` — halaman pelanggan dan panel admin
- `style.css` — desain responsif untuk HP dan desktop
- `app.js` — katalog, checkout, penyimpanan pesanan, login admin
- `config.js` — konfigurasi Supabase dan nomor WhatsApp
- `supabase-setup.sql` — SQL tambahan untuk keamanan dan akun admin
- `assets/favicon.svg` — ikon aplikasi

## 1. Hubungkan Supabase
Buka `config.js`, lalu ganti:
- `PASTE_PROJECT_URL_DI_SINI` dengan Project URL
- `PASTE_PUBLISHABLE_ATAU_ANON_KEY_DI_SINI` dengan Publishable key atau anon public key

Jangan pernah memasukkan `service_role` atau secret key ke frontend.

## 2. Jalankan SQL
Tabel awal `profiles`, `menu_items`, `orders`, dan `toppings` dibuat melalui langkah percakapan. Jalankan `supabase-setup.sql` hanya untuk kebijakan tambahan dan membuat admin, sesuai petunjuk di dalam file.

## 3. GitHub Pages / Vercel
Upload seluruh isi ZIP ke repository GitHub. Untuk Vercel:
1. Import repository.
2. Framework Preset: Other.
3. Build Command: kosongkan.
4. Output Directory: `.`.
5. Deploy.

## 4. Login admin
Buat user melalui Supabase Dashboard → Authentication → Users. Setelah itu jalankan SQL untuk memberi role admin:
```sql
insert into public.profiles (id, full_name, role)
values ('UUID_USER_DARI_AUTH', 'Admin Seblak', 'admin')
on conflict (id) do update set role = 'admin';
```
Login melalui tombol Admin di aplikasi menggunakan email dan password akun tersebut.

## Catatan penting sebelum dipakai publik
Versi awal ini menyimpan pesanan melalui kebijakan insert publik yang dibuat pada tahap setup. Harga di sisi browser masih perlu dipindahkan ke validasi server/Edge Function sebelum digunakan untuk transaksi berbayar. Tambahkan proteksi spam/rate limit dan verifikasi nomor/alamat. WhatsApp hanya dibuka setelah pesanan berhasil tersimpan di database.
