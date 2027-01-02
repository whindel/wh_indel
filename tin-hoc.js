/* v337 — Tin học: hỏi cách làm trong LibreOffice (Writer, Calc, Impress) và Microsoft Office.
   Nội dung: data/tin-hoc/*.txt → tin-hoc-du-lieu.js (tools/dung-tin-hoc.mjs). Tìm kiếm chạy hoàn toàn trên máy.
   Đường dẫn: #/tin-hoc, #/tin-hoc/<mã thao tác>, #/tin-hoc/bai-tap, #/tin-hoc/bai-tap/<mã bài> */
(function () {
  "use strict";
  const G = typeof window !== "undefined" ? window : globalThis;
  const DL = G.TINHOC_DL || { tasks: [], calc: [], bai: [] };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
  const byId = new Map(DL.tasks.map((t) => [t.id, t]));
  const baiById = new Map();
  DL.calc.forEach((c) => baiById.set(c.id, c));
  DL.bai.forEach((b) => baiById.set(b.id, b));

  /* ---------- Tìm kiếm ---------- */
  /* Nhiều cách gọi → một từ chung. Áp cho cả câu hỏi lẫn nội dung. */
  const SYN = `phongbi=phong bi|bao thu|envelope
font=phong chu|font chu|kieu chu|font|phong
cochu=co chu|chu to ra|chu to len|phong to chu|chu nho lai|size chu|kich thuoc chu|kich co chu
dam=in dam|boi dam|to dam|chu dam|bold|dam
nghieng=in nghieng|chu nghieng|italic
gachchan=gach chan|gach duoi|underline
canhle=can le|canh le|can deu|canh deu|align
cangiua=can giua|canh giua|chinh giua
giandong=gian dong|dan dong|gian cach dong|cach dong|khoang cach dong|line spacing
thutdong=thut dau dong|thut dong|thut le|lui dau dong|lui vao|indent
ngatdong=ngat dong|xuong dong|line break
ngattrang=ngat trang|sang trang moi|qua trang moi|page break
bullet=gach dau dong|cham dau dong|dau dau dong|hoa thi|bullet|bullets
danhso=danh so|numbering
sotrang=so trang|danh so trang|page number
dautrang=dau trang|header|tieu de dau trang
chantrang=chan trang|footer|cuoi trang
chuthich=chu thich|footnote|endnote
mucluc=muc luc|table of contents|toc
chucailon=drop cap|chu to dau doan|chu lon dau doan|chu lon dau bai|chu lon o dau bai|dropcap|chu cai dau|chu cai lon|chu hoa dau doan
chiacot=chia cot|columns|cot bao
chuchim=watermark|chu chim|chu mo|dau chim
wordart=wordart|word art|fontwork|chu nghe thuat|chu uon|chu cong
xoayhinh=xoay hinh|xoay anh|quay hinh|quay anh|lat hinh|lat anh
hinhkhoi=shape|shapes|hinh khoi|hinh ve
anh=hinh anh|picture|image|buc anh|anh|hinh
textbox=text box|textbox|khung chu|hop van ban|hop chu
kyhieu=ky tu dac biet|ky hieu|bieu tuong|symbol|ki hieu|ki tu dac biet
congthuctoan=cong thuc toan|equation|phuong trinh
gopo=gop o|tron o|noi o|merge|merge cells|merge cell
tacho=tach o|chia o|split cell|split cells
tronthu=tron thu|tron van ban|tron danh sach|mail merge|mailing|mailings|mailmerge
sapxep=sap xep|sort|xep thu tu
loc=trich loc|lay ra nhung|chi lay|chi hien|loc du lieu|loc|filter
bieudo=bieu do|do thi|chart
trangtinh=trang tinh|sheet
tuyetdoi=dia chi tuyet doi|tuyet doi|absolute|dau do la|do la|khoa o|co dinh o
dongbang=dong bang|freeze|co dinh dong|co dinh hang|co dinh cot|dong cung
dinhdangdk=dinh dang co dieu kien|conditional formatting
chuyenslide=chuyen slide|chuyen canh|chuyen trang|transition|transitions
hieuung=hieu ung|animation|animations
trinhchieu=trinh chieu|chieu slide|slide show|slideshow|thuyet trinh
masterslide=slide master|master slide|trang mau|slide chu
nen=hinh nen|anh nen|nen|background
vien=duong vien|khung vien|vien|border|ke khung|dong khung
luu=luu bai|luu file|luu tep|luu|save
in=in an|in ra|print|may in
xoa=xoa bo|xoa|huy bo|delete|remove|go bo
chen=chen|them|insert|tao|ve
hang=hang|dong|row
quaylai=quay lai nhu cu|quay lai|hoan tac|undo|tro lai
timthay=thay the|replace|tim va thay
khogiay=kho giay|co giay|page setup|kho a4
letrang=le trang|margin|margins
ngang=nam ngang|xoay ngang|landscape
chepdd=chep dinh dang|sao chep dinh dang|format painter|copy dinh dang
sothutu=danh so thu tu|danh stt|so thu tu|stt
lamtron=lam tron|round
xephang=xep hang|thu hang|rank|dong hang
vlookup=vlookup|do tim|do bang phu
trungbinh=trung binh|binh quan|average
tong=tinh tong|tong cong|tong|sum|cong
dem=dem|count
neu=neu thi|if|neu
loi=bi loi|bao loi|loi|error
matkhau=mat khau|password
lienket=lien ket|hyperlink|link|duong dan
chimuctren=chi so tren|so mu|superscript
chimucduoi=chi so duoi|subscript
lonhon=lon hon|nho hon|lon hon hoac bang|>|<|>=|<=
tudong=tu dong|auto
file=tap tin|tep tin|tep|file
slide=trang chieu|slides|slide|man chieu
ghichu=ghi chu|notes|note
nhac=nhac nen|bai hat|am thanh|audio|nhac|mp3
phim=video|phim|clip|mp4`.split("\n").map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).split("|").map((p) => p.split(" "))]; });
  const PH = new Map();
  SYN.forEach(([k, ps]) => ps.forEach((p) => { const a = PH.get(p[0]) || []; a.push([p, k]); PH.set(p[0], a); }));
  PH.forEach((a) => a.sort((x, y) => y[0].length - x[0].length));
  /* "từ đệm" có dấu và không dấu tách riêng: "ô" (ô tính) phải giữ, "o" gõ không dấu thì bỏ */
  const DEM = "làm sao thế nào cách để như trong tôi em mình muốn cần cho ở là gì có được và thì với vào một các những cái này đó bạn mềm phần giúp hỏi hướng dẫn khi phải bằng làm của lại hay đi xin vui lòng ạ nhỉ vậy à sẽ đang bấm chỗ đâu nào sử dụng dùng muốn nhiều việc thao tác mà bị thấy ơi thầy bài-làm libreoffice office phím nút".split(" ");
  /* từ gõ sai được dò cả trong các cách gọi */
  const TUGOI = new Map(); PH.forEach((a) => a.forEach(([p, k]) => { if (p.length === 1 && p[0].length >= 4) TUGOI.set(p[0], k); }));
  const DEMSET = new Set(DEM), DEMN = new Set(DEM.map(norm).filter((x) => !["o", "bang", "dau", "tu", "la"].includes(x)).concat(["o", "la"]));
  const APPW = { writer: "Writer", word: "Writer", winword: "Writer", calc: "Calc", excel: "Calc", impress: "Impress", powerpoint: "Impress", power: "Impress", pp: "Impress", ppt: "Impress", slide: "Impress" };

  function toks(text, isQuery) {
    const raw = String(text || "").normalize("NFC").toLowerCase().replace(/#{2,}(?=\s|$)/g, "###").replace(/[^\p{L}\p{N}#$%><=\/.¶]+/gu, " ").replace(/(^|\s)[.\/=]+|[.\/=]+(?=\s|$)/g, " ").trim().split(/\s+/).filter(Boolean);
    const n = raw.map(norm), out = [];
    for (let i = 0; i < raw.length; ) {
      const c = PH.get(n[i]);
      const hit = c && c.find(([p]) => p.every((w, j) => n[i + j] === w));
      if (hit && !(isQuery && hit[0].length === 1 && raw[i] !== n[i] && !okDau(raw[i], hit[1]))) { out.push({ n: hit[1], r: null, app: APPW[n[i]] }); if (!isQuery) for (let j = 0; j < hit[0].length; j++) out.push({ n: n[i + j], r: raw[i + j], con: 1 }); i += hit[0].length; continue; }
      if (isQuery) { const stop = raw[i] !== n[i] ? DEMSET.has(raw[i]) : DEMN.has(n[i]); if (!stop) out.push({ n: n[i], r: raw[i], app: APPW[n[i]] }); }
      else out.push({ n: n[i], r: raw[i] });
      i++;
    }
    return out;
  }
  /* Một chữ có dấu chỉ được quy về từ chung khi đúng dấu (tránh "lóc" → "lọc", "phòng" → "phông") */
  const DUNGDAU = { font: "phông", dam: "đậm", anh: "ảnh hình", loc: "lọc", nen: "nền", vien: "viền", luu: "lưu", xoa: "xóa xoá", chen: "chèn thêm tạo vẽ", hang: "hàng dòng", tong: "tổng cộng", dem: "đếm", neu: "nếu", loi: "lỗi", file: "tệp", nhac: "nhạc" };
  const okDau = (raw, key) => !DUNGDAU[key] || DUNGDAU[key].split(" ").includes(raw);

  /* chữ chỉ vị trí, chữ chung chung: vẫn tính nhưng nhẹ hơn tên thao tác */
  const NHE = new Set("trai phai tren duoi giua dau cuoi ben phia nam ngoai trong bai van ban theo roi toi moi nho lon to cung danh sach loai hien ra vao len xuong lai qua sang".split(" "));
  const FIELD = { t: 6, q: 4.5, g: 1.5, s: 1, w: 1, m: 0.7 };
  const docs = [], df = new Map();
  function addDoc(kind, id, app, f) {
    const d = { kind, id, app, w: new Map(), ph: [], ps: [] };
    for (const k in f) {
      const parts = Array.isArray(f[k]) ? f[k] : [f[k]];
      parts.forEach((p) => {
        const ts = toks(p, false);
        if (k === "t" || k === "q") {
          const g = ts.filter((x) => !x.con), m = new Map();
          d.ph.push(" " + g.map((x) => x.n).join(" ") + " ");
          g.forEach((x) => { if (x.r && (DEMSET.has(x.r) || /^[()]$/.test(x.n))) return; const e = m.get(x.n) || new Set(); e.add(x.r || x.n); m.set(x.n, e); });
          if (m.size) d.ps.push(m);
        }
        ts.forEach((x) => {
          let e = d.w.get(x.n);
          if (!e) d.w.set(x.n, (e = { w: 0, r: new Map() }));
          const f1 = FIELD[k] * (x.con ? 0.5 : 1);
          e.w = Math.max(e.w, f1);
          if (x.r) e.r.set(x.r, Math.max(e.r.get(x.r) || 0, f1));
        });
      });
    }
    d.w.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1));
    docs.push(d);
  }
  DL.tasks.forEach((t) => addDoc("t", t.id, t.app, { t: t.t, q: t.q.split(","), g: t.g + " " + t.app, s: t.s.concat(t.o || []), w: t.w || [], m: t.m || "" }));
  DL.calc.forEach((c) => addDoc("b", c.id, "Calc", { t: "Bài " + c.id + " " + c.t, g: "bài tập thầy giao", s: Object.values(c.c).concat(c.n) }));
  DL.bai.forEach((b) => addDoc("b", b.id, b.app, { t: b.t + " " + b.id, g: "bài tập thầy giao", s: b.d.map((x) => x[0]).concat(b.n) }));
  const vocab = [...df.keys()];
  const idf = (k) => Math.log(1 + docs.length / (1 + (df.get(k) || 0)));

  function near1(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++;
      else if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; } else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }

  /* Trả về { hits: [{kind,id,score}], sure } — hits không rỗng nếu câu hỏi có ít nhất một từ nhận ra được */
  function search(q, app, max) {
    const nq = norm(q);
    const pick = [];
    const m = nq.match(/\bbai\s*(?:tap\s*)?(?:so\s*)?0?(\d{1,2})\s*([ab])?\b/), de = nq.match(/\b24\s*n\s*(2t01|0[1-6])\b/);
    if (de) pick.push("24N" + de[1].toUpperCase());
    else if (m) {
      const n = m[1].padStart(2, "0"), ab = m[2] ? m[2].toUpperCase() : "";
      [...baiById.keys()].forEach((k) => { const r = k.match(/^(\d\d)(?:_\d)?([abcABC])?$/); if (r && r[1] === n && (!ab || (r[2] || "").toUpperCase() === ab)) pick.push(k); });
    }
    let qs = toks(q, true);
    const hint = (qs.find((x) => x.app) || {}).app || "";
    const rest = qs.filter((x) => !x.app || x.n === "slide");
    const appQ = rest.length ? qs.filter((x) => x.app && x.n !== "slide").map((x) => x.n) : [];
    if (rest.length) qs = rest;
    const coDau = qs.concat(rest).some((x) => x.r && x.r !== x.n) || norm(q) !== String(q).toLowerCase();
    const seen = new Set();
    qs = qs.filter((x) => !seen.has(x.n) && seen.add(x.n));
    if (!qs.length && !pick.length) return { hits: [], sure: false };
    const want = qs.map((x, i) => {
      const alts = [[x.n, 1]];
      if (!df.has(x.n)) {
        if (x.n.length >= 2 && i === qs.length - 1) vocab.forEach((v) => { if (v.startsWith(x.n)) alts.push([v, 0.7]); });
        if (alts.length === 1 && x.n.length >= 4) { vocab.forEach((v) => { if (v.length >= 4 && near1(x.n, v)) alts.push([v, 0.7]); }); TUGOI.forEach((k, v) => { if (near1(x.n, v)) alts.push([k, 0.9]); }); }
      }
      const known = alts.filter((a) => df.has(a[0]));
      return { x, alts: known, v: (known.length ? Math.max(...known.map((a) => idf(a[0]))) : 2.4) * (/^[\d.,%]+$/.test(x.n) || x.n.length === 1 ? 0.3 : NHE.has(x.n) ? 0.55 : 1) };
    });
    const total = want.reduce((a, w) => a + w.v, 0) || 1;
    const phrase = " " + qs.map((x) => x.n).join(" ") + " ";
    const hits = [];
    docs.forEach((d) => {
      let s = 0, cov = 0;
      want.forEach((w) => {
        let best = 0;
        w.alts.forEach(([k, f]) => {
          const e = d.w.get(k);
          if (!e) return;
          let ww = e.w;
          if (coDau && w.x.r && k === w.x.n) ww = e.r.has(w.x.r) ? e.r.get(w.x.r) : e.w * 0.25;
          best = Math.max(best, ww * f);
        });
        if (best) { s += best * w.v; cov += w.v * Math.min(1, best / 1.5 + 0.35); }
      });
      if (!s) return;
      const c = Math.min(1, cov / total);
      s *= 0.3 + 0.7 * c * c;
      appQ.forEach((n) => { const e = d.w.get(n); if (e && e.w >= 4) s *= 1.25; });
      /* một cách hỏi khớp trọn hơn hẳn nhiều chữ rải rác trong bài */
      let bestF = 0;
      d.ps.forEach((p) => {
        let hitV = 0;
        want.forEach((w) => { if (w.alts.some(([k]) => p.has(k) && (!coDau || !w.x.r || k !== w.x.n || p.get(k).has(w.x.r)))) hitV += w.v; });
        if (!hitV) return;
        let all = 0; p.forEach((_, k) => { all += idf(k); });
        const R = hitV / total, P = Math.min(1, hitV / all);
        bestF = Math.max(bestF, (2.5 * P * R) / (1.5 * P + R));
      });
      s *= 0.6 + 1.6 * bestF;
      if (qs.length > 1 && d.ph.some((p) => p.includes(phrase))) s *= 1.5;
      if (d.ph.some((p) => p === phrase)) s *= 1.45;
      else for (let i = 0; i + 1 < qs.length; i++) if (d.ph.some((p) => p.includes(" " + qs[i].n + " " + qs[i + 1].n + " "))) s *= 1.08;
      if (hint) s *= d.app === hint ? 1.5 : d.app === "Chung" ? 0.95 : 0.5;
      if (app && d.app !== app) s *= d.app === "Chung" ? 0.95 : 0.2;
      if (d.kind === "b") s *= 0.5;
      hits.push({ kind: d.kind, id: d.id, app: d.app, score: s, cov: c });
    });
    hits.sort((a, b) => b.score - a.score);
    const top = pick.map((id) => ({ kind: "b", id, app: "", score: 999, cov: 1 }));
    const out = top.concat(hits.filter((h) => !pick.includes(h.id)));
    const lim = out.length ? (top.length ? (hits[0] ? hits[0].score : 0) : out[0].score) * 0.22 : 0;
    return { hits: out.filter((h, i) => i < 3 || h.score >= lim).slice(0, max || 12), sure: !!out.length && out[0].cov >= 0.55 };
  }

  /* ---------- Vẽ trang ---------- */
  const APPS = ["Writer", "Calc", "Impress"];
  const APPNOTE = { Writer: "soạn thảo, giống Word", Calc: "bảng tính, giống Excel", Impress: "trình chiếu, giống PowerPoint", Chung: "dùng cho cả ba phần mềm" };
  const BADGE = { Writer: "libreWriter", Calc: "libreCalc", Impress: "libreImpress" };
  const st = { q: "", app: "", open: {} };
  let view = null, ctx = { badge: (_ma) => "" };
  /* {Menu > Mục} thành thẻ đường dẫn, [Nhãn] thành chữ đậm, `gõ` thành ô mã */
  function fmt(s) {
    return String(s).split(/(`[^`]*`)/).map((p) => p[0] === "`" && p.length > 1
      ? `<code class="th-code">${esc(p.slice(1, -1))}</code>`
      : esc(p)
        .replace(/\{([^{}]+)\}/g, (_, m) => `<span class="th-menu">${m.split(" &gt; ").map((x) => `<span>${x}</span>`).join('<i aria-hidden="true">›</i><span class="th-an"> rồi </span>')}</span>`)
        .replace(/\[([^\[\]]+)\]/g, (_, m) => `<b class="th-nhan">${m.replace(/:$/, "")}</b>`)).join("");
  }
  const baiTen = (id) => { const b = baiById.get(id); return !b ? "" : /^\d\d[abAB]?$|^11/.test(id) && b.c ? `Bài ${id}: ${b.t}` : b.t; };
  const baiHref = (id) => "#/tin-hoc/bai-tap/" + (id === "11" ? "11a" : id);
  const cp = (f) => `<button type="button" class="th-copy" data-copy="${esc(f)}" aria-label="Chép công thức ${esc(f)}">Chép</button>`;
  const vi = (f) => f.replace(/(\d)\.(\d)/g, "$1,$2");

  function mau() {
    const R = [["Hàng", "SL", "Giá", "Kho"], ["Sắt", 10, 500, "MH"], ["Kẽm", 20, 300, "CL"], ["Đèn", 5, 900, "MH"], ["Dây", 20, 400, "TD"], ["Gạch", 8, 200, "MH"]];
    return `<div class="th-cuon"><table class="th-tb th-mau"><caption>Bảng mẫu dùng cho các ví dụ</caption><thead><tr><th></th>${["A", "B", "C", "D"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${R.map((r, i) => `<tr><th scope="row">${i + 1}</th>${r.map((c) => `<td${typeof c === "number" ? ' class="so"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function body(t, full) {
    const coMau = (t.e || []).some((e) => /[A-D]\$?\d/.test(e[0]));
    return `<ol class="th-buoc">${t.s.map((x) => `<li>${fmt(x)}</li>`).join("")}</ol>
      ${t.e ? `<div class="th-khoi"><h3>Ví dụ</h3>${coMau ? mau() : ""}<ul class="th-vd">${t.e.map((e) => `<li><code class="th-code">${esc(e[0])}</code>${cp(e[0])}<span>ra <b>${esc(e[1])}</b> <small>${esc(e[2])}</small></span></li>`).join("")}</ul></div>` : ""}
      ${t.o ? `<div class="th-khoi"><h3>Cách khác</h3>${t.o.map((x) => `<p>${fmt(x)}</p>`).join("")}</div>` : ""}
      ${t.w ? `<div class="th-khoi th-loi"><h3>Hay vướng ở đây</h3><ul>${t.w.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul></div>` : ""}
      ${t.m ? `<div class="th-khoi"><h3>Trên Microsoft Office</h3><p>${fmt(t.m)}</p></div>` : ""}
      ${t.k ? `<div class="th-khoi"><h3>Phím tắt</h3><p>${fmt(t.k)}</p></div>` : ""}
      ${full && t.b ? `<div class="th-khoi"><h3>Bài tập có dùng</h3><p class="th-links">${t.b.map((id) => `<a href="${baiHref(id)}">${id === "11" ? "Bài 11: Tách mã hàng" : esc(baiTen(id))}</a>`).join("")}</p></div>` : ""}`;
  }
  const row = (h) => {
    if (h.kind === "b") return `<a class="th-row" href="${baiHref(h.id)}"><span><b>${esc(baiTen(h.id))}</b><small>Bài tập</small></span><i aria-hidden="true">›</i></a>`;
    const t = byId.get(h.id);
    return `<a class="th-row" href="#/tin-hoc/${t.id}"><span><b>${esc(t.t)}</b><small>${t.app === "Chung" ? "Cả ba phần mềm" : t.app} · ${esc(t.g)}</small></span><i aria-hidden="true">›</i></a>`;
  };
  const hero = (eyebrow, h1, sub) => `<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(h1)}</h1><p class="sub">${esc(sub)}</p></div></div></section>`;
  const back = (href, txt) => `<a class="th-back" href="${href}"><span aria-hidden="true">‹</span> ${esc(txt)}</a>`;

  const GOIY = ["Đặt tab có dấu chấm dẫn", "Chia 2 cột có đường kẻ giữa", "Số trang kiểu Trang 1/2", "Lọc số lượng lớn hơn 15", "VLOOKUP bị #N/A", "Cho từng dòng hiện lần lượt"];
  function groupsHtml() {
    return ["Chung", ...APPS].filter((a) => !st.app || a === st.app || a === "Chung").map((a) => {
      const list = DL.tasks.filter((t) => t.app === a), gs = [...new Set(list.map((t) => t.g))];
      return `<section class="th-nhom"><h2>${a !== "Chung" ? `<span class="app-badge">${ctx.badge(BADGE[a])}</span>` : ""}<span>${a === "Chung" ? "Chuẩn bị và thao tác chung" : a}<small>${APPNOTE[a]} · ${list.length} thao tác</small></span></h2>
        ${gs.map((g) => { const k = a + "/" + g, l = list.filter((t) => t.g === g); return `<details data-k="${esc(k)}"${st.open[k] ? " open" : ""}><summary>${esc(g)}<small>${l.length}</small></summary><div>${l.map((t) => `<a href="#/tin-hoc/${t.id}">${esc(t.t)}</a>`).join("")}</div></details>`; }).join("")}</section>`;
    }).join("");
  }
  function resultsHtml() {
    const r = search(st.q, st.app, 9);
    if (!r.hits.length) return `<div class="th-ketqua"><p class="th-dan">Chưa nhận ra câu này. Thử nói ngắn hơn, tên thao tác cộng tên đối tượng, ví dụ “gộp ô”, “viền trang”, “lọc hai điều kiện”.</p></div>${groupsHtml()}`;
    const h = r.hits[0];
    let first = "", rest = r.hits;
    if (r.sure && h.kind === "t") {
      const t = byId.get(h.id);
      first = `<article class="th-the"><p class="th-app">${t.app === "Chung" ? "Cả ba phần mềm" : "LibreOffice " + t.app}</p><h2><a href="#/tin-hoc/${t.id}">${esc(t.t)}</a></h2>${body(t, false)}</article>`;
      /* điểm sát nhau: câu hỏi còn mơ hồ, đưa các khả năng khác lên trước bài để khỏi phải cuộn */
      const gan = r.hits.slice(1, 4).filter((x) => x.score >= h.score * 0.5);
      if (gan.length) first = `<div class="th-hoac"><p>Hoặc ý bạn là</p>${gan.map((x) => `<a href="${x.kind === "b" ? baiHref(x.id) : "#/tin-hoc/" + x.id}">${esc(x.kind === "b" ? baiTen(x.id) : (x.app === "Chung" ? "" : x.app + ": ") + byId.get(x.id).t)}</a>`).join("")}</div>` + first;
      rest = r.hits.slice(1).filter((x) => !gan.includes(x));
    }
    return `<div class="th-ketqua">${first || `<p class="th-dan">Không có câu khớp hẳn. Gần nhất là:</p>`}${rest.length ? `${first ? '<h2 class="th-h2">Câu gần giống</h2>' : ""}<div class="th-list">${rest.map(row).join("")}</div>` : ""}</div>`;
  }
  function drawHome() {
    document.title = "Hỏi cách làm · Tin học";
    view.innerHTML = `<div class="th">
      ${hero("Tin học", "Hỏi cách làm", "Gõ việc cần làm, app chỉ mở menu nào, bấm nút nào.")}
      <div class="th-tim"><div class="search-box"><span class="search-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></span>
        <input id="thQ" type="search" inputmode="search" autocomplete="off" spellcheck="false" value="${esc(st.q)}" placeholder="Ví dụ: làm sao chia 2 cột" aria-label="Hỏi cách làm" /></div>
        <div class="th-loc" role="group" aria-label="Chọn phần mềm">${["", ...APPS].map((a) => `<button type="button" data-app="${a}" aria-pressed="${st.app === a}">${a || "Tất cả"}</button>`).join("")}</div></div>
      <div id="thOut" aria-live="polite"></div></div>`;
    const inp = view.querySelector("#thQ"), out = view.querySelector("#thOut");
    const draw = () => {
      st.q = inp.value;
      out.innerHTML = st.q.trim().length >= 2 ? resultsHtml()
        : `<a class="th-row th-baitap" href="#/tin-hoc/bai-tap"><span><b>Bài tập thầy giao, có đáp án</b><small>26 bài Calc, 13 bài Writer, 5 bài Impress tự luyện</small></span><i aria-hidden="true">›</i></a>
          <div class="th-goiy"><p>Thử hỏi</p>${GOIY.map((g) => `<button type="button" data-goi="${esc(g)}">${esc(g)}</button>`).join("")}</div>${groupsHtml()}`;
    };
    let tm = 0;
    inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(draw, 90); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(tm); draw(); inp.blur(); } });
    view.querySelector(".th-loc").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      st.app = b.dataset.app;
      view.querySelectorAll(".th-loc button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      draw();
    });
    out.addEventListener("click", (e) => { const b = e.target.closest("[data-goi]"); if (b) { inp.value = b.dataset.goi; draw(); G.scrollTo({ top: 0 }); } });
    out.addEventListener("toggle", (e) => { if (e.target.dataset && e.target.dataset.k) st.open[e.target.dataset.k] = e.target.open; }, true);
    draw();
  }
  function drawTask(t) {
    document.title = t.t + " · Tin học";
    const near = DL.tasks.filter((x) => x.app === t.app && x.g === t.g && x !== t).slice(0, 6);
    view.innerHTML = `<div class="th">${back("#/tin-hoc", st.q.trim().length >= 2 ? "Kết quả tìm “" + st.q.trim() + "”" : "Hỏi cách làm")}
      <article class="th-the"><p class="th-app">${t.app === "Chung" ? "Cả ba phần mềm" : "LibreOffice " + t.app} · ${esc(t.g)}</p><h1>${esc(t.t)}</h1>${body(t, true)}</article>
      ${near.length ? `<h2 class="th-h2">Cùng nhóm ${esc(t.g)}</h2><div class="th-list">${near.map((x) => row({ kind: "t", id: x.id })).join("")}</div>` : ""}</div>`;
  }
  function drawBaiList() {
    document.title = "Bài tập Tin học";
    const li = (id, ten, sub) => `<a class="th-row" href="${baiHref(id)}"><span><b>${esc(ten)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><i aria-hidden="true">›</i></a>`;
    const nhom = (a) => DL.bai.filter((b) => b.app === a).map((b) => li(b.id, b.t, b.d.length + " việc cần làm")).join("");
    view.innerHTML = `<div class="th">${back("#/tin-hoc", "Hỏi cách làm")}
      ${hero("Tin học", "Bài tập thầy giao", "Bài Calc có công thức và đáp án. Bài Writer có từng việc cần làm.")}
      <div class="th-list">${nhom("Chung")}</div>
      <h2 class="th-h2">Writer</h2><div class="th-list">${nhom("Writer")}</div>
      <h2 class="th-h2">Calc</h2><div class="th-list">${DL.calc.map((c) => li(c.id, `Bài ${c.id}: ${c.t}`, "")).join("")}</div>
      <h2 class="th-h2">Impress tự luyện</h2><div class="th-list">${nhom("Impress")}</div></div>`;
  }
  const loadTick = (id) => { try { return JSON.parse(localStorage.getItem("whindel_tinhoc_" + id) || "[]"); } catch (_) { return []; } };
  function drawBai(id) {
    const b = baiById.get(id);
    document.title = baiTen(id) + " · Tin học";
    const taskLinks = (ids) => `<div class="th-list">${ids.map((x) => row({ kind: "t", id: x })).join("")}</div>`;
    if (!b.c) {
      const done = loadTick(id);
      view.innerHTML = `<div class="th">${back("#/tin-hoc/bai-tap", "Bài tập")}<article class="th-the"><p class="th-app">${b.app === "Chung" ? "Đi thi" : "LibreOffice " + b.app}</p><h1>${esc(b.t)}</h1><p class="th-src">${esc(b.src)}</p>
        <ul class="th-viec">${b.d.map((d, i) => `<li><label><input type="checkbox" data-i="${i}"${done.includes(i) ? " checked" : ""}><span>${fmt(d[0])}</span></label>${d[1] ? `<a href="#/tin-hoc/${d[1]}">Cách làm<span class="th-an">: ${esc(byId.get(d[1]).t)}</span></a>` : ""}</li>`).join("")}</ul>
        ${b.n.length ? `<div class="th-khoi th-loi"><h3>Lưu ý</h3><ul>${b.n.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul></div>` : ""}</article></div>`;
      view.querySelector(".th-viec").addEventListener("change", () => {
        const on = [...view.querySelectorAll(".th-viec input:checked")].map((x) => +x.dataset.i);
        try { localStorage.setItem("whindel_tinhoc_" + id, JSON.stringify(on)); } catch (_) {}
      });
      return;
    }
    const cols = Object.keys(b.c), isC = (c) => b.calc.includes(c);
    const cotSo = (i) => b.rows.every((r) => !/\p{L}/u.test(String(r[i])));
    const at = DL.calc.indexOf(b), pn = [DL.calc[at - 1], DL.calc[at + 1]];
    let cho = "";
    if (b.cho.length) {
      const P = b.cho.map(([a, v]) => [a.match(/[A-Z]+/)[0], +a.match(/\d+/)[0], v]);
      const cs = [...new Set(P.map((p) => p[0]))].sort(), rs = [...new Set(P.map((p) => p[1]))].sort((x, y) => x - y);
      cho = `<div class="th-khoi"><h3>Ô cho sẵn, bảng phụ</h3><div class="th-cuon"><table class="th-tb"><thead><tr><th></th>${cs.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rs.map((r) => `<tr><th scope="row">${r}</th>${cs.map((c) => { const p = P.find((x) => x[0] === c && x[1] === r); return `<td>${p ? esc(p[2]) : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
    }
    view.innerHTML = `<div class="th">${back("#/tin-hoc/bai-tap", "Bài tập")}<article class="th-the"><p class="th-app">LibreOffice Calc</p><h1>Bài ${esc(b.id)}: ${esc(b.t)}</h1>
      <div class="th-khoi"><h3>Công thức dòng đầu (hàng ${b.first})</h3><p>Gõ vào ô ở hàng ${b.first}, rồi chép xuống hết bảng.</p>
        <ul class="th-ct">${b.calc.map((c) => `<li><span>${esc(b.c[c])} <small>ô ${c}${b.first}</small></span><code class="th-code">${esc(vi(b.f[c]))}</code>${cp(vi(b.f[c]))}</li>`).join("")}</ul></div>
      ${cho}
      ${b.n.length ? `<div class="th-khoi th-loi"><h3>Lưu ý</h3><ul>${b.n.map((x) => `<li>${fmt(x)}</li>`).join("")}</ul></div>` : ""}
      <div class="th-khoi"><h3>Đáp án để đối chiếu</h3><p>Cột đậm là cột phải tính. Cột tên không chép lại ở đây.</p>
        <div class="th-cuon" tabindex="0" role="region" aria-label="Bảng đáp án, vuốt ngang để xem hết"><table class="th-tb"><thead><tr><th scope="col">STT</th>${cols.map((c) => `<th scope="col"${isC(c) ? ' class="tinh"' : ""}>${esc(b.c[c])}<small>${c}</small></th>`).join("")}</tr></thead>
        <tbody>${b.rows.map((r) => `<tr><th scope="row">${r[0]}</th>${cols.map((c, i) => `<td class="${cotSo(i + 1) ? "so" : ""}${isC(c) ? " tinh" : ""}">${esc(r[i + 1])}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
      ${b.x.length ? `<div class="th-khoi"><h3>Dòng tổng kết, bảng thống kê</h3><div class="th-cuon"><table class="th-tb"><thead><tr><th scope="col">Ô</th><th scope="col">Công thức</th><th scope="col">Kết quả</th></tr></thead><tbody>${b.x.map((x) => `<tr><th scope="row">${x[0]}</th><td><code class="th-code">${esc(vi(x[1]))}</code></td><td class="so tinh">${esc(x[2])}</td></tr>`).join("")}</tbody></table></div></div>` : ""}
      ${b.sd ? `<div class="th-khoi"><h3>Sắp xếp</h3><p>Đề: ${esc(b.sd)}.</p><p>Thứ tự STT sau khi xếp: <b class="th-day">${b.sort.join(" · ")}</b></p></div>` : ""}
      ${b.ld ? `<div class="th-khoi"><h3>Trích lọc</h3><p>Đề: ${esc(b.ld)}.</p><p>${b.flt.length ? `Còn ${b.flt.length} dòng, STT: <b class="th-day">${b.flt.join(" · ")}</b>` : "Không có dòng nào thoả."}</p></div>` : ""}</article>
      ${b.r.length ? `<h2 class="th-h2">Thao tác cần biết</h2>${taskLinks(b.r)}` : ""}
      <nav class="th-pn" aria-label="Bài trước, bài sau">${pn[0] ? `<a href="${baiHref(pn[0].id)}">‹ Bài ${pn[0].id}</a>` : "<span></span>"}${pn[1] ? `<a href="${baiHref(pn[1].id)}">Bài ${pn[1].id} ›</a>` : ""}</nav></div>`;
  }
  function render(v, parts, c) {
    view = v; if (c) ctx = Object.assign(ctx, c);
    const a = decodeURIComponent(parts[1] || ""), b = decodeURIComponent(parts[2] || "");
    if (a === "bai-tap" && baiById.has(b)) drawBai(b);
    else if (a === "bai-tap") drawBaiList();
    else if (byId.has(a)) drawTask(byId.get(a));
    else drawHome();
    if (!v.dataset.thCopy) {
      v.dataset.thCopy = "1";
      v.addEventListener("click", (e) => {
        const btn = e.target.closest(".th-copy"); if (!btn) return;
        const ok = () => { btn.textContent = "Đã chép"; setTimeout(() => { btn.textContent = "Chép"; }, 1400); };
        const old = () => { const ta = document.createElement("textarea"); ta.value = btn.dataset.copy; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { if (document.execCommand("copy")) ok(); } catch (_) {} ta.remove(); };
        if (navigator.clipboard && G.isSecureContext) navigator.clipboard.writeText(btn.dataset.copy).then(ok, old); else old();
      });
    }
  }
  /* Thẻ dẫn đặt đầu trang môn Tin học */
  function card() {
    return `<a class="th-row th-baitap" href="#/tin-hoc"><span><b>Hỏi cách làm</b><small>${DL.tasks.length} thao tác Writer, Calc, Impress, chỉ từng bước</small></span><i aria-hidden="true">›</i></a>
      <a class="th-row th-baitap" href="#/tin-hoc/bai-tap"><span><b>Bài tập thầy giao, có đáp án</b><small>26 bài Calc, 13 bài Writer, 5 bài Impress tự luyện</small></span><i aria-hidden="true">›</i></a>`;
  }
  G.TINHOC = { render, search, card, hits: (q, n) => search(q, "", n).hits.map((h) => ({ href: h.kind === "b" ? baiHref(h.id) : "#/tin-hoc/" + h.id, title: h.kind === "b" ? baiTen(h.id) : byId.get(h.id).t, app: h.kind === "b" ? "Bài tập" : h.app })), _task: byId };
})();
