/* v338: đọc thời khóa biểu công khai của trường (không đăng nhập) → tệp JSON theo lớp cho app.
   node lay-tkb.mjs <thư mục ra> [--khoa DIEN] [--lop DN126CD1,DN126CD2]
   Chạy tuần tự, có nghỉ giữa hai lần gọi để không làm nặng máy chủ trường.
   Lớp nào đọc lỗi thì giữ nguyên tệp cũ, không ghi đè bằng dữ liệu rỗng. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TRANG = "https://dncet.phanmemdaotao.edu.vn/thoi-khoa-bieu-lop.html";
const NGHI = 200;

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
  let ck = "", dem = 0;
  const goi = async (body) => {
    for (let lan = 1; ; lan++) {
      try {
        dem++;
        const r = await fetch(TRANG, { method: body ? "POST" : "GET", body, headers: { cookie: ck, "user-agent": "tkb-reader/1.0", ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) }, signal: AbortSignal.timeout(40000) });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const sc = r.headers.getSetCookie().map((c) => c.split(";")[0]); if (sc.length) ck = sc.join("; ");
        const h = await r.text();
        await new Promise((x) => setTimeout(x, NGHI));
        return h;
      } catch (e) { if (lan >= 3) throw e; await new Promise((x) => setTimeout(x, 3000 * lan)); }
    }
  };
  const doi = (h, k, v) => { const f = bieuMau(h), n = chon(h, k).ten; f[n] = v; f.__EVENTTARGET = n; f.__EVENTARGUMENT = ""; return goi(new URLSearchParams(f)); };
  const h0 = await goi(), nam = +chon(h0, "ddlYearID").chon;
  const h1 = await doi(h0, "ddlScienceID", khoaHoc);
  const ds = [], loi = []; let doiMoi = 0;
  for (const k of chon(h1, "ddlCourseID").muc.filter((x) => khoaConHoc(x.v, nam))) {
    const h2 = await doi(h1, "ddlCourseID", k.v);
    for (const l of chon(h2, "ddlClassID").muc.filter((x) => x.v && x.v !== "-1" && (!chi || chi.includes(x.v)))) {
      const tep = path.join(ra, tenTep(l.v) + ".json");
      const cu = fs.existsSync(tep) ? JSON.parse(fs.readFileSync(tep, "utf8")) : null;
      try {
        const f = bieuMau(h2);
        f[chon(h2, "ddlClassID").ten] = l.v;
        const tu = chon(h2, "ddlFromWeek"), den = chon(h2, "ddlToWeek"), so = (s) => s.muc.map((x) => +x.v).filter((x) => x >= 0);
        f[tu.ten] = String(Math.min(...so(tu))); f[den.ten] = String(Math.max(...so(den)));
        f[dec(h2.match(/name="([^"]*btnSearch)"/)[1])] = "Tìm kiếm"; f.__EVENTTARGET = "";
        const kq = docTrang(await goi(new URLSearchParams(f)), nam);
        if (![l.v, l.t].includes(kq.lop)) throw new Error("trang trả về lớp " + kq.lop);
        if (!kq.buoi.length && cu && cu.buoi.length) throw new Error("trang trả về lịch trống, giữ bản cũ");
        kq.lop = l.v; kq.ten = l.t; kq.khoa = k.t;
        const chuoi = JSON.stringify(kq);
        if (!cu || chuoi !== JSON.stringify(Object.assign({}, cu, { doi: undefined }))) { doiMoi++; kq.doi = new Date().toISOString(); fs.writeFileSync(tep, JSON.stringify(kq)); }
        if (kq.buoi.length) ds.push([l.v, l.t, k.t, kq.buoi.length, tenTep(l.v)]);
      } catch (e) {
        loi.push(l.v + ": " + e.message);
        if (cu && cu.buoi.length) ds.push([l.v, cu.ten, k.t, cu.buoi.length, tenTep(l.v)]);
      }
    }
  }
  console.log(`${ds.length} lớp có lịch, ${doiMoi} lớp đổi, ${loi.length} lỗi, ${dem} lượt gọi`);
  loi.slice(0, 10).forEach((x) => console.log("  lỗi", x));
  if (!ds.length || loi.length > ds.length / 2) throw new Error("Quá nhiều lỗi, không ghi mục lục");
  fs.writeFileSync(path.join(ra, "index.json"), JSON.stringify({ luc: new Date().toISOString(), nien: nam + "-" + (nam + 1), hk: +chon(h1, "ddlSemester").chon, khoa: khoaHoc, nguon: TRANG, loi: loi.length, lop: ds }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) chay().catch((e) => { console.error("HỎNG:", e.message); process.exit(1); });
