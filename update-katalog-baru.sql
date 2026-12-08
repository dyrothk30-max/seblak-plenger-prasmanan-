-- Jalankan sekali di Supabase SQL Editor untuk menyesuaikan katalog baru.
-- Satu menu utama: Seblak Prasmanan. Harga sengaja 0 sampai pemilik menetapkan harga.
UPDATE public.menu_items SET is_available = false;
INSERT INTO public.menu_items (name, description, price, category, is_available)
VALUES ('Seblak Prasmanan', 'Pilih topping sesuai selera; harga mengikuti topping pilihan.', 0, 'Seblak', true)
ON CONFLICT DO NOTHING;

-- Harga topping diset 0 sementara karena daftar harga belum ditetapkan.
UPDATE public.toppings SET price = 0;

-- Minuman dipilih di aplikasi dan ikut tersimpan di kolom orders.items (JSONB).
-- Tidak perlu tabel minuman terpisah untuk versi ini.
