// Mapa de Fotos Geolocalizadas — service worker
// Cacheia o aplicativo (shell + Leaflet + mapa E-11 corrigido, ~906 KB) para abrir offline.
// As imagens do mapa (tiles de satélite/ruas) só carregam online.
const CACHE = "mapa-fotos-v22";
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "E-11_PARTE_02-corrigido.kmz",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Tiles do mapa: rede apenas (não encher o aparelho de imagens de satélite)
  if (url.hostname.includes("arcgisonline.com") || url.hostname.includes("tile.openstreetmap.org")) return;
  // Leitor de carimbo (OCR): pesado e sob demanda, nunca entra no cache do app
  if (url.hostname.includes("jsdelivr.net") || url.pathname.includes("tesseract")) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then((hit) => hit || caches.match("index.html"))
      )
  );
});
