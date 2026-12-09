# Setup Database SEEKA (MySQL / TiDB)

Folder ini berisi skema relasional dan data awal (*seed*) yang dipetakan 1:1 dengan model data di `lib/data/models.dart`.

## 1. Menjalankan Skema & Seed

### TiDB Cloud (Serverless) / TiDB Lokal
Jalankan secara berurutan melalui TiDB SQL Editor atau `mysql` CLI:

```bash
mysql -h <HOST> -P 4000 -u <USER> -p --ssl-mode=VERIFY_IDENTITY < database/schema.sql
mysql -h <HOST> -P 4000 -u <USER> -p --ssl-mode=VERIFY_IDENTITY < database/seed.sql
```

### MySQL 8.0+ Lokal
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

## 2. Arsitektur Koneksi Flutter -> MySQL / TiDB

Aplikasi Flutter (Android, iOS, Web) **tidak** terhubung langsung ke port MySQL/TiDB karena:
1. Kredensial database tidak aman jika disimpan di sisi klien.
2. Flutter Web tidak mendukung koneksi TCP mentah ke port MySQL.

Sebagai gantinya, Flutter berkomunikasi melalui **REST API backend** menggunakan:
- `lib/data/remote/api_config.dart` (`API_BASE_URL`, `USE_REMOTE_DB`)
- `lib/data/remote/api_client.dart` (`ApiClient`)

Contoh menjalankan Flutter dengan konfigurasi API memakai `.env` (salin `.env.example` ke `.env`):
```bash
flutter run --dart-define-from-file=.env
```
Atau langsung lewat `--dart-define`:
```bash
flutter run --dart-define=USE_REMOTE_DB=true --dart-define=API_BASE_URL=http://localhost:3000/api
```

## 3. Menjalankan Backend API (`backend/`)

Backend Node.js + Express sudah disiapkan di folder `backend/` untuk menghubungkan Flutter ke MySQL/TiDB:

```bash
cd backend
npm install
npm start
```

Server akan membaca konfigurasi `DB_*` dari `.env` di root project dan berjalan di `http://localhost:3000/api` (cek `GET /api/health`).

Jika `USE_REMOTE_DB=true` di `.env`, maka `AuthStore`, `ReferensiStore`, dan `LaporanStore` otomatis mengambil dan menyimpan data ke backend API tersebut. Jika `USE_REMOTE_DB=false`, aplikasi tetap memakai `SharedPreferences` lokal seperti semula.
