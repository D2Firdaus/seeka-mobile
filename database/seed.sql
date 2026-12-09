-- Data awal SEEKA (idempoten, aman dijalankan ulang di MySQL & TiDB)
-- Menyamakan seed lokal di lib/core/constants.dart, auth_store.dart, dan laporan_store.dart

USE seeka;

-- Akun default (Admin aktif + user Demo soft-deleted sebagai atribusi laporan demo)
INSERT IGNORE INTO users (id, name, email, password, role, deleted_at) VALUES
  (1, 'Admin', 'admin@gmail.com', '', 'admin', NULL),
  (2, 'Demo', '', '', 'user', CURRENT_TIMESTAMP(3));

-- Kategori default (kSeedKategori)
INSERT IGNORE INTO categories (id, name) VALUES
  (1, 'Dompet'),
  (2, 'Kunci'),
  (3, 'Handphone'),
  (4, 'Tas'),
  (5, 'Dokumen'),
  (6, 'Lainnya');

-- Lokasi default (kSeedLokasi)
INSERT IGNORE INTO locations (id, name) VALUES
  (1, 'Lab Lanjut 1'),
  (2, 'Lab Lanjut 2'),
  (3, 'Perpustakaan'),
  (4, 'Kantin'),
  (5, 'Aula'),
  (6, 'Ruang Dosen'),
  (7, 'Gerbang Utama');

-- Laporan demo awal
INSERT IGNORE INTO items (
  id, user_id, category_id, location_id, type, title, description, date_event, status, nomor_wa
) VALUES
  ('1', 2, 1, 2, 'ditemukan', 'Dompet kulit hitam', 'Model lipat, ditemukan di dekat halte Dago.', '2026-10-14 00:00:00.000', 'aktif', '6281234567890'),
  ('2', 2, 2, 2, 'kehilangan', 'Kunci Warna Hitam', 'Ada gantungan bola kecil.', '2026-10-15 00:00:00.000', 'aktif', '6281234567891'),
  ('3', 2, 3, 2, 'ditemukan', 'Samsung Galaxy 90 Pro', 'Galaxy Andromeda Aja kalah.', '2026-10-14 00:00:00.000', 'aktif', '6281234567892');
