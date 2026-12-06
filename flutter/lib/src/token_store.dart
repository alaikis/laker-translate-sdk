// Token 持久化（可选 flutter_secure_storage）
// flutter_secure_storage 不可用或读写失败时，降级为内存持有，并仅打印一次警告

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStore {
  final FlutterSecureStorage _storage;
  final String key;

  // 内存回退：secure storage 不可用时持有 token
  String? _memoryToken;
  bool _warned = false;

  TokenStore({
    FlutterSecureStorage? storage,
    this.key = 'laker_translation_token',
  }) : _storage = storage ?? const FlutterSecureStorage();

  void _warnOnce(Object error) {
    if (_warned) return;
    _warned = true;
    // ignore: avoid_print
    print('laker_translation: flutter_secure_storage 不可用（$error），token 将仅在内存中持有');
  }

  Future<String?> load() async {
    try {
      final v = await _storage.read(key: key);
      if (v != null) return v;
    } catch (e) {
      _warnOnce(e);
    }
    return _memoryToken;
  }

  Future<void> save(String token) async {
    _memoryToken = token;
    try {
      await _storage.write(key: key, value: token);
    } catch (e) {
      _warnOnce(e);
    }
  }

  Future<void> clear() async {
    _memoryToken = null;
    try {
      await _storage.delete(key: key);
    } catch (e) {
      _warnOnce(e);
    }
  }
}
