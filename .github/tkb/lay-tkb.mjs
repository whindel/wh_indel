/* v338: đọc thời khóa biểu công khai của trường (không đăng nhập) → tệp JSON theo lớp cho app.
   node lay-tkb.mjs <thư mục ra> [--khoa DIEN] [--lop DN126CD1,DN126CD2]
   v341: buổi học lấy ở trang THEO TUẦN (một lần gọi được cả khoa, đọc tới hết lịch trường đã xếp). Trang THEO LỚP
   có lúc thiếu tuần cuối (buổi thi Vẽ điện tuần 23), nên chỉ dùng để lấy danh sách môn chưa xếp lịch, mỗi lần chạy
   10 lớp xoay vòng vì trang này trả lời chậm (--day-du: đọc hết, khoảng 12 phút).
   Chạy tuần tự, có nghỉ giữa hai lần gọi để không làm nặng máy chủ trường.
   Lớp nào đọc lỗi thì giữ nguyên tệp cũ, không ghi đè bằng dữ liệu rỗng. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TRANG = "https://dncet.phanmemdaotao.edu.vn/thoi-khoa-bieu-lop.html";
export const TRANG_TUAN = "https://dncet.phanmemdaotao.edu.vn/thoi-khoa-bieu-tuan.html";
const NGHI = 200, LOP_CHINH = "DN126CD1";

const dec = (s) => String(s).replace(/&nbsp;/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const gon = (s) => dec(s.replace(/<[^>]+>/g, " ")).normalize("NFC").replace(/\s+/g, " ").trim();
export const tenTep = (l) => l.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9._-]+/g, "-");

function bieuMau(h) {
  const f = {};
  for (const m of h.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const n = m[0].match(/name="([^"]*)"/), v = m[0].match(/value="([^"]*)"/);
    if (n) f[n[1]] = v ? dec(v[1]) : "";
  }
  for (const s of cacChon(h)) f[s.ten] = s.chon;
  return f;
}
function cacChon(h) {
  return [...h.matchAll(/<select[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/g)].map((m) => {
    const o = [...m[2].matchAll(/<option([^>]*)>([^<]*)/g)].map((x) => ({ v: dec((x[1].match(/value="([^"]*)"/) || [, ""])[1]), t: gon(x[2]), c: /selected/.test(x[1]) }));
    return { ten: dec(m[1]), muc: o, chon: ((o.find((x) => x.c) || o[0]) || { v: "" }).v };
  });
}
const chon = (h, duoi) => { const s = cacChon(h).find((x) => x.ten.endsWith(duoi)); if (!s) throw new Error("Trang trường đổi cấu trúc: thiếu ô " + duoi); return s; };

/* Bảng HTML có rowspan/colspan → lưới ô */
export function luoi(html) {
  const ra = [];
  [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].forEach((tr, i) => {
    const hang = (ra[i] = ra[i] || []);
    let j = 0;
    for (const td of tr[1].matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/g)) {
      while (hang[j]) j++;
      const rs = +(td[1].match(/rowspan='?"?(\d+)/) || [, 1])[1], cs = +(td[1].match(/colspan='?"?(\d+)/) || [, 1])[1];
      const o = { html: td[2], i, j, rs };
      for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) (ra[i + a] = ra[i + a] || [])[j + b] = o;
      j += cs;
    }
  });
  return ra;
}

const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const cong = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* Trang ghi giờ kiểu 12 giờ: 01:00 ở tiết chiều là 13:00, 06:00 ở tiết tối là 18:00 */
const gio24 = (s, tiet) => { const [h, m] = s.split(":").map(Number); return String((tiet >= 13 && h < 12) || (tiet >= 7 && h < 7) ? h + 12 : h).padStart(2, "0") + ":" + String(m).padStart(2, "0"); };
const HET = /\((\d*(?:[.,]\d+)?)\s*[th]\)/, THI = /,?\s*\(Thi\)/i, NHOM = /^\*?\s*\((\d)\)\s*/;

/* Một ô có thể chứa nhiều buổi (hai nhóm học hai phòng). Mỗi buổi là:
     Môn / Phòng / Giáo viên [/ 07:30-11:30] (4t) ghi chú          hoặc
     (1) Môn, Phòng, Giáo viên [/ 06:00-09:00] (3h) ghi chú
   Buổi kết thúc ở dòng có "(4t)", "(3h)" hoặc "(Thi)"; "(BÁO NGHỈ)" và "(Dạy bù)" là trạng thái. */
export function docO(html, tiet) {
  const dong = html.split(/<br\s*\/?>/i).map(gon).filter(Boolean), nhom = [];
  let g = [];
  dong.forEach((d) => {
    if (g.length && NHOM.test(d) && NHOM.test(g[0])) { nhom.push(g); g = []; }
    g.push(d);
    if (HET.test(d) || THI.test(d)) { nhom.push(g); g = []; }
  });
  if (g.length) { if (nhom.length && g.length < 3 && !NHOM.test(g[0])) nhom[nhom.length - 1].push(...g); else nhom.push(g); }
  return nhom.map((ds) => {
    const x = {}, ghi = [], than = [];
    let het = false;
    ds.forEach((d) => {
      let s = d;
      if (/\(BÁO NGHỈ\)/i.test(s)) { x.tt = "nghi"; s = s.replace(/\(BÁO NGHỈ\)/i, ""); }
      if (/\(Dạy bù\)/i.test(s)) { x.tt = "bu"; s = s.replace(/\(Dạy bù\)/i, ""); }
      if (THI.test(s)) { x.thi = 1; s = s.replace(THI, ""); }
      if (het) return ghi.push(s);
      const c = s.match(HET);
      if (c) { ghi.push(s.slice(c.index + c[0].length)); s = s.slice(0, c.index); het = true; }
      const t = s.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
      if (t) { x.gio = gio24(t[1], tiet) + "-" + gio24(t[2], tiet); s = s.replace(t[0], ""); }
      s = s.replace(/^[\s,]+|[\s,]+$/g, "");
      if (s || !t) than.push(s);
    });
    const n = (than[0] || "").match(NHOM);
    if (n) than[0] = than[0].slice(n[0].length);
    const phay = n ? than[0].split(/\s*,\s*/) : [], gop = phay.length > 1; // nhóm ghi gộp một dòng
    let [m, p, ...gv] = gop ? phay : than;
    /* Ô không ghi phòng: dòng thứ hai là tên giáo viên ("T.V.Sơn", "C. Phạm…") */
    if (!gv.length && /^(T|C|Th)\.\s*\p{Lu}/u.test(p || "")) { gv = [p]; p = ""; }
    const o = { m: (m || "").replace(/^\*\s*/, "") };
    if (n) o.nh = +n[1];
    if (gop) ghi.push(...than.slice(1));
    if (p) o.p = p;
    const ten = gv.filter(Boolean).join(", "); if (ten) o.gv = ten;
    const k = ghi.map((z) => z.replace(/^[\s,;]+|[\s,;]+$/g, "")).filter(Boolean).join("; "); if (k) o.ghi = k;
    return Object.assign(o, x);
  }).filter((o) => o.m);
}

/* Trường hay tách một buổi thành nhiều ô 1 tiết: nối các ô liền nhau giống hệt, bỏ ô lặp */
export function noi(ds) {
  const ra = [], cuoi = new Map();
  ds.slice().sort((a, b) => (a.d + String(a.t).padStart(2, "0")).localeCompare(b.d + String(b.t).padStart(2, "0"))).forEach((b) => {
    const { t, n, ...con } = b, k = JSON.stringify(con), a = cuoi.get(k);
    if (a && t <= a.t + a.n) a.n = Math.max(a.n, t + n - a.t);
    else { ra.push(b); cuoi.set(k, b); }
  });
  return ra;
}

/* Trang kết quả → { lop, hk, nien, tuan:[[số, ngày đầu]], buoi:[…], chua:[…] } */
export function docTrang(h, nam) {
  const td = gon((h.match(/THỜI KHOÁ BIỂU LỚP([^<]*)/) || [, ""])[1]).match(/^(.*?) _ Học kì (\d) _ Niên học (\d{4}) - (\d{4})$/);
  if (!td) throw new Error("Không thấy tiêu đề thời khóa biểu");
  const nd = (h.match(/lblContent">([\s\S]*?)<\/span>/) || [, ""])[1];
  const kq = { lop: td[1], hk: +td[2], nien: td[3] + "-" + td[4], tuan: [], buoi: [], chua: [] };
  const ch = h.match(/lblNotScheduling">([\s\S]*?)<\/span>/);
  if (ch) kq.chua = ch[1].split(/<br\s*\/?>/i).map((s) => gon(s).replace(/\s*-\s*$/, "")).filter(Boolean);
  if (!/<table/.test(nd)) return kq;
  const L = luoi(nd), dau = L[0], ngay = L[1], y0 = nam || +td[3];
  const cot = [];
  dau.forEach((o, j) => {
    const t = gon(o.html).match(/^Tuần (\d+)$/);
    if (!t) return;
    const d = gon(ngay[j].html).match(/^(\d{2})\/(\d{2})$/);
    if (!d) throw new Error("Không đọc được ngày của tuần " + t[1]);
    const bd = iso(+d[2] >= 7 ? y0 : y0 + 1, +d[2], +d[1]);
    if (new Date(bd + "T00:00:00Z").getUTCDay() !== 1) throw new Error("Ngày đầu tuần " + t[1] + " không phải thứ Hai: " + bd);
    cot[j] = { w: +t[1], bd };
    kq.tuan.push([+t[1], bd]);
  });
  if (!kq.tuan.length) return kq; // lớp chưa có lịch: bảng chỉ có cột thứ, buổi, tiết
  const co = new Set();
  for (let i = 3; i < L.length; i++) {
    const R = L[i]; if (!R) continue;
    const thu = gon(R[0].html), tiet = +gon(R[2].html);
    const lech = /^[2-7]$/.test(thu) ? +thu - 2 : /^(CN|8|1|Chủ nhật)$/i.test(thu) ? 6 : null;
    if (lech === null || !tiet) throw new Error("Không đọc được dòng thứ/tiết: " + thu + "/" + gon(R[2].html));
    cot.forEach((c, j) => {
      const o = R[j]; if (!o || co.has(o)) return; co.add(o);
      docO(o.html, tiet).forEach((x) => kq.buoi.push(Object.assign({ d: cong(c.bd, lech), w: c.w, t: tiet, n: o.rs }, x)));
    });
  }
  kq.buoi = noi(kq.buoi);
  return kq;
}

/* Ô ở trang tuần: mỗi buổi một <div> (ô chỉ có một buổi thì không có div). Thứ tự dòng cố định:
   môn / phòng (có thể để trống) / giáo viên… / giờ (4t) ghi chú. Dòng trống phải giữ chỗ để không lấy nhầm tên giáo viên làm phòng. */
export function docOTuan(html, tiet) {
  const phan = /<div/.test(html) ? [...html.matchAll(/<div[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1]) : [html];
  return phan.map((h) => {
    const x = {}, ghi = [];
    let s = h;
    if (/\(BÁO NGHỈ\)/i.test(s)) { x.tt = "nghi"; s = s.replace(/\(BÁO NGHỈ\)/gi, ""); }
    if (/\(Dạy bù\)/i.test(s)) { x.tt = "bu"; s = s.replace(/\(Dạy bù\)/gi, ""); }
    const dong = s.split(/<br\s*\/?>/i).map(gon), o = { m: dong[0].replace(/^\*\s*/, "") }, n = o.m.match(/^\((?:Nhóm )?(\d+)\)\s*/i);
    if (n) { o.nh = +n[1]; o.m = o.m.slice(n[0].length); }
    const gv = [];
    let het = false;
    dong.slice(1).forEach((d, i) => {
      if (het) return d && ghi.push(d);
      if (THI.test(d)) { x.thi = 1; d = d.replace(THI, ""); het = true; }
      const c = d.match(HET);
      if (c) { ghi.push(d.slice(c.index + c[0].length)); d = d.slice(0, c.index); het = true; }
      const t = d.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
      if (t) { x.gio = gio24(t[1], tiet) + "-" + gio24(t[2], tiet); d = d.replace(t[0], ""); }
      d = d.replace(/^[\s,]+|[\s,]+$/g, "");
      if (d) { if (i === 0) o.p = d; else gv.push(d); }
    });
    if (gv.length) o.gv = gv.join(", ");
    const k = ghi.map((z) => z.replace(/^[\s,;]+|[\s,;]+$/g, "")).filter(Boolean).join("; "); if (k) o.ghi = k;
    return Object.assign(o, x);
  }).filter((o) => o.m);
}
const xep = (ds) => { const k = (b) => [b.d, String(b.t).padStart(2, "0"), b.m, b.nh || 0, b.p || "", b.gv || ""].join("|"); return ds.sort((a, b) => (k(a) < k(b) ? -1 : 1)); };

/* Trang tuần → { w, bd, lop: Map(tên lớp → buổi) }; một trang có mọi lớp của khoa */
export function docTuan(h) {
  const td = gon((h.match(/THỜI KHOÁ BIỂU TUẦN[\s\S]{0,400}?đến ngày/) || [""])[0]).match(/TUẦN (\d+) _ Học kì \d _ Niên học (\d{4}) - \d{4}.*?Từ ngày (\d{2})\/(\d{2})\/(\d{4})/);
  if (!td) throw new Error("Không thấy tiêu đề tuần");
  const kq = { w: +td[1], bd: iso(+td[5], +td[4], +td[3]), lop: new Map() };
  if (new Date(kq.bd + "T00:00:00Z").getUTCDay() !== 1) throw new Error("Ngày đầu tuần " + kq.w + " không phải thứ Hai: " + kq.bd);
  const i = h.indexOf("<table", h.indexOf("THỜI KHOÁ BIỂU TUẦN")), j = h.indexOf("</table>", i);
  if (i < 0 || j < 0) throw new Error("Tuần " + kq.w + " không có bảng");
  const L = luoi(h.slice(i, j)), dau = (L[0] || []).map((o) => gon(o.html)).join("|");
  if (dau !== "Tên lớp|Buổi|Tiết|Thứ 2|Thứ 3|Thứ 4|Thứ 5|Thứ 6|Thứ 7|Chủ nhật") throw new Error("Trang trường đổi cấu trúc bảng tuần: " + dau);
  const co = new Set();
  L.slice(1).forEach((R) => {
    const ten = gon(R[0].html), tiet = +gon(R[2].html);
    if (!ten || !tiet) throw new Error("Không đọc được dòng lớp/tiết: " + ten + "/" + gon(R[2].html));
    if (!kq.lop.has(ten)) kq.lop.set(ten, []);
    for (let c = 3; c < 10; c++) {
      const o = R[c]; if (!o || co.has(o)) continue; co.add(o);
      docOTuan(o.html, tiet).forEach((x) => kq.lop.get(ten).push(Object.assign({ d: cong(kq.bd, c - 3), w: kq.w, t: tiet, n: o.rs }, x)));
    }
  });
  return kq;
}

/* Khóa còn học: năm vào trong 3 năm học gần nhất, bỏ lớp ảo và lớp học lại */
export function khoaConHoc(ma, nam) {
  if (/ao|^HL|lại/i.test(ma)) return false;
  const y = nam % 100, m = ma.match(/^[A-Z]\d(\d{2})\d{2}$/) || ma.match(/^(\d{2})-\d{2}/) || ma.match(/^K(\d{2})/);
  return !!m && +m[1] <= y && +m[1] >= y - 2;
}

async function chay() {
  const ts = process.argv.slice(2), ra = ts[0], co = (k) => { const i = ts.indexOf(k); return i > 0 ? ts[i + 1] : ""; };
  if (!ra) throw new Error("Thiếu thư mục ra");
  const khoaHoc = co("--khoa") || "DIEN", chi = co("--lop") ? co("--lop").split(",") : null;
  fs.mkdirSync(ra, { recursive: true });
  const docTep = (t) => { const p = path.join(ra, t); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
  let dem = 0;
  const phien = (trang) => {
    let ck = "";
    const goi = async (body) => {
      for (let lan = 1; ; lan++) {
        try {
          dem++;
          const r = await fetch(trang, { method: body ? "POST" : "GET", body, headers: { cookie: ck, "user-agent": "tkb-reader/1.0", ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) }, signal: AbortSignal.timeout(40000) });
          if (!r.ok) throw new Error("HTTP " + r.status);
          const sc = r.headers.getSetCookie().map((c) => c.split(";")[0]); if (sc.length) ck = sc.join("; ");
          const h = await r.text();
          await new Promise((x) => setTimeout(x, NGHI));
          return h;
        } catch (e) { if (lan >= 3) throw e; await new Promise((x) => setTimeout(x, 3000 * lan)); }
      }
    };
    return { goi, doi: (h, k, v) => { const f = bieuMau(h), n = chon(h, k).ten; f[n] = v; f.__EVENTTARGET = n; f.__EVENTARGUMENT = ""; return goi(new URLSearchParams(f)); } };
  };
  const tim = (P, h, o) => { const f = bieuMau(h); for (const k in o) f[chon(h, k).ten] = o[k]; f[dec(h.match(/name="([^"]*btnSearch)"/)[1])] = "Tìm kiếm"; f.__EVENTTARGET = ""; return P.goi(new URLSearchParams(f)); };
  const loi = [], phu = []; // phu: lỗi khi đọc môn chưa xếp lịch, không ảnh hưởng buổi học

  /* 1. Mọi tuần trường đã mở, gộp ô chọn tuần của hai học kì */
  const T = phien(TRANG_TUAN), t0 = await T.goi(), nam = +chon(t0, "ddlYearID").chon, hk = +chon(t0, "ddlSemester").chon;
  const trang = {}, cacTuan = new Map();
  for (const k of [hk, hk === 1 ? 2 : 1]) {
    trang[k] = await T.doi(k === hk ? t0 : await T.doi(t0, "ddlSemester", String(k)), "ddlScienceID", khoaHoc);
    chon(trang[k], "ddlWeek").muc.forEach((x) => { const m = x.t.match(/^(\d+) \(/); if (m && !cacTuan.has(+m[1])) cacTuan.set(+m[1], [k, x.v]); });
  }
  if (!cacTuan.size) throw new Error("Trang trường không có tuần nào");
  const tuan = [], theoLop = new Map(), hong = new Set(), homNay = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); let trong = 0;
  for (const [w, [k, v]] of [...cacTuan].sort((a, b) => a[0] - b[0])) {
    try {
      const q = docTuan(await tim(T, trang[k], { ddlWeek: v }));
      if (q.w !== w) throw new Error("trang trả về tuần " + q.w);
      tuan.push([w, q.bd]);
      trong = q.lop.size ? 0 : trong + 1;
      if (trong >= 4 && q.bd > homNay) break; // bốn tuần liền cả khoa không có lịch (nghỉ Tết chỉ hai tuần): trường mới xếp đến đây
      q.lop.forEach((ds, l) => theoLop.set(l, (theoLop.get(l) || []).concat(ds)));
    } catch (e) { hong.add(w); loi.push("tuần " + w + ": " + e.message); if (hong.size > 5) throw new Error("Quá nhiều tuần lỗi, giữ nguyên bản cũ: " + loi[0]); }
  }

  /* 2. Danh sách lớp; môn chưa xếp lịch đọc xoay vòng, lớp lâu chưa đọc thì đọc trước */
  const mucCu = docTep("index.json") || {}, docCu = mucCu.chua && typeof mucCu.chua === "object" ? mucCu.chua : {}, bayGio = new Date().toISOString();
  const P = phien(TRANG), h0 = await P.goi(), goc = {};
  for (const k of [hk, hk === 1 ? 2 : 1]) goc[k] = await P.doi(String(k) === chon(h0, "ddlSemester").chon ? h0 : await P.doi(h0, "ddlSemester", String(k)), "ddlScienceID", khoaHoc);
  const ds = [], cacLop = []; let doiMoi = 0, lech = 0;
  for (const kh of chon(goc[hk], "ddlCourseID").muc.filter((x) => khoaConHoc(x.v, nam))) {
    const h = await P.doi(goc[hk], "ddlCourseID", kh.v);
    chon(h, "ddlClassID").muc.filter((x) => x.v && x.v !== "-1" && (!chi || chi.includes(x.v))).forEach((l) => cacLop.push({ kh, l, h }));
  }
  const coLich = cacLop.filter(({ l }) => theoLop.has(l.t) || theoLop.has(l.v)), luot = new Set(coLich.map((x) => x.l.v).sort((a, b) => ((docCu[a] || "") < (docCu[b] || "") ? -1 : (docCu[a] || "") > (docCu[b] || "") ? 1 : 0)).slice(0, ts.includes("--day-du") ? 1e9 : 10));
  if (coLich.some((x) => x.l.v === LOP_CHINH)) luot.add(LOP_CHINH); // lớp của người học: lần nào cũng đọc
  const trangKhac = new Map(), chuaLuc = {}; // trang khóa của học kì kia: tải một lần cho cả khóa
  {
    for (const { kh, l, h } of cacLop) {
      const docChua = luot.has(l.v);
      chuaLuc[l.v] = docChua ? bayGio : docCu[l.v] || "";
      const cu = docTep(tenTep(l.v) + ".json"), cuOk = cu && cu.nien === nam + "-" + (nam + 1) ? cu : null;
      try {
        let buoi = theoLop.get(l.t) || theoLop.get(l.v) || [];
        if (cuOk && hong.size) buoi = buoi.concat(cuOk.buoi.filter((b) => hong.has(b.w))); // tuần đọc lỗi: giữ buổi cũ
        buoi = xep(noi(buoi)); // trường đảo thứ tự nhóm mỗi lần trả lời: xếp cố định để không báo đổi lịch nhầm
        if (!buoi.length && cuOk && cuOk.buoi.length) throw new Error("trang trả về lịch trống, giữ bản cũ");
        let chua = (cuOk && cuOk.chuaHk) || (cuOk ? { [cuOk.hk]: cuOk.chua } : {});
        if (docChua) {
          try {
            const moi = {};
            const k2 = hk === 1 ? 2 : 1; if (!trangKhac.has(kh.v)) trangKhac.set(kh.v, await P.doi(goc[k2], "ddlCourseID", kh.v));
            const hs = { [hk]: h, [k2]: trangKhac.get(kh.v) };
            for (const k in hs) {
              const so = (s) => s.muc.map((x) => +x.v).filter((x) => x >= 0), tu = so(chon(hs[k], "ddlFromWeek")), den = so(chon(hs[k], "ddlToWeek"));
              const q = docTrang(await tim(P, hs[k], { ddlClassID: l.v, ddlFromWeek: String(Math.min(...tu)), ddlToWeek: String(Math.max(...den)) }), nam);
              if (![l.v, l.t].includes(q.lop)) throw new Error("trang trả về lớp " + q.lop);
              moi[k] = q.chua;
              const thieu = q.buoi.filter((b) => !hong.has(b.w) && !buoi.some((c) => c.d === b.d && c.t < b.t + b.n && b.t < c.t + c.n)); // hai trang ghi chữ khác nhau nên chỉ so ngày và tiết
              if (thieu.length) { lech += thieu.length; console.log(`  lệch ${l.v}: trang lớp có mà trang tuần không có ${thieu.length} buổi, vd`, JSON.stringify(thieu[0])); }
            }
            chua = moi;
          } catch (e) { phu.push(l.v + " (môn chưa xếp): " + e.message); }
        }
        const dau = buoi.length ? buoi[0].w : 0, cuoi = buoi.length ? buoi[buoi.length - 1].w : 0, tuanCu = cuOk ? cuOk.tuan.filter((x) => hong.has(x[0])) : [];
        const kq = { lop: l.v, hk, nien: nam + "-" + (nam + 1), tuan: buoi.length ? tuan.concat(tuanCu).filter((x) => x[0] >= dau && x[0] <= cuoi).sort((a, b) => a[0] - b[0]) : [], buoi, chua: chua[hk] || [], chuaHk: chua, ten: l.t, khoa: kh.t };
        if (!cu || JSON.stringify(kq) !== JSON.stringify(Object.assign({}, cu, { doi: undefined }))) { doiMoi++; kq.doi = new Date().toISOString(); fs.writeFileSync(path.join(ra, tenTep(l.v) + ".json"), JSON.stringify(kq)); }
        if (buoi.length) ds.push([l.v, l.t, kh.t, buoi.length, tenTep(l.v)]);
      } catch (e) {
        loi.push(l.v + ": " + e.message);
        if (cu && cu.buoi.length) ds.push([l.v, cu.ten, kh.t, cu.buoi.length, tenTep(l.v)]);
      }
    }
  }
  console.log(`${tuan.length} tuần (${tuan[0][0]} đến ${tuan[tuan.length - 1][0]}), ${ds.length} lớp có lịch, ${doiMoi} lớp đổi, ${loi.length} lỗi, ${phu.length} lỗi phụ, ${lech} buổi lệch, ${dem} lượt gọi`);
  loi.concat(phu).slice(0, 10).forEach((x) => console.log("  lỗi", x));
  if (!ds.length || loi.length > ds.length / 2) throw new Error("Quá nhiều lỗi, không ghi mục lục");
  fs.writeFileSync(path.join(ra, "index.json"), JSON.stringify({ luc: new Date().toISOString(), nien: nam + "-" + (nam + 1), hk, khoa: khoaHoc, nguon: TRANG_TUAN, loi: loi.length, chua: chuaLuc, lop: ds }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) chay().catch((e) => { console.error("HỎNG:", e.message); process.exit(1); });
