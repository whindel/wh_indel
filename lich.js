/* v335 — Lịch Việt Nam: dương lịch + âm lịch (lich-am.js), ngày lễ, ghi chú/lịch học/lịch thi của người học.
   Thay dải "Tuần này" ở trang chủ (ngày có học vẫn hiện trong lịch, kèm phút tập trung).
   Dữ liệu ghi chú lưu trên máy (localStorage "whindel_lich"); có Xuất/Nhập file để sao lưu. */
(function () {
  "use strict";
  const KEY = "whindel_lich";
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d, m, y) => y + "-" + pad(m) + "-" + pad(d);
  const parse = (s) => { const p = String(s).split("-").map(Number); return { y: p[0], m: p[1], d: p[2] }; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const now = () => { const d = new Date(); return ymd(d.getDate(), d.getMonth() + 1, d.getFullYear()); };
  const A = () => window.AMLICH;
  const jdOf = (s) => { const p = parse(s); return A().jdFromDate(p.d, p.m, p.y); };
  const fromJd = (jd) => { const r = A().jdToDate(jd); return ymd(r[0], r[1], r[2]); };
  const addDays = (s, n) => fromJd(jdOf(s) + n);
  const dim = (m, y) => new Date(y, m, 0).getDate();
  const THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const THU_NGAN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const wd = (s) => { const p = parse(s); return new Date(p.y, p.m - 1, p.d).getDay(); };
  function readJSON(k, def) { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? def : v; } catch (_) { return def; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }

  /* ---------- Ngày lễ ---------- */
  /* off: ngày nghỉ lễ theo Bộ luật Lao động 2019 (Điều 112). Ngày nghỉ liền kề / hoán đổi do Nhà nước công bố từng năm. */
  const SOLAR = {
    "01-01": ["Tết Dương lịch", 1],
    "01-09": ["Ngày truyền thống Học sinh – Sinh viên Việt Nam"],
    "02-03": ["Ngày thành lập Đảng Cộng sản Việt Nam"],
    "02-27": ["Ngày Thầy thuốc Việt Nam"],
    "03-08": ["Ngày Quốc tế Phụ nữ"],
    "03-26": ["Ngày thành lập Đoàn TNCS Hồ Chí Minh"],
    "04-30": ["Ngày Giải phóng miền Nam, thống nhất đất nước", 1],
    "05-01": ["Ngày Quốc tế Lao động", 1],
    "05-19": ["Ngày sinh Chủ tịch Hồ Chí Minh"],
    "06-01": ["Ngày Quốc tế Thiếu nhi"],
    "06-28": ["Ngày Gia đình Việt Nam"],
    "07-27": ["Ngày Thương binh – Liệt sĩ"],
    "08-19": ["Ngày Cách mạng tháng Tám"],
    "09-02": ["Quốc khánh", 1],
    "10-10": ["Ngày Giải phóng Thủ đô"],
    "10-20": ["Ngày Phụ nữ Việt Nam"],
    "11-20": ["Ngày Nhà giáo Việt Nam"],
    "12-21": ["Ngày truyền thống ngành Điện lực Việt Nam"],
    "12-22": ["Ngày thành lập Quân đội nhân dân Việt Nam"],
    "12-24": ["Đêm Giáng sinh"],
  };
  const LUNAR = {
    "1-1": ["Tết Nguyên đán (mùng 1)", 1],
    "1-2": ["Tết Nguyên đán (mùng 2)", 1],
    "1-3": ["Tết Nguyên đán (mùng 3)", 1],
    "1-15": ["Rằm tháng Giêng (Tết Nguyên tiêu)"],
    "3-3": ["Tết Hàn thực"],
    "3-10": ["Giỗ Tổ Hùng Vương", 1],
    "4-15": ["Lễ Phật đản"],
    "5-5": ["Tết Đoan ngọ"],
    "7-15": ["Lễ Vu Lan"],
    "8-15": ["Tết Trung thu"],
    "12-23": ["Ông Công ông Táo"],
  };
  const lunarCache = new Map();
  function lunar(s) {
    if (lunarCache.has(s)) return lunarCache.get(s);
    const p = parse(s);
    const L = A().solar2lunar(p.d, p.m, p.y);
    lunarCache.set(s, L);
    if (lunarCache.size > 3000) lunarCache.clear();
    return L;
  }
  function holidays(s) {
    const out = [];
    const sv = SOLAR[s.slice(5)];
    if (sv) out.push({ t: sv[0], off: !!sv[1], am: false });
    const L = lunar(s);
    if (!L.leap) {
      const lv = LUNAR[L.m + "-" + L.d];
      if (lv) out.push({ t: lv[0], off: !!lv[1], am: true });
      if (L.m === 12 && lunar(addDays(s, 1)).d === 1) out.push({ t: "Giao thừa (30 Tết)", off: false, am: true });
    }
    return out;
  }

  /* ---------- Ghi chú ---------- */
  const KINDS = [
    ["note", "Ghi chú"],
    ["hoc", "Lịch học"],
    ["thi", "Lịch thi / kiểm tra"],
    ["han", "Hạn nộp bài"],
    ["viec", "Việc riêng"],
  ];
  const KIND = Object.fromEntries(KINDS);
  const REPS = [
    ["", "Không lặp"],
    ["w", "Hằng tuần"],
    ["m", "Hằng tháng (dương)"],
    ["y", "Hằng năm (dương)"],
    ["lm", "Hằng tháng (âm) — mùng 1, rằm…"],
    ["ly", "Hằng năm (âm) — giỗ, sinh nhật âm"],
  ];
  const REP = Object.fromEntries(REPS.map(([v, t]) => [v, t.split(" — ")[0]])); // nhãn ngắn khi hiển thị
  function store() {
    const s = readJSON(KEY, null);
    return s && Array.isArray(s.notes) ? s : { v: 1, notes: [] };
  }
  const notes = () => store().notes;
  function saveNotes(list) {
    const ok = writeJSON(KEY, { v: 1, notes: list });
    if (!ok) toast("Không lưu được: bộ nhớ trình duyệt đầy hoặc bị chặn");
    return ok;
  }
  function occurs(n, s) {
    if (s < n.d) return false;
    if (n.until && s > n.until) return false;
    if (!n.rep) return s === n.d;
    const a = parse(n.d), b = parse(s);
    if (n.rep === "w") return (jdOf(s) - jdOf(n.d)) % 7 === 0;
    if (n.rep === "m") return a.d === b.d || (a.d > dim(b.m, b.y) && b.d === dim(b.m, b.y));
    if (n.rep === "y") return a.m === b.m && (a.d === b.d || (a.m === 2 && a.d === 29 && b.d === 28 && dim(2, b.y) === 28));
    const La = lunar(n.d), Lb = lunar(s);
    if (Lb.leap) return false;
    const sameDay = La.d === Lb.d || (La.d === 30 && Lb.d === 29 && lunar(addDays(s, 1)).d === 1);
    if (n.rep === "lm") return sameDay;
    if (n.rep === "ly") return La.m === Lb.m && sameDay;
    return false;
  }
  const notesOn = (s, list) => (list || notes()).filter((n) => occurs(n, s)).sort((x, y) => (x.time || "99").localeCompare(y.time || "99"));
  const isDone = (n, s) => Array.isArray(n.done) && n.done.includes(s);

  /* ---------- Trạng thái trang ---------- */
  let st = { sel: null, y: 0, m: 0, edit: null, q: "" };
  let view = null;
  let toastT = 0;
  function toast(msg) {
    let el = document.getElementById("lichToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "lichToast";
      el.className = "lich-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("is-on"), 2600);
  }
  const ICO = {
    prev: '<path d="m15 6-6 6 6 6"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="m4 16 9-9 4 4-9 9H4zM14 6l3-3 4 4-3 3"/>',
    del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    ul: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    today: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/><circle cx="12" cy="15" r="1.6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;

  function lunarText(L, long) {
    const mName = long ? "tháng " + A().LUNAR_MONTH[L.m] : "/" + L.m;
    if (long) return `Ngày ${L.d} ${mName}${L.leap ? " (nhuận)" : ""} năm ${A().yearName(L.y)}`;
    return L.d + mName + (L.leap ? "N" : "");
  }
  function relDays(s, from) {
    const n = jdOf(s) - jdOf(from);
    if (n === 0) return "Hôm nay";
    if (n === 1) return "Ngày mai";
    if (n === 2) return "Ngày kia";
    if (n > 0) return "Còn " + n + " ngày";
    if (n === -1) return "Hôm qua";
    return Math.abs(n) + " ngày trước";
  }
  const fmtDate = (s) => { const p = parse(s); return `${THU[wd(s)]}, ${pad(p.d)}/${pad(p.m)}/${p.y}`; };

  /* ---------- Lưới tháng ---------- */
  /* Buổi học, buổi thi của lớp trong ngày (tkb.js) */
  const tkb = (s) => (window.TKB ? window.TKB.ngay(s) : []);
  function monthHtml() {
    const t = now();
    const first = ymd(1, st.m, st.y);
    const lead = (wd(first) + 6) % 7; // thứ Hai đầu tuần
    const start = addDays(first, -lead);
    const total = Math.ceil((lead + dim(st.m, st.y)) / 7) * 7;
    const list = notes();
    const days = new Set(readJSON("whindel_days", []));
    const log = readJSON("whindel_focus_log", {});
    let cells = "";
    for (let i = 0; i < total; i++) {
      const s = addDays(start, i);
      const p = parse(s);
      const L = lunar(s);
      const hol = holidays(s);
      const ns = notesOn(s, list);
      const other = p.m !== st.m;
      const studied = days.has(s) || (log[s] && log[s].min > 0);
      const cls = ["lc-cell", other ? "is-other" : "", s === t ? "is-today" : "", s === st.sel ? "is-sel" : "", hol.some((h) => h.off) ? "is-off" : "", hol.length ? "is-hol" : "", wd(s) === 0 ? "is-sun" : ""].filter(Boolean).join(" ");
      const lunarLabel = L.d === 1 ? `${L.d}/${L.m}${L.leap ? "N" : ""}` : String(L.d);
      const tk = tkb(s);
      const kinds = [...new Set(ns.map((n) => n.k).concat(tk.map((b) => (b.thi ? "thi" : "hoc"))))].slice(0, 3);
      const label = `${fmtDate(s)}, âm lịch ${lunarText(L, false)}${hol.length ? ", " + hol.map((h) => h.t).join(", ") : ""}${ns.length ? ", " + ns.length + " ghi chú" : ""}${tk.length ? ", lịch học: " + tk.map((b) => (b.thi ? "thi " : "") + b.m).join(", ") : ""}${studied ? ", có học" : ""}`;
      cells += `<button type="button" class="${cls}" data-day="${s}" aria-label="${esc(label)}" aria-pressed="${s === st.sel}"${s === st.sel ? "" : ' tabindex="-1"'}>
        <span class="lc-d">${p.d}</span><span class="lc-l${L.d === 1 || L.d === 15 ? " is-key" : ""}">${lunarLabel}</span>
        ${hol.length ? `<span class="lc-h">${esc(hol[0].t)}</span>` : ""}
        <span class="lc-dots">${kinds.map((k) => `<i class="k-${k}"></i>`).join("")}${studied ? '<i class="k-studied"></i>' : ""}</span>
      </button>`;
    }
    return `<div class="lc-head" aria-hidden="true">${THU_NGAN.map((d, i) => `<span${i === 6 ? ' class="is-sun"' : ""}>${d}</span>`).join("")}</div>
      <div class="lc-grid" role="group" aria-label="Tháng ${st.m} năm ${st.y}">${cells}</div>`;
  }

  /* ---------- Bảng chi tiết ngày ---------- */
  function noteForm(n) {
    const e = n || { d: st.sel, t: "", k: "note", time: "", rep: "", body: "", until: "" };
    return `<form class="lich-form" id="lichForm" autocomplete="off">
      <input type="hidden" name="nid" value="${esc(e.id || "")}">
      <label class="lf-wide"><span>Nội dung</span><input name="t" required maxlength="120" value="${esc(e.t)}" placeholder="Ví dụ: Thi Tiếng Anh phòng B2.04"></label>
      <label><span>Loại</span><select name="k">${KINDS.map(([v, t]) => `<option value="${v}"${v === e.k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <label><span>Ngày</span><input type="date" name="d" required value="${esc(e.d)}"></label>
      <label><span>Giờ (không bắt buộc)</span><input type="time" name="time" value="${esc(e.time || "")}"></label>
      <label><span>Lặp lại</span><select name="rep">${REPS.map(([v, t]) => `<option value="${v}"${v === (e.rep || "") ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="lf-until"${e.rep ? "" : " hidden"}><span>Lặp đến ngày (không bắt buộc)</span><input type="date" name="until" value="${esc(e.until || "")}"></label>
      <label class="lf-wide"><span>Ghi thêm (không bắt buộc)</span><textarea name="body" rows="2" maxlength="600" placeholder="Phòng thi, tài liệu cần mang, chương cần ôn…">${esc(e.body || "")}</textarea></label>
      <div class="lf-act lf-wide"><button type="submit" class="hn-btn hn-btn-main">${n ? "Lưu thay đổi" : "Thêm vào lịch"}</button>${n ? '<button type="button" class="hn-btn" data-act="cancel">Huỷ</button>' : ""}</div>
    </form>`;
  }
  function dayHtml() {
    const s = st.sel;
    const L = lunar(s);
    const jd = jdOf(s);
    const tk = A().tietKhi(jd);
    const hol = holidays(s);
    const ns = notesOn(s);
    const days = new Set(readJSON("whindel_days", []));
    const log = readJSON("whindel_focus_log", {})[s];
    const studyBits = [];
    if (days.has(s)) studyBits.push("có mở app học");
    if (log && log.min) studyBits.push(log.min + " phút tập trung" + (log.n ? " (" + log.n + " phiên)" : ""));
    const editing = st.edit && notes().find((n) => n.id === st.edit);
    return `<div class="ld-top">
        <div class="ld-big" aria-hidden="true"><b>${parse(s).d}</b><span>${THU_NGAN[(wd(s) + 6) % 7]}</span></div>
        <div class="ld-info">
          <h2>${fmtDate(s)} <small>${relDays(s, now())}</small></h2>
          <p class="ld-lunar">${lunarText(L, true)}</p>
          <p class="ld-cc">Ngày ${A().dayName(jd)} · tháng ${A().monthName(L.m, L.y)} · tiết ${tk.name}${tk.start ? " (bắt đầu hôm nay)" : ""}</p>
        </div>
      </div>
      ${hol.length ? `<ul class="ld-hol">${hol.map((h) => `<li${h.off ? ' class="is-off"' : ""}>${esc(h.t)}${h.am ? " <small>(âm lịch)</small>" : ""}${h.off ? ' <span class="ld-tag">Nghỉ lễ</span>' : ""}</li>`).join("")}</ul>` : ""}
      ${studyBits.length ? `<p class="ld-study"><i class="k-studied" aria-hidden="true"></i>Ngày này: ${studyBits.join(" · ")}</p>` : ""}
      ${window.TKB ? window.TKB.dayHtml(s) : ""}
      <h3 class="ld-h3">Ghi chú &amp; lịch (${ns.length})</h3>
      ${ns.length ? `<ul class="ld-notes">${ns.map((n) => `<li class="ln k-${n.k}${isDone(n, s) ? " is-done" : ""}">
          <label class="ln-check"><input type="checkbox" data-done="${esc(n.id)}"${isDone(n, s) ? " checked" : ""}><span class="sr-only">Đánh dấu xong</span></label>
          <div class="ln-body"><b>${n.time ? `<span class="ln-time">${esc(n.time)}</span> ` : ""}${esc(n.t)}</b>
            <small>${esc(KIND[n.k] || "Ghi chú")}${n.rep ? " · " + esc(REP[n.rep]) : ""}${n.until ? " · đến " + esc(n.until.split("-").reverse().join("/")) : ""}</small>
            ${n.body ? `<p>${esc(n.body)}</p>` : ""}</div>
          <div class="ln-act"><button type="button" class="ln-btn" data-edit="${esc(n.id)}" aria-label="Sửa: ${esc(n.t)}">${svg("edit")}</button><button type="button" class="ln-btn" data-del="${esc(n.id)}" aria-label="Xoá: ${esc(n.t)}">${svg("del")}</button></div>
        </li>`).join("")}</ul>` : `<p class="ld-empty">Chưa có ghi chú cho ngày này.</p>`}
      ${editing ? `<h3 class="ld-h3">Sửa ghi chú</h3>${noteForm(editing)}` : `<details class="ld-add"${ns.length ? "" : " open"}><summary>${svg("plus")}Thêm ghi chú / lịch cho ngày này</summary>${noteForm(null)}</details>`}`;
  }

  /* ---------- Sắp tới ---------- */
  function upcoming(from, n, list) {
    const out = [];
    list = list || notes();
    for (let i = 0; i < n; i++) {
      const s = addDays(from, i);
      holidays(s).forEach((h) => out.push({ s, t: h.t, hol: true, off: h.off }));
      tkb(s).forEach((b) => { if (b.thi) out.push({ s, t: "Thi " + b.m + (b.p ? ", phòng " + b.p : ""), k: "thi", time: b.gio ? b.gio.slice(0, 5) : "", id: "" }); });
      notesOn(s, list).forEach((x) => { if (!isDone(x, s)) out.push({ s, t: x.t, k: x.k, time: x.time, id: x.id }); });
    }
    return out;
  }
  function upcomingHtml() {
    const t = now();
    const up = upcoming(t, 31);
    if (!up.length) return `<p class="ld-empty">30 ngày tới chưa có lịch hay ngày lễ nào.</p>`;
    return `<ul class="lu-list">${up.slice(0, 14).map((u) => `<li><button type="button" class="lu-item${u.hol ? " is-hol" : " k-" + u.k}" data-day="${u.s}">
        <span class="lu-when">${relDays(u.s, t)}<small>${u.s.slice(8)}/${u.s.slice(5, 7)}</small></span>
        <span class="lu-what"><b>${u.time ? esc(u.time) + " · " : ""}${esc(u.t)}</b><small>${u.hol ? (u.off ? "Ngày lễ · nghỉ" : "Ngày lễ / kỷ niệm") : esc(KIND[u.k] || "")}</small></span>
      </button></li>`).join("")}</ul>${up.length > 14 ? `<p class="ld-empty">Còn ${up.length - 14} mục nữa trong 30 ngày tới.</p>` : ""}`;
  }

  /* ---------- Tiện ích ---------- */
  function toolsHtml() {
    const t = now();
    const L = lunar(t);
    return `<div class="lt-grid">
      <section class="lt-box" aria-labelledby="ltDoi"><h3 id="ltDoi">Đổi ngày dương → âm</h3>
        <label><span>Ngày dương lịch</span><input type="date" id="ltSolar" value="${t}"></label>
        <p class="lt-out" id="ltSolarOut" aria-live="polite"></p></section>
      <section class="lt-box" aria-labelledby="ltAm"><h3 id="ltAm">Đổi ngày âm → dương</h3>
        <div class="lt-row">
          <label><span>Ngày</span><input type="number" id="ltLd" min="1" max="30" value="${L.d}" inputmode="numeric"></label>
          <label><span>Tháng</span><input type="number" id="ltLm" min="1" max="12" value="${L.m}" inputmode="numeric"></label>
          <label><span>Năm</span><input type="number" id="ltLy" min="1900" max="2199" value="${L.y}" inputmode="numeric"></label>
        </div>
        <label class="lt-chk"><input type="checkbox" id="ltLeap"> Tháng nhuận</label>
        <p class="lt-out" id="ltLunarOut" aria-live="polite"></p></section>
      <section class="lt-box" aria-labelledby="ltDem"><h3 id="ltDem">Đếm ngày</h3>
        <div class="lt-row">
          <label><span>Từ ngày</span><input type="date" id="ltA" value="${t}"></label>
          <label><span>Đến ngày</span><input type="date" id="ltB" value="${addDays(t, 30)}"></label>
        </div>
        <p class="lt-out" id="ltDiffOut" aria-live="polite"></p>
        <div class="lt-row">
          <label><span>Cộng thêm (ngày)</span><input type="number" id="ltN" value="45" inputmode="numeric"></label>
        </div>
        <p class="lt-out" id="ltAddOut" aria-live="polite"></p></section>
      <section class="lt-box" aria-labelledby="ltBk"><h3 id="ltBk">Tìm &amp; sao lưu ghi chú</h3>
        <label><span>Tìm trong ghi chú</span><input type="search" id="ltQ" placeholder="Ví dụ: thi, PLC, nộp báo cáo" value="${esc(st.q)}"></label>
        <div id="ltQOut" aria-live="polite"></div>
        <p class="lt-note">Ghi chú chỉ lưu trên máy này. Xuất file để cất giữ hoặc chép sang máy khác.</p>
        <div class="lt-row lt-btns">
          <button type="button" class="hn-btn" id="ltExport">${svg("dl")}Xuất file</button>
          <label class="hn-btn lt-import">${svg("ul")}Nhập file<input type="file" id="ltImport" accept="application/json,.json" class="sr-only"></label>
        </div></section>
    </div>`;
  }
  function bindTools() {
    const $ = (id) => view.querySelector("#" + id);
    const showSolar = () => {
      const v = $("ltSolar").value;
      if (!v) return ($("ltSolarOut").textContent = "");
      const L = lunar(v);
      const h = holidays(v);
      $("ltSolarOut").textContent = `${fmtDate(v)} → ${lunarText(L, true)} (ngày ${A().dayName(jdOf(v))})${h.length ? " · " + h.map((x) => x.t).join(", ") : ""}`;
    };
    const showLunar = () => {
      const d = +$("ltLd").value, m = +$("ltLm").value, y = +$("ltLy").value, lp = $("ltLeap").checked;
      if (!(d >= 1 && d <= 30 && m >= 1 && m <= 12 && y >= 1900 && y <= 2199)) return ($("ltLunarOut").textContent = "Nhập ngày 1–30, tháng 1–12, năm 1900–2199.");
      const r = A().lunar2solar(d, m, y, lp);
      if (!r) {
        const lm = A().leapMonthOf(y);
        return ($("ltLunarOut").textContent = lp ? (lm ? `Năm ${y} chỉ nhuận tháng ${lm}.` : `Năm ${y} không có tháng nhuận.`) : `Tháng ${m} âm năm ${y} không có ngày ${d} (tháng thiếu chỉ có 29 ngày).`);
      }
      const s = ymd(r[0], r[1], r[2]);
      $("ltLunarOut").innerHTML = `${esc(fmtDate(s))} · <button type="button" class="lt-link" data-day="${s}">Mở ngày này</button>`;
    };
    const showDiff = () => {
      const a = $("ltA").value, b = $("ltB").value;
      if (!a || !b) return ($("ltDiffOut").textContent = "");
      const n = jdOf(b) - jdOf(a);
      const w = Math.floor(Math.abs(n) / 7), r = Math.abs(n) % 7;
      $("ltDiffOut").textContent = `${n >= 0 ? "Còn" : "Đã qua"} ${Math.abs(n)} ngày${w ? ` (${w} tuần${r ? " " + r + " ngày" : ""})` : ""}.`;
      const k = parseInt($("ltN").value, 10);
      if (!isNaN(k) && Math.abs(k) <= 36500) {
        const s = addDays(a, k);
        $("ltAddOut").textContent = `${k >= 0 ? k + " ngày sau" : -k + " ngày trước"} ngày ${a.split("-").reverse().join("/")} là ${fmtDate(s)} (âm lịch ${lunarText(lunar(s), false)}).`;
      } else $("ltAddOut").textContent = "";
    };
    const showQ = () => {
      st.q = $("ltQ").value.trim();
      const q = st.q.toLowerCase();
      const out = $("ltQOut");
      if (!q) return (out.innerHTML = "");
      const hits = notes().filter((n) => (n.t + " " + (n.body || "")).toLowerCase().includes(q)).sort((x, y) => (x.d < y.d ? 1 : -1)).slice(0, 12);
      out.innerHTML = hits.length
        ? `<ul class="lu-list">${hits.map((n) => `<li><button type="button" class="lu-item k-${n.k}" data-day="${n.d}"><span class="lu-when">${n.d.slice(8)}/${n.d.slice(5, 7)}<small>${n.d.slice(0, 4)}</small></span><span class="lu-what"><b>${esc(n.t)}</b><small>${esc(KIND[n.k] || "")}${n.rep ? " · " + esc(REP[n.rep]) : ""}</small></span></button></li>`).join("")}</ul>`
        : `<p class="ld-empty">Không thấy ghi chú nào có “${esc(st.q)}”.</p>`;
    };
    $("ltSolar").addEventListener("input", showSolar);
    ["ltLd", "ltLm", "ltLy", "ltLeap"].forEach((id) => $(id).addEventListener("input", showLunar));
    ["ltA", "ltB", "ltN"].forEach((id) => $(id).addEventListener("input", showDiff));
    $("ltQ").addEventListener("input", showQ);
    showSolar(); showLunar(); showDiff(); showQ();
    $("ltExport").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify({ app: "wh indel", kind: "lich", at: new Date().toISOString(), notes: notes() }, null, 1)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "lich-ghi-chu-" + now() + ".json";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast("Đã xuất " + notes().length + " ghi chú");
    });
    $("ltImport").addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const data = JSON.parse(rd.result);
          const inc = (Array.isArray(data) ? data : data.notes || []).filter((n) => n && typeof n.t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(n.d));
          const cur = notes();
          const ids = new Set(cur.map((n) => n.id));
          let add = 0;
          inc.forEach((n) => {
            if (ids.has(n.id)) return;
            cur.push({ id: n.id || "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: n.d, t: n.t.slice(0, 120), k: KIND[n.k] ? n.k : "note", time: /^\d{2}:\d{2}$/.test(n.time || "") ? n.time : "", rep: REP[n.rep] != null ? n.rep : "", until: /^\d{4}-\d{2}-\d{2}$/.test(n.until || "") ? n.until : "", body: String(n.body || "").slice(0, 600), done: Array.isArray(n.done) ? n.done.filter((x) => typeof x === "string") : [] });
            add++;
          });
          if (saveNotes(cur)) toast(add ? "Đã nhập thêm " + add + " ghi chú" : "File không có ghi chú mới");
          draw();
        } catch (_) {
          toast("File không đúng định dạng ghi chú lịch");
        }
      };
      rd.readAsText(f);
      ev.target.value = "";
    });
  }

  /* ---------- Vẽ trang ---------- */
  function draw(focusSel) {
    const t = now();
    if (!st.sel) st.sel = t;
    const tp = parse(t);
    const L = lunar(t);
    view.innerHTML = `<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">Hôm nay</p><h1>Lịch</h1><p class="sub">${esc(fmtDate(t))} · âm lịch ${esc(lunarText(L, false))} năm ${esc(A().yearName(L.y))}</p></div></div></section>
      <div class="lich fade">
        <section class="lich-cal" aria-label="Lịch tháng">
          <div class="lc-bar">
            <button type="button" class="lc-nav" data-nav="-1" aria-label="Tháng trước">${svg("prev")}</button>
            <label class="lc-title"><span class="sr-only">Chọn tháng</span><b>Tháng ${st.m}/${st.y}</b><small>${esc(monthLunarSpan())}</small><input type="month" id="lcMonth" value="${st.y}-${pad(st.m)}"></label>
            <button type="button" class="lc-nav" data-nav="1" aria-label="Tháng sau">${svg("next")}</button>
            <button type="button" class="hn-btn lc-today" data-today title="Về hôm nay"${st.y === tp.y && st.m === tp.m && st.sel === t ? " disabled" : ""}>${svg("today")}<span class="lc-tt">Hôm nay</span></button>
          </div>
          ${monthHtml()}
          <p class="lc-legend"><span><i class="k-thi"></i>Thi</span><span><i class="k-han"></i>Hạn nộp</span><span><i class="k-hoc"></i>Học</span><span><i class="k-note"></i>Ghi chú</span><span><i class="k-viec"></i>Việc riêng</span><span><i class="k-studied"></i>Ngày có học</span><span><b class="lg-off">12</b>Nghỉ lễ</span></p>
        </section>
        <section class="lich-day" aria-label="Ngày đang chọn" id="lichDay">${dayHtml()}</section>
        <section class="lich-up" aria-labelledby="luH"><h2 id="luH">Sắp tới · 30 ngày</h2>${upcomingHtml()}</section>
        <section class="lich-tools" aria-labelledby="ltH"><h2 id="ltH">Tiện ích</h2>${toolsHtml()}</section>
        <p class="lich-foot">Âm lịch tính theo giờ Việt Nam (UTC+7) nên có năm lệch lịch Trung Quốc 1 ngày (ví dụ Tết 1985, 2007, 2030). Ngày nghỉ lễ theo Bộ luật Lao động 2019; ngày nghỉ bù, hoán đổi dịp Tết và Quốc khánh theo thông báo hằng năm của Nhà nước và nhà trường.</p>
      </div>`;
    bind();
    bindTools();
    if (focusSel) {
      const b = view.querySelector(".lc-cell.is-sel");
      if (b) b.focus();
    }
  }
  function monthLunarSpan() {
    const a = lunar(ymd(1, st.m, st.y)), b = lunar(ymd(dim(st.m, st.y), st.m, st.y));
    const f = (L) => `${L.d}/${L.m}${L.leap ? "N" : ""}`;
    return `Âm lịch ${f(a)} – ${f(b)}` + (a.y === b.y ? ` · ${A().yearName(a.y)}` : ` · ${A().yearName(a.y)} → ${A().yearName(b.y)}`);
  }
  function go(s, focusSel) {
    const p = parse(s);
    st.sel = s; st.y = p.y; st.m = p.m; st.edit = null;
    if (location.hash !== "#/lich/" + s) history.replaceState(history.state, "", "#/lich/" + s);
    draw(focusSel);
  }
  function selectDay(s) {
    const p = parse(s);
    if (p.y !== st.y || p.m !== st.m) return go(s, true);
    st.sel = s; st.edit = null;
    history.replaceState(history.state, "", "#/lich/" + s);
    view.querySelectorAll(".lc-cell").forEach((b) => {
      const on = b.dataset.day === s;
      b.classList.toggle("is-sel", on);
      b.setAttribute("aria-pressed", on);
      if (on) b.removeAttribute("tabindex"); else b.setAttribute("tabindex", "-1");
    });
    view.querySelector("#lichDay").innerHTML = dayHtml();
    const td = view.querySelector("[data-today]");
    if (td) td.disabled = s === now() && st.m === parse(now()).m && st.y === parse(now()).y;
  }
  function bind() {
    view.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => {
      let m = st.m + Number(b.dataset.nav), y = st.y;
      if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
      const d = Math.min(parse(st.sel).d, dim(m, y));
      go(ymd(d, m, y));
    }));
    view.querySelector("[data-today]").addEventListener("click", () => go(now(), true));
    view.querySelector("#lcMonth").addEventListener("change", (e) => {
      const v = e.target.value;
      if (!/^\d{4}-\d{2}$/.test(v)) return;
      const [y, m] = v.split("-").map(Number);
      go(ymd(Math.min(parse(st.sel).d, dim(m, y)), m, y));
    });
    const grid = view.querySelector(".lc-grid");
    grid.addEventListener("click", (e) => {
      const b = e.target.closest(".lc-cell");
      if (b) selectDay(b.dataset.day);
    });
    grid.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (step == null && e.key !== "Home" && e.key !== "End" && e.key !== "PageUp" && e.key !== "PageDown") return;
      e.preventDefault();
      let s = st.sel;
      if (step != null) s = addDays(s, step);
      else if (e.key === "Home") s = addDays(s, -((wd(s) + 6) % 7));
      else if (e.key === "End") s = addDays(s, 6 - ((wd(s) + 6) % 7));
      else {
        const p = parse(s);
        let m = p.m + (e.key === "PageUp" ? -1 : 1), y = p.y;
        if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
        s = ymd(Math.min(p.d, dim(m, y)), m, y);
      }
      const p = parse(s);
      if (p.y !== st.y || p.m !== st.m) go(s, true);
      else { selectDay(s); const b = grid.querySelector(`[data-day="${s}"]`); if (b) b.focus(); }
    });
    const root = view.querySelector(".lich"); // khung mới mỗi lần vẽ → không chồng sự kiện lên #view dùng chung
    root.addEventListener("click", onViewClick);
    root.addEventListener("change", onViewChange);
    root.addEventListener("submit", onSubmit);
  }
  function onViewClick(e) {
    const day = e.target.closest(".lu-item[data-day], .lt-link[data-day]");
    if (day) { go(day.dataset.day, false); const d = view.querySelector("#lichDay"); if (d) d.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    const ed = e.target.closest("[data-edit]");
    if (ed) { st.edit = ed.dataset.edit; view.querySelector("#lichDay").innerHTML = dayHtml(); const f = view.querySelector("#lichForm input[name=t]"); if (f) f.focus(); return; }
    const del = e.target.closest("[data-del]");
    if (del) {
      const n = notes().find((x) => x.id === del.dataset.del);
      if (!n) return;
      if (!confirm(`Xoá “${n.t}”${n.rep ? " (cả các lần lặp lại)" : ""}?`)) return;
      saveNotes(notes().filter((x) => x.id !== n.id));
      toast("Đã xoá ghi chú");
      return draw();
    }
    if (e.target.closest('[data-act="cancel"]')) { st.edit = null; view.querySelector("#lichDay").innerHTML = dayHtml(); }
  }
  function onViewChange(e) {
    const c = e.target.closest("[data-done]");
    if (c) {
      const list = notes();
      const n = list.find((x) => x.id === c.dataset.done);
      if (!n) return;
      n.done = Array.isArray(n.done) ? n.done.filter((x) => x !== st.sel) : [];
      if (c.checked) n.done.push(st.sel);
      saveNotes(list);
      const li = c.closest(".ln");
      if (li) li.classList.toggle("is-done", c.checked);
      const up = view.querySelector(".lich-up");
      if (up) up.innerHTML = `<h2 id="luH">Sắp tới · 30 ngày</h2>${upcomingHtml()}`;
      return;
    }
    if (e.target.name === "rep" && e.target.form && e.target.form.getAttribute("id") === "lichForm") {
      const u = e.target.form.querySelector(".lf-until");
      if (u) u.hidden = !e.target.value;
    }
  }
  function onSubmit(e) {
    if (e.target.getAttribute("id") !== "lichForm") return;
    e.preventDefault();
    const f = new FormData(e.target);
    const t = String(f.get("t") || "").trim();
    const d = String(f.get("d") || "");
    if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast("Cần nhập nội dung và ngày");
    const rep = String(f.get("rep") || "");
    const rec = { t, d, k: String(f.get("k") || "note"), time: String(f.get("time") || ""), rep, until: rep ? String(f.get("until") || "") : "", body: String(f.get("body") || "").trim() };
    if (rec.until && rec.until < d) return toast("Ngày kết thúc lặp phải sau ngày bắt đầu");
    const list = notes();
    const id = String(f.get("nid") || "");
    const old = id && list.find((x) => x.id === id);
    if (old) Object.assign(old, rec);
    else list.push(Object.assign({ id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), done: [] }, rec));
    if (!saveNotes(list)) return;
    toast(old ? "Đã lưu thay đổi" : "Đã thêm vào lịch");
    st.edit = null;
    go(d);
  }

  function render(v, parts) {
    view = v;
    document.title = "Lịch · wh indel";
    if (!A()) { view.innerHTML = '<section class="ui-card"><h2>Lịch</h2><p class="ui-note">Không tải được bộ tính âm lịch. Hãy mở lại app.</p></section>'; return; }
    const want = parts && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] || "") ? parts[1] : null;
    const s = want || (st.sel && st.y ? st.sel : now());
    const p = parse(s);
    st.sel = s; st.y = p.y; st.m = p.m; st.edit = null;
    draw();
  }

  /* Thẻ "Lịch hôm nay" cho trang chủ (thay dải Tuần này). */
  function todayCard() {
    if (!A()) return "";
    const t = now();
    const L = lunar(t);
    const hol = holidays(t);
    const list = notes();
    const todays = notesOn(t, list).filter((n) => !isDone(n, t));
    const next = upcoming(addDays(t, 1), 14, list)[0];
    let line;
    if (todays.length) line = `<b>Hôm nay ${todays.length} việc:</b> ${esc(todays.slice(0, 2).map((n) => (n.time ? n.time + " " : "") + n.t).join(" · "))}${todays.length > 2 ? "…" : ""}`;
    else if (hol.length) line = `<b>Hôm nay:</b> ${esc(hol.map((h) => h.t).join(", "))}`;
    else if (next) line = `<b>${relDays(next.s, t)}:</b> ${esc(next.t)}`;
    else line = "Chạm để xem lịch tháng, thêm lịch học, lịch thi";
    const p = parse(t);
    return `<a class="today-cal" href="#/lich">
      <span class="tc-date" aria-hidden="true"><small>${THU_NGAN[(wd(t) + 6) % 7]}</small><b>${p.d}</b></span>
      <span class="tc-body"><b>${fmtDate(t)}</b><small>Âm lịch ${lunarText(L, false)} · năm ${A().yearName(L.y)}</small><span class="tc-line">${line}</span></span>
      <span class="hub-chev" aria-hidden="true">›</span>
    </a>`;
  }

  window.LICH = { render, todayCard, _occurs: occurs, _holidays: holidays };
})();
