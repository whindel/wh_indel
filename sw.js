/* Service worker của bản web nhiều tệp (share/github). build-web.mjs điền BAN và TEP.
   - Mỗi tệp mang mã nội dung (?v=...) nên bản mới chỉ tải tệp đã đổi; tệp không đổi dùng lại bản đã lưu.
   - Cài ngầm sau khi trang đã mở: lưu đủ mọi tệp để lần sau mở được cả khi mất mạng.
   - Giữ thêm tệp của bản liền trước để trang đang mở dở không bị thiếu phần. */
const BAN = "v341-b56f39bfcb";
const TEP = ["./assets/icon.svg?v=850397d474","./assets/banner.jpg?v=65daad5cd6","./assets/banner-an-toan.jpg?v=4fd80dc273","./assets/banner-tieng-anh.svg?v=4b711adefd","./assets/banner-tin-hoc.svg?v=517e683c4b","./assets/bn/cung-cap.webp?v=01e98a8e99","./assets/bn/dai-cuong.webp?v=8ba748beea","./assets/bn/dien-tu.webp?v=5d7c10ce0f","./assets/bn/dung-cu.webp?v=96aee96105","./assets/bn/hoc-tap.webp?v=ea2f155c4d","./assets/bn/lap-dat.webp?v=79553bc461","./assets/bn/mach-dien.webp?v=00737fd11a","./assets/bn/may-dien.webp?v=a42e65c11d","./assets/bn/nang-luong.webp?v=8e77b5bf94","./assets/bn/plc.webp?v=6a1ba5854f","./assets/bn/so-do.webp?v=dc5d49833f","./assets/bn/thuc-tap.webp?v=58aa51a9c2","./assets/bn/tra-cuu.webp?v=d07fc4311b","./assets/bn/trang-bi.webp?v=7aedbb89d2","./assets/bn/ve-dien.webp?v=e686949c3b","./assets/n/3d46c06557.woff2","./assets/n/b19029c327.woff2","./assets/n/3520080930.woff2","./assets/n/68f81ce3e8.woff2","./assets/n/bb08caf696.woff2","./assets/n/1e4fd26f83.woff2","./assets/n/0de85aa4f6.woff2","./assets/n/89d2b6c228.woff2","./assets/n/7e4c5ca7f0.woff2","./assets/n/a14cd59a25.woff2","./assets/n/02b585d6e1.woff2","./assets/n/61d59c581c.woff2","./assets/n/e3bdcd69de.woff2","./assets/n/0e7b3d0f5f.woff2","./assets/n/cd47f35154.woff2","./assets/n/543205b209.woff2","./assets/n/cb02852c80.woff2","./assets/n/9a728cae5e.woff2","./assets/n/171bf0f11b.woff2","./assets/n/07262452bc.woff2","./assets/n/872a6728a6.woff2","./assets/n/08259a6ae4.woff2","./assets/n/b3407d457c.woff2","./assets/n/18a376e0f0.woff2","./assets/n/29809b908b.woff2","./assets/n/b6d8ba797f.woff2","./assets/n/b8e7addd67.woff2","./assets/n/34213a5c43.woff2","./assets/n/c5cb712d66.woff2","./assets/n/b299136cc5.woff2","./assets/n/cb117eaf14.woff2","./assets/n/2ab2cbdedf.woff2","./assets/n/181ae4cd41.woff2","./styles.css?v=75b93f655d","./symbols-base.js?v=860a13221c","./symbols-devices.js?v=7f3e0812b6","./symbols-loads.js?v=2e5aa589f2","./symbols-sld.js?v=e5ec1845e3","./subject-logos.js?v=853289548d","./ve-kho.js?v=2c202b21f3","./ve-studio.js?v=9c3a3352d5","./thi-thu.js?v=9c7a0b2571","./hom-nay.js?v=743907dbbf","./dung-cu.js?v=25b05480be","./assets/n/fd7643cfc6.webp","./assets/n/e754efecd4.webp","./assets/n/363737c301.webp","./assets/n/d9c9c77938.webp","./assets/n/f626a1fa4a.webp","./assets/n/df83ecec5d.webp","./assets/n/cd755a3583.webp","./assets/n/1947251259.webp","./assets/n/368922cc4f.webp","./assets/n/8bdacb98f6.webp","./assets/n/7e3d7c7bac.webp","./assets/n/4b41e9e3d1.webp","./assets/n/80af6428d0.webp","./assets/n/ccd40e62af.webp","./assets/n/2df4873379.webp","./assets/n/08e853f5d9.webp","./assets/n/57e7bb6bae.webp","./assets/n/c452f8a4f4.webp","./assets/n/d09eedeaaf.webp","./assets/n/d06575a143.webp","./assets/n/84e8557b0c.webp","./assets/n/c2f3008325.webp","./assets/n/11ec93bf2a.webp","./assets/n/e8ad6bf543.webp","./assets/n/fed105c474.webp","./assets/n/f47236b181.webp","./assets/n/cbd0f67d11.webp","./assets/n/585da6ed67.webp","./assets/n/413d74012b.webp","./assets/n/ffa91b3431.webp","./assets/n/16754ad388.webp","./assets/n/aa71e61491.webp","./assets/n/8ce9c42eb9.webp","./assets/n/e3419d569d.webp","./assets/n/ed075f75d5.webp","./assets/n/a9f8fd6505.webp","./assets/n/7899971354.webp","./assets/n/daf25a0db6.webp","./assets/n/a75eff3dc7.webp","./assets/n/20638f64f7.webp","./assets/n/ec3131135a.webp","./assets/n/f5b852f5c0.webp","./assets/n/83e197e692.webp","./assets/n/5a4544be8c.webp","./assets/n/e96e5d2c13.webp","./assets/n/7a0bb66d04.webp","./assets/n/c290a7a7af.webp","./assets/n/ca6c36903a.webp","./assets/n/520075f419.webp","./assets/n/22d16a752f.webp","./dung-cu-anh.js?v=d23babb198","./dung-cu-them.js?v=8ee16fe1f9","./so-do-day.js?v=251bad4445","./so-do-bai.js?v=b6b2002f51","./so-do-noi-dung.js?v=fac33acc9b","./tkb-mau.js?v=52309b951c","./tkb.js?v=f0342a1b80","./lich-am.js?v=97fec05b57","./lich.js?v=a50fdc5165","./tin-hoc-du-lieu.js?v=c9c8f8debb","./tin-hoc.js?v=c8f60f9c2d","./app-nen.js?v=c550cf4046","./app-giao-dien.js?v=a55501a797","./app-trang.js?v=4201e03a33","./app-mon.js?v=fff4cedbbf","./app-bach-khoa.js?v=efcef8408b","./app-bai-tap.js?v=170ec63184","./app.js?v=043eb4b5e6","./manifest.webmanifest?v=17146ce866","./data/curriculum.json?v=19af3276ae","./data/mon/mh5-dn-02.json?v=ca8d4bd70e","./data/mon/mh5-dn-04.json?v=c912007c48","./data/mon/md5-dn-06.json?v=41dfe4758a","./assets/n/75d1fe9c0c.jpg","./assets/n/78b564a8f4.jpg","./assets/n/77ef7bb3b8.jpg","./assets/n/a5a757434c.jpg","./assets/n/abac4ca8db.jpg","./assets/n/6ae62e5f39.jpg","./assets/n/658fcea7fc.jpg","./data/mon/mh6-01.json?v=c908fea114","./data/mon/mh6-02.json?v=31ad162c33"];
const KHO = "dntec-tep", TRANG = "dntec-trang-" + BAN;

const luu = async (kho, url, req) => {
  const res = await fetch(req || url);
  if (!res || res.status !== 200) throw new Error("Không tải được " + url);
  await kho.put(url, res.clone());
  return res;
};

self.addEventListener("install", (e) => e.waitUntil((async () => {
  const trang = await caches.open(TRANG), kho = await caches.open(KHO);
  await luu(trang, "./", new Request("./", { cache: "no-cache" }));
  const co = new Set((await kho.keys()).map((r) => r.url)), cho = TEP.filter((u) => !co.has(new URL(u, self.location).href));
  /* từng tệp một, 4 luồng: đứt giữa chừng thì lần sau tải tiếp phần còn thiếu */
  await Promise.all(Array.from({ length: 4 }, async () => { while (cho.length) await luu(kho, cho.shift()); }));
  await self.skipWaiting();
})()));

/* Bản mới tải xong quá nhanh thì trình duyệt giữ nó ở trạng thái chờ; trang nhắc lại khi đã mở xong (xem cuối app.js). */
self.addEventListener("message", (e) => { if (e.data === "thay-ban") e.waitUntil(self.skipWaiting()); });

self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const kho = await caches.open(KHO), cu = await kho.match("./__tep-truoc"), truoc = cu ? await cu.json() : [];
  const giu = new Set([...TEP, ...(truoc.nay || []), "./__tep-truoc"].map((u) => new URL(u, self.location).href));
  for (const r of await kho.keys()) if (!giu.has(r.url)) await kho.delete(r);
  await kho.put("./__tep-truoc", new Response(JSON.stringify({ nay: TEP })));
  for (const k of await caches.keys()) if (k !== KHO && k !== TRANG) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url), goc = new URL("./", self.location);
  if (url.origin !== goc.origin || !url.pathname.startsWith(goc.pathname)) return;
  if (req.mode === "navigate" && (url.pathname === goc.pathname || url.pathname === goc.pathname + "index.html")) {
    e.respondWith(caches.open(TRANG).then((c) => c.match("./")).then((r) => r || fetch(req)));
    return;
  }
  if (url.searchParams.has("v") || url.pathname.startsWith(goc.pathname + "assets/n/")) {
    e.respondWith(caches.open(KHO).then(async (c) => (await c.match(req.url)) || luu(c, req.url, req)));
  }
});
