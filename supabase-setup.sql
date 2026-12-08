-- Jalankan setelah tabel awal dan topping berhasil dibuat.
-- Pastikan hanya user tepercaya yang diberi role admin.
-- Ganti UUID di bawah dengan ID user admin dari Authentication > Users.

-- Contoh:
-- insert into public.profiles (id, full_name, role)
-- values ('GANTI_DENGAN_UUID_USER', 'Admin Seblak', 'admin')
-- on conflict (id) do update
-- set full_name = excluded.full_name, role = 'admin';

-- Proteksi dasar: jangan izinkan pelanggan membaca semua pesanan.
-- Kebijakan insert publik yang dibuat sebelumnya tetap dipakai untuk checkout.
-- Admin dapat membaca dan mengubah pesanan melalui kebijakan admin dari setup awal.
