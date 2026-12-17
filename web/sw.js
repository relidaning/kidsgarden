const cacheName = "kidsgarden-shell-v3";
const shell = ["/", "/style.css", "/app.js", "/account.js", "/materials/english-lessons", "/materials/english-clips", "/materials/math-plans", "/english.js", "/english-voice.flac", "/math-lesson.js", "/manifest.webmanifest",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png", "/icons/favicon.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(path => new Request(path, { cache: "reload" })))));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => (key.startsWith("number-garden-shell-") || key.startsWith("kidsgarden-shell-")) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !shell.includes(url.pathname)) return;
  const fallback = async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(url.pathname) ?? Response.error();
  };
  event.respondWith(fetch(event.request).catch(fallback));
});
