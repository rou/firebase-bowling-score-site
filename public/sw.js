// Service Worker（research.md の R4）。アプリ本体（HTML・JS・CSS）をキャッシュし、オフラインでも開けるようにする。
// ファイルの一覧とバージョンは、ビルドのときに vite.config.js のプラグインが書き込む。
// Firestore と認証の通信は、別のオリジンなのでキャッシュしない。
const PRECACHE = self.__PRECACHE__;
const VERSION = self.__VERSION__;
const CACHE = `bowling-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bowling-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 画面はどれも index.html 1 つ（ハッシュで切り替える）
  const key = req.mode === 'navigate' ? '/' : url.pathname;
  event.respondWith(
    caches.match(key).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && PRECACHE.includes(key)) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(key, copy));
      }
      return res;
    })),
  );
});
