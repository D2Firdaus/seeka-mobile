import 'package:flutter/material.dart';

import 'app.dart';
import 'data/migrasi.dart';
import 'data/prefs.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Prefs.init();
  await migrasiDataLama();
  runApp(const SeekaApp());
}
