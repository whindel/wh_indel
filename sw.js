/* Service worker: cho phép mở app khi mất mạng (học offline).
   Chiến lược:
   - App shell (html/css/js/icon): cache-first, cập nhật ngầm.
   - Dữ liệu JSON: network-first, rơi về cache khi offline.
*/
const VERSION = "dntec-dien-v303";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./symbols-base.js",
  "./symbols-devices.js",
  "./symbols-loads.js",
  "./symbols-sld.js",
  "./subject-logos.js",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/banner.jpg",
  "./assets/banner-an-toan.jpg",
  "./assets/banner-tieng-anh.svg",
  "./assets/banner-tin-hoc.svg",
  "./data/curriculum.json",
  "./data/docs.json",
  "./data/bundle.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: "no-cache" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Dữ liệu: ưu tiên mạng để thấy tài liệu mới, offline thì dùng bản cache.
  if (url.pathname.endsWith(".json")) {
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Mọi tài nguyên: ưu tiên mạng (tránh HTTP cache cũ khi test) để luôn thấy bản mới, mất mạng dùng cache.
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
