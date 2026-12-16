/* Offline: rede primeiro (sempre a versão nova quando há internet), cache se falhar. */
const CACHE = "fv-v1"; // prefixo fv-: a origem github.io é dividida com outros projetos
const FILES = ["./", "assets/pixelfx.js", "manifest.webmanifest", "assets/icon-192.png",
  "assets/fonts/press-start-2p-latin-400-normal.woff2",
  ...[400, 600, 800].map(w => `assets/fonts/sora-latin-${w}-normal.woff2`)];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("fv-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const nav = r.mode === "navigate", key = nav ? "./" : r;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return res;
  }).catch(() => caches.match(key).then(m => m || Response.error())));
});
