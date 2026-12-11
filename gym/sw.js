// 오프라인용: 앱 파일은 네트워크 먼저(새 버전 반영), 안 되면 캐시
const CACHE = 'gym-v150';
const CORE = ['./', './index.html', './app.css', './app.js', './data.js', './config.js', './coach/coach.js', './coach/moves.js', './coach/follow.js', './sport/data.js', './sport/analyze.js', '../shared/nook-lock.js', './coach/model/male.glb', '../shared/nook-link.js', '../shared/sharecard.js', '../shared/nook-badges.js', '../shared/nook-home.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gym-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin || url.search) return;
  e.respondWith(fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })
    .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
