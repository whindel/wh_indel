/* Service worker: cho phép mở app khi mất mạng (học offline).
   Chiến lược:
   - App shell (html/css/js/icon): cache-first, cập nhật ngầm.
   - Dữ liệu JSON: network-first, rơi về cache khi offline.
*/
const VERSION = "dntec-dien-v340";
const SHELL = ["./", "./index.html"];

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

  // App shell (html/css/js/icon/ảnh/font): LẤY TỪ CACHE TRƯỚC để mở lại tức thì,
  // đồng thời cập nhật ngầm bản mới (stale-while-revalidate).
  // Trước đây chỗ này ưu tiên mạng cho MỌI tài nguyên nên mỗi lần mở lại là tải
  // lại cả app ~3 MB -> chậm. Bản cũ chỉ bị thay khi bản mới tải xong, mất mạng
  // vẫn chạy bình thường (không màn hình trắng).
  const luu = (res) => {
    if (res && res.status === 200) {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
    }
    return res;
  };
  // Máy đang sửa app (localhost): luôn lấy bản mới nhất, mất kết nối mới dùng bản lưu.
  if (/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) {
    event.respondWith(fetch(req, { cache: "no-cache" }).then(luu).catch(() => caches.match(req)));
    return;
  }
  // Bản nhiều tệp: cả bộ tệp đã lưu cùng lúc khi cài VERSION, không thay lẻ từng tệp để khỏi lẫn cũ với mới.
  if (SHELL.length > 2) {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req).then(luu)));
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
