import 'package:flutter/material.dart';

import 'core/theme.dart';
import 'data/auth_store.dart';
import 'data/laporan_store.dart';
import 'data/referensi_store.dart';
import 'data/remote/api_client.dart';
import 'data/remote/api_config.dart';
import 'features/auth/login_screen.dart';
import 'features/shell/main_shell.dart';
import 'shared/app_logo.dart';

class SeekaApp extends StatelessWidget {
  const SeekaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SEEKA',
      debugShowCheckedModeBanner: false,
      theme: seekaTheme,
      home: const _BootstrapGate(),
    );
  }
}

class _BootstrapGate extends StatefulWidget {
  const _BootstrapGate();

  @override
  State<_BootstrapGate> createState() => _BootstrapGateState();
}

class _BootstrapGateState extends State<_BootstrapGate> {
  bool _ready = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _initStores();
  }

  Future<void> _initStores() async {
    setState(() {
      _ready = false;
      _error = null;
    });
    try {
      await AuthStore.instance.init();
      await ReferensiStore.instance.init();
      await LaporanStore.instance.init();
      if (!mounted) return;
      setState(() => _ready = true);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e.message);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = 'Gagal memuat data aplikasi: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_ready) {
      return ListenableBuilder(
        listenable: AuthStore.instance,
        builder: (context, _) {
          return AuthStore.instance.currentUser == null
              ? const LoginScreen()
              : const MainShell();
        },
      );
    }

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const AppLogo(width: 140),
                const SizedBox(height: 24),
                if (_error == null) ...[
                  const CircularProgressIndicator(),
                  if (ApiConfig.useRemoteDb) ...[
                    const SizedBox(height: 16),
                    const Text(
                      'Menghubungkan ke server...',
                      style: TextStyle(color: kTextGray),
                    ),
                  ],
                ] else ...[
                  Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: kTextDark, fontSize: 14),
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(
                    onPressed: _initStores,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Coba Lagi'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
