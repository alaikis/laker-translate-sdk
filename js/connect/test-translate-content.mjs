// 独立测试：验证 SDK translateContent 走 REST、请求体字段与 envelope 解析。
// 无测试框架，直接用 node 运行：node test-translate-content.mjs
import { TranslationClient } from './translation-client.js';

let captured = null;
globalThis.fetch = async (url, init) => {
  captured = { url, init };
  return {
    ok: true,
    status: 200,
    json: async () => ({ code: 0, data: { translation: '<p>你好</p>', detected_type: 'html', stats: { segments: 1, hits: 0, misses: 1 } } }),
  };
};

const stubTransport = (opts) => ({ _baseUrl: opts.baseUrl, _interceptors: opts.interceptors });
const newClient = (opts) => new TranslationClient({
  transport: { _baseUrl: opts.baseUrl, _interceptors: [] },
  createConnectTransport: stubTransport,
  senseId: 's1',
  ...opts,
});

const client = newClient({ baseUrl: 'https://api.example.com/laker', senseId: 's1', token: 'tok-123' });

const out = await client.translateContent('<p>Hello</p>', { toLang: 'zh', contentType: 'html' });

const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };

assert(captured.url === 'https://api.example.com/laker/api/v1/translate/translate', 'URL: ' + captured.url);
const body = JSON.parse(captured.init.body);
assert(body.content === '<p>Hello</p>', 'content field');
assert(body.to_lang === 'zh', 'to_lang field');
assert(body.content_type === 'html', 'content_type field');
assert(captured.init.headers['api-key-token'] === 'tok-123', 'auth header');
assert(out === '<p>你好</p>', 'envelope translation: ' + out);

// restBaseUrl 显式覆盖
const c2 = newClient({ baseUrl: 'https://x/y', restBaseUrl: 'https://rest.example.com/api/v1', senseId: 's1' });
await c2.translateContent('hi', { toLang: 'ja' });
assert(captured.url === 'https://rest.example.com/api/v1/translate/translate', 'override URL: ' + captured.url);
const body2 = JSON.parse(captured.init.body);
assert(!('content_type' in body2), 'no content_type when not provided');
assert(!('api-key-token' in captured.init.headers), 'no auth header without token');

console.log('PASS: translateContent');
