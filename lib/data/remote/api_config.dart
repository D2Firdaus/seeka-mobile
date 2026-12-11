/// Konfigurasi koneksi backend API untuk database MySQL / TiDB.
///
/// Nilai dapat di-override saat build/run menggunakan `--dart-define`:
/// ```bash
/// flutter run --dart-define=USE_REMOTE_DB=true --dart-define=API_BASE_URL=https://api.example.com/api
/// ```
class ApiConfig {
  ApiConfig._();

  /// Aktifkan mode database remote (default `false`: masih memakai Prefs lokal).
  static const bool useRemoteDb = bool.fromEnvironment(
    'USE_REMOTE_DB',
    defaultValue: false,
  );

  /// Base URL REST API yang terhubung ke MySQL / TiDB.
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:3000/api',
  );

  /// Batas waktu tunggu request HTTP (45 detik untuk mengantisipasi cold start server).
  static const Duration timeout = Duration(seconds: 45);
}
