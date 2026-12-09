import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'api_config.dart';

/// Error yang dikembalikan oleh [ApiClient] saat request gagal.
class ApiException implements Exception {
  final int? statusCode;
  final String message;

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() =>
      statusCode == null ? 'ApiException: $message' : 'ApiException($statusCode): $message';
}

/// Klien HTTP JSON ringan untuk berkomunikasi dengan backend API (MySQL / TiDB).
class ApiClient {
  ApiClient._();

  static final ApiClient instance = ApiClient._();

  final http.Client _client = http.Client();
  String? _authToken;

  /// Set atau hapus token autentikasi Bearer untuk request berikutnya.
  void setAuthToken(String? token) {
    _authToken = token;
  }

  Uri _uri(String path, [Map<String, String>? query]) {
    final base = ApiConfig.baseUrl.endsWith('/')
        ? ApiConfig.baseUrl.substring(0, ApiConfig.baseUrl.length - 1)
        : ApiConfig.baseUrl;
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$base$cleanPath').replace(queryParameters: query);
  }

  Map<String, String> _headers() => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (_authToken != null && _authToken!.isNotEmpty)
          'Authorization': 'Bearer $_authToken',
      };

  Future<dynamic> get(String path, {Map<String, String>? query}) =>
      _send(() => _client.get(_uri(path, query), headers: _headers()));

  Future<dynamic> post(String path, {Object? body}) => _send(
        () => _client.post(
          _uri(path),
          headers: _headers(),
          body: body == null ? null : jsonEncode(body),
        ),
      );

  Future<dynamic> put(String path, {Object? body}) => _send(
        () => _client.put(
          _uri(path),
          headers: _headers(),
          body: body == null ? null : jsonEncode(body),
        ),
      );

  Future<dynamic> patch(String path, {Object? body}) => _send(
        () => _client.patch(
          _uri(path),
          headers: _headers(),
          body: body == null ? null : jsonEncode(body),
        ),
      );

  Future<dynamic> delete(String path) =>
      _send(() => _client.delete(_uri(path), headers: _headers()));

  /// Cek koneksi ke backend API & database.
  Future<bool> healthCheck() async {
    try {
      await get('/health');
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<dynamic> _send(Future<http.Response> Function() request) async {
    try {
      final response = await request().timeout(ApiConfig.timeout);
      final bodyText = response.body.trim();
      final decoded = bodyText.isEmpty ? null : jsonDecode(bodyText);

      if (response.statusCode >= 200 && response.statusCode < 300) {
        return decoded;
      }

      final message = decoded is Map && decoded['message'] != null
          ? decoded['message'].toString()
          : 'Permintaan gagal dengan status ${response.statusCode}';
      throw ApiException(message, statusCode: response.statusCode);
    } on TimeoutException {
      throw const ApiException('Koneksi ke server habis waktu (timeout).');
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException('Gagal terhubung ke server: $e');
    }
  }
}
