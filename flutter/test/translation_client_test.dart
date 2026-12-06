// 基础单测：内存缓存 + 查找优先级 + fingerprint 切换

import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/widgets.dart' show AppLifecycleState;
import 'package:laker_translation/laker_translation.dart';

void main() {
  group('TranslationPool', () {
    late MemoryStorage storage;
    late TranslationPool pool;

    setUp(() {
      storage = MemoryStorage();
      pool = TranslationPool(
        senseId: 'test-sense',
        storage: storage,
      );
    });

    test('查找优先级：fingerprint 优先于 common', () async {
      // 添加 common 翻译
      pool.addTranslation('Hello', '你好', toLang: 'zh');
      // 添加 fingerprint 翻译
      pool.addTranslation('Hello', '你好呀', fingerprint: 'user1', toLang: 'zh');

      // 无 fingerprint 查询 → common
      expect(pool.lookup('Hello', toLang: 'zh'), '你好');
      // 指定 fingerprint 查询 → user1
      expect(pool.lookup('Hello', fingerprint: 'user1', toLang: 'zh'), '你好呀');
    });

    test('setFingerprint 切换后 lookup 使用新 fingerprint', () async {
      pool.addTranslation('Hi', '嗨', toLang: 'zh');
      pool.addTranslation('Hi', '嘿', fingerprint: 'user2', toLang: 'zh');

      await pool.setFingerprint('user2');
      expect(pool.lookup('Hi', toLang: 'zh'), '嘿');
    });

    test('clearFingerprint 回退到 common', () async {
      pool.addTranslation('Hi', '嗨', toLang: 'zh');
      pool.addTranslation('Hi', '嘿', fingerprint: 'user2', toLang: 'zh');

      await pool.setFingerprint('user2');
      pool.clearFingerprint();

      expect(pool.lookup('Hi', toLang: 'zh'), '嗨');
    });

    test('未命中返回 null', () {
      expect(pool.lookup('NotExist', toLang: 'zh'), isNull);
    });
  });

  group('TemplateUtils', () {
    test('extractTemplate 提取数字变量', () {
      final result = extractTemplate('There are 123 apples and 45.6 oranges');
      expect(result.isTemplated, true);
      expect(result.srcTemplate, 'There are {var1} apples and {var2} oranges');
      expect(result.variables, ['123', '45.6']);
    });

    test('无数字文本 isTemplated 为 false', () {
      final result = extractTemplate('Hello World');
      expect(result.isTemplated, false);
      expect(result.srcTemplate, 'Hello World');
    });

    test('mergeTemplate 合并变量值', () {
      final merged = mergeTemplate('Hello {name}', {'name': 'World'});
      expect(merged, 'Hello World');
    });
  });

  group('缓存键格式', () {
    test('poolKey 含 senseId（<senseId>_<fp>:<lang>）', () async {
      final spy = _KeySpyStorage();
      final pool = TranslationPool(senseId: 'senseX', storage: spy);
      pool.addTranslation('Hi', '嗨', fingerprint: 'fp1', toLang: 'zh');
      // addTranslation 内部 fire-and-forget 持久化，等待微任务 flush
      await Future<void>.delayed(Duration.zero);
      expect(spy.savedKeys.isNotEmpty, true);
      expect(spy.savedKeys.first, 'senseX_fp1:zh');
    });
  });

  group('移动端前台恢复', () {
    testWidgets('App resumed 触发 preload（存储被读取）', (tester) async {
      final spy = _KeySpyStorage();
      final client = createTranslationClient('senseL', storage: spy);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(spy.loadedKeys, isNotEmpty);
      client.dispose();
    });
  });
}

class _KeySpyStorage implements PersistentStorage {
  final List<String> savedKeys = [];
  final List<String> loadedKeys = [];
  final Map<String, List<CacheEntry>> _store = {};

  @override
  Future<List<CacheEntry>> load(String poolKey) async {
    loadedKeys.add(poolKey);
    return _store[poolKey] ?? [];
  }

  @override
  Future<void> save(String poolKey, List<CacheEntry> entries) async {
    savedKeys.add(poolKey);
    _store[poolKey] = entries;
  }

  @override
  Future<void> clear(String prefix) async {
    _store.removeWhere((k, _) => k.startsWith(prefix));
  }
}
