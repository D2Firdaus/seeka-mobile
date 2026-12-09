import 'package:google_sign_in/google_sign_in.dart';

/// Helper service untuk autentikasi Google Sign-In (OAuth 2.0)
/// menggunakan API `google_sign_in` v7.x.
class AuthService {
  AuthService._();

  static final AuthService instance = AuthService._();

  /// Web Client ID dari Google Cloud Console (OAuth 2.0 Client ID tipe Web).
  /// Wajib diisi di Android jika tidak memakai `google-services.json`.
  /// Bisa juga di-inject lewat `--dart-define=GOOGLE_SERVER_CLIENT_ID=...`.
  static const String _serverClientId = String.fromEnvironment(
    'GOOGLE_SERVER_CLIENT_ID',
    defaultValue:
        '139846038021-5p93fse173lq0q06is3ji9t63h5oan6a.apps.googleusercontent.com',
  );

  bool _initialized = false;

  /// Inisialisasi singleton [GoogleSignIn] tepat satu kali sebelum dipakai.
  Future<void> init() async {
    if (_initialized) return;
    await GoogleSignIn.instance.initialize(
      serverClientId: _serverClientId,
    );
    _initialized = true;
  }

  /// Memulai login interaktif Google Sign-In.
  /// Mengembalikan `null` jika pengguna membatalkan dialog login.
  Future<GoogleSignInAccount?> signInWithGoogle() async {
    await init();
    try {
      return await GoogleSignIn.instance.authenticate();
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) {
        return null;
      }
      rethrow;
    }
  }

  /// Keluar dari sesi Google Sign-In saat ini.
  Future<void> signOut() async {
    await init();
    await GoogleSignIn.instance.signOut();
  }

  /// Memutus akses akun Google dari aplikasi ini.
  Future<void> disconnect() async {
    await init();
    await GoogleSignIn.instance.disconnect();
  }
}
