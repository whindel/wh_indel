/* v329 — specs/006 US3: trang Hôm nay, Đồng hồ tập trung, Sổ tay thuật ngữ, Ký hiệu điện, Tiến độ & kế hoạch.
   Dữ liệu lấy từ app (ctx do app.js truyền vào); không có nội dung giả. Lưu trên máy bằng localStorage. */
(function () {
  "use strict";
  let ctx = null;
  const esc = (s) => (ctx ? ctx.esc(s) : String(s == null ? "" : s));
  const norm = (s) => (ctx && ctx.norm ? ctx.norm(s) : String(s || "").toLowerCase());
  const pad = (n) => String(n).padStart(2, "0");
  const mmss = (sec) => pad(Math.floor(Math.max(0, sec) / 60)) + ":" + pad(Math.max(0, Math.round(sec)) % 60);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  function readJSON(k, def) { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? def : v; } catch (_) { return def; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  const ICO = {
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    skip: '<path d="M5 4l10 8-10 8zM19 5v14"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
    pen: '<path d="m4 16 9-9 4 4-9 9H4zM14 6l3-3 4 4-3 3"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ""}</svg>`;
  const hero = (eyebrow, title, sub) =>
    `<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="sub">${sub}</p></div></div></section>`;

  /* ---------- nhật ký học: ngày có mở app, môn vừa mở ---------- */
  function noteVisit(route, parts) {
    const days = readJSON("whindel_days", []);
    const t = today();
    if (days[days.length - 1] !== t) { days.push(t); writeJSON("whindel_days", days.slice(-120)); }
    if (route === "subject" && parts[1]) {
      const rec = readJSON("whindel_recent", []).filter((x) => x !== parts[1]);
      rec.unshift(parts[1]);
      writeJSON("whindel_recent", rec.slice(0, 8));
      const seen = readJSON("whindel_seen", {});
      if (!seen[parts[1]]) { seen[parts[1]] = t; writeJSON("whindel_seen", seen); }
    }
  }

  /* ---------- Đồng hồ tập trung (Pomodoro) ---------- */
  const FOCUS_MODES = { "25": { work: 25, rest: 5, t: "25 / 5 phút" }, "50": { work: 50, rest: 10, t: "50 / 10 phút" } };
  const FKEY = "whindel_focus";
  function fState() {
    const s = readJSON(FKEY, null) || {};
    if (!FOCUS_MODES[s.mode]) s.mode = "25";
    if (s.phase !== "rest") s.phase = "work";
    return s;
  }
  const phaseLen = (s) => FOCUS_MODES[s.mode][s.phase === "work" ? "work" : "rest"] * 60;
  function fLeft(s) {
    if (s.end) return Math.max(0, (s.end - Date.now()) / 1000);
    if (s.left != null) return s.left;
    return phaseLen(s);
  }
  function fLog(min) {
    const log = readJSON("whindel_focus_log", {});
    const t = today();
    log[t] = log[t] || { min: 0, n: 0 };
    log[t].min += min; log[t].n += 1;
    writeJSON("whindel_focus_log", log);
  }
  function beep() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      [0, 0.35, 0.7].forEach((t) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(0.0001, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.28);
        o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.3);
      });
    } catch (_) {}
    try { navigator.vibrate && navigator.vibrate([200, 120, 200]); } catch (_) {}
  }
  let toastT = 0;
  function toast(msg) {
    let el = document.getElementById("hnToast");
    if (!el) { el = document.createElement("div"); el.id = "hnToast"; el.className = "hn-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("is-on"), 5000);
  }
  let tickT = 0;
  function focusTick() {
    const s = fState();
    if (s.end && Date.now() >= s.end) {
      if (s.phase === "work") fLog(FOCUS_MODES[s.mode].work);
      s.phase = s.phase === "work" ? "rest" : "work";
      s.end = 0; s.left = null;
      writeJSON(FKEY, s);
      beep();
      toast(s.phase === "rest" ? "Hết phiên tập trung — nghỉ một chút nhé." : "Hết giờ nghỉ — bấm Bắt đầu để vào phiên mới.");
    }
    paintChip(s);
    paintFocus(s);
    clearTimeout(tickT);
    if (s.end) tickT = setTimeout(focusTick, 1000 - (Date.now() % 1000) + 5);
  }
  function paintChip(s) {
    const chip = document.getElementById("focusChip");
    if (!chip) return;
    const on = !!s.end && (location.hash || "").indexOf("#/tap-trung") !== 0;
    chip.hidden = !on;
    if (on) {
      chip.querySelector("span").textContent = mmss(fLeft(s));
      chip.classList.toggle("is-rest", s.phase === "rest");
      chip.setAttribute("aria-label", (s.phase === "rest" ? "Đang nghỉ, còn " : "Đang tập trung, còn ") + mmss(fLeft(s)));
    }
  }
  function paintFocus(s) {
    const box = document.getElementById("focusBox");
    if (!box) return;
    const left = fLeft(s), total = phaseLen(s);
    box.querySelector(".fc-time").textContent = mmss(left);
    box.querySelector(".fc-phase").textContent = s.phase === "work" ? "Tập trung" : "Nghỉ ngắn";
    box.classList.toggle("is-rest", s.phase === "rest");
    const ring = box.querySelector(".fc-ring-fg");
    const C = 2 * Math.PI * 88;
    ring.style.strokeDasharray = C.toFixed(1);
    ring.style.strokeDashoffset = (C * (1 - left / total)).toFixed(1);
    const go = box.querySelector("[data-fc=go]");
    go.innerHTML = s.end ? svg("pause") + "Tạm dừng" : svg("play") + (s.left != null && s.left < total ? "Tiếp tục" : "Bắt đầu");
    box.querySelectorAll("[data-fc-mode]").forEach((b) => {
      const on = b.dataset.fcMode === s.mode;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const log = readJSON("whindel_focus_log", {})[today()] || { min: 0, n: 0 };
    box.querySelector(".fc-today").textContent = `Hôm nay: ${log.n} phiên · ${log.min} phút tập trung`;
  }
  function renderFocus(view) {
    document.title = "Đồng hồ tập trung · wh indel";
    view.innerHTML = `${hero("Hôm nay", "Đồng hồ tập trung", "Học 25 phút nghỉ 5 phút (hoặc 50/10). Đồng hồ vẫn chạy khi bạn sang trang khác.")}
      <section class="ui-card fade fc-card" id="focusBox">
        <div class="pref-seg fc-modes" role="group" aria-label="Chọn nhịp học">${Object.entries(FOCUS_MODES).map(([k, m]) => `<button type="button" class="pref-btn" data-fc-mode="${k}">${m.t}</button>`).join("")}</div>
        <div class="fc-dial">
          <svg viewBox="0 0 200 200" aria-hidden="true"><circle class="fc-ring-bg" cx="100" cy="100" r="88"/><circle class="fc-ring-fg" cx="100" cy="100" r="88" transform="rotate(-90 100 100)"/></svg>
          <div class="fc-read"><span class="fc-phase">Tập trung</span><b class="fc-time" aria-live="off">25:00</b></div>
        </div>
        <div class="fc-actions">
          <button type="button" class="hn-btn hn-btn-main" data-fc="go"></button>
          <button type="button" class="pref-btn" data-fc="reset">${svg("reset")}Đặt lại</button>
          <button type="button" class="pref-btn" data-fc="skip">${svg("skip")}Bỏ qua</button>
        </div>
        <p class="ui-note fc-today"></p>
        <p class="ui-note">Mẹo: tắt thông báo điện thoại trong lúc tập trung; giờ nghỉ đứng dậy đi lại, uống nước, không lướt mạng.</p>
      </section>`;
    const box = view.querySelector("#focusBox");
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-fc],[data-fc-mode]");
      if (!b) return;
      const s = fState();
      if (b.dataset.fcMode) {
        if (s.end && !confirm("Đổi nhịp sẽ đặt lại phiên đang chạy. Tiếp tục?")) return;
        writeJSON(FKEY, { mode: b.dataset.fcMode, phase: "work" });
      } else if (b.dataset.fc === "go") {
        if (s.end) { s.left = fLeft(s); s.end = 0; }
        else { s.end = Date.now() + fLeft(s) * 1000; s.left = null; }
        writeJSON(FKEY, s);
      } else if (b.dataset.fc === "reset") {
        writeJSON(FKEY, { mode: s.mode, phase: "work" });
      } else if (b.dataset.fc === "skip") {
        writeJSON(FKEY, { mode: s.mode, phase: s.phase === "work" ? "rest" : "work" });
      }
      focusTick();
    });
    focusTick();
  }

  /* ---------- Trang Hôm nay (đặt trên danh sách môn ở trang chính) ---------- */
  function examRun() {
    const docs = (ctx && ctx.docs()) || {};
    if (!window.THI || typeof window.THI.summary !== "function") return null;
    for (const sid of Object.keys(docs)) {
      const sets = ((docs[sid] && docs[sid].bai_tap) || []).filter((s) => s.group === "examtest");
      for (let n = 1; n <= sets.length; n++) {
        const sm = window.THI.summary(sid, n);
        if (sm && sm.state === "run") return { sid, n, left: sm.left };
      }
    }
    return null;
  }
  function todayHtml() {
    const subs = ctx.subjects();
    const byId = (id) => subs.find((s) => s.id === id);
    const run = examRun();
    const recent = readJSON("whindel_recent", []).map(byId).filter(Boolean);
    let main;
    if (run) {
      main = { k: "Đang thi dở", t: `${esc(ctx.subjectName(run.sid))} · bộ đề ${run.n}`, s: `Còn ${mmss(run.left)} — đồng hồ vẫn chạy`, href: `#/thi-thu/${encodeURIComponent(run.sid)}/${run.n}`, b: "Làm tiếp bài thi" };
    } else if (recent[0]) {
      main = { k: "Học tiếp", t: esc(recent[0].name), s: esc(recent[0].code || ""), href: `#/subject/${encodeURIComponent(recent[0].id)}`, b: "Mở môn này" };
    } else {
      main = { k: "Bắt đầu", t: "Chọn một môn để học", s: "Hoặc vào Luyện thi làm một bộ đề", href: "#/luyen-thi", b: "Vào Luyện thi" };
    }
    let wrong = 0, pin = 0, topSid = "", topN = 0;
    subs.forEach((s) => {
      const c = ctx.hardCounts(s.id);
      wrong += c.wrong; pin += c.pin;
      if (c.wrong + c.pin > topN) { topN = c.wrong + c.pin; topSid = s.id; }
    });
    const fs = fState();
    return `<section class="today fade" aria-label="Hôm nay">
      <a class="today-main" href="${main.href}">
        <span class="today-kicker">${main.k}</span>
        <b class="today-title">${main.t}</b>
        <small>${main.s}</small>
        <span class="hn-btn hn-btn-main today-cta">${main.b} ›</span>
      </a>
      <div class="today-grid">
        <a class="today-card" href="${topSid ? `#/subject/${encodeURIComponent(topSid)}` : "#/luyen-thi"}" data-today-review="${esc(topSid)}">
          <span class="hub-ico">${svg("target")}</span>
          <span><b>${wrong + pin ? wrong + pin + " câu cần ôn" : "Chưa có câu cần ôn"}</b><small>${wrong + pin ? `${wrong} câu sai · ${pin} câu ghim` : "Câu làm sai hoặc ghim ôn sẽ hiện ở đây"}</small></span>
        </a>
        <a class="today-card" href="#/tap-trung">
          <span class="hub-ico">${svg("timer")}</span>
          <span><b>${fs.end ? (fs.phase === "work" ? "Đang tập trung" : "Đang nghỉ") + " · " + mmss(fLeft(fs)) : "Đồng hồ tập trung"}</b><small>${fs.end ? "Bấm để xem đồng hồ" : FOCUS_MODES[fs.mode].t + " — bắt đầu một phiên"}</small></span>
        </a>
        <a class="today-card" href="#/luyen-thi">
          <span class="hub-ico">${svg("cal")}</span>
          <span><b>Luyện thi</b><small>Chọn môn rồi chọn bộ đề, chấm thang 10</small></span>
        </a>
      </div>
      ${window.TKB ? window.TKB.homeCard() : ""}
      ${window.LICH ? window.LICH.todayCard() : ""}
      ${recent.length > 1 ? `<div class="today-recent"><b>Mở gần đây</b><div class="tr-row">${recent.slice(0, 4).map((s) => `<a class="tr-chip" href="#/subject/${encodeURIComponent(s.id)}">${esc(s.name)}</a>`).join("")}</div></div>` : ""}
    </section>`;
  }
  function bindToday(view) {
    const a = view.querySelector("[data-today-review]");
    if (a && a.dataset.todayReview) a.addEventListener("click", () => ctx.openTab(a.dataset.todayReview, "bai_tap"));
  }

  /* ---------- Sổ tay thuật ngữ ---------- */
  const TERMS = [
    ["Cơ bản", [
      ["Điện áp", "Voltage", "Hiệu điện thế giữa hai điểm, đơn vị vôn (V). Lưới hạ áp Việt Nam: 230/400 V, 50 Hz."],
      ["Dòng điện", "Current", "Dòng chuyển dời của điện tích qua dây dẫn, đơn vị ampe (A)."],
      ["Điện trở", "Resistance", "Mức cản trở dòng điện, đơn vị ôm (Ω). R = U / I."],
      ["Công suất tác dụng", "Active power", "Phần công suất biến thành nhiệt, cơ, quang…, đơn vị W/kW."],
      ["Công suất phản kháng", "Reactive power", "Phần công suất trao đổi qua lại trong cuộn cảm/tụ, đơn vị var/kvar."],
      ["Công suất biểu kiến", "Apparent power", "S = U·I, đơn vị VA/kVA; dùng để chọn máy biến áp, máy phát."],
      ["Hệ số công suất", "Power factor (cos φ)", "Tỉ số P/S. cos φ thấp làm dòng tăng, tổn hao lớn; bù bằng tụ điện."],
      ["Tần số", "Frequency", "Số chu kỳ dòng xoay chiều trong một giây, đơn vị Hz (lưới VN 50 Hz)."],
      ["Điện năng", "Energy", "Công suất nhân thời gian, đơn vị kWh (một \"số điện\")."],
      ["Ngắn mạch", "Short circuit", "Hai dây có điện thế khác nhau chạm trực tiếp, dòng tăng rất lớn trong tích tắc."],
      ["Quá tải", "Overload", "Dòng vượt định mức trong thời gian dài, làm dây và thiết bị nóng dần."],
      ["Sụt áp", "Voltage drop", "Điện áp giảm dọc đường dây do điện trở dây; thường giới hạn 3–5 %."],
    ]],
    ["Đóng cắt & bảo vệ", [
      ["Aptomat (CB)", "Circuit breaker (MCB, MCCB, ACB)", "Thiết bị tự cắt khi quá tải hoặc ngắn mạch, đóng lại được nhiều lần."],
      ["Cầu dao chống giật", "RCD / RCCB / RCBO", "Cắt khi dòng rò xuống đất vượt ngưỡng IΔn (30 mA bảo vệ người)."],
      ["Cầu chì", "Fuse", "Dây chảy đứt khi quá dòng; phải thay mới sau khi tác động."],
      ["Dao cách ly", "Disconnector / Isolator", "Tạo điểm cắt nhìn thấy được để cách ly; không cắt dòng tải."],
      ["Contactor", "Contactor", "Khí cụ đóng cắt bằng cuộn hút, điều khiển từ xa động cơ, tải lớn."],
      ["Rơ-le nhiệt", "Thermal overload relay", "Bảo vệ quá tải động cơ, tác động tiếp điểm NC 95–96 cắt cuộn contactor."],
      ["Rơ-le trung gian", "Control relay", "Rơ-le nhỏ nhân tiếp điểm, chuyển tín hiệu điều khiển."],
      ["Rơ-le thời gian", "Timer relay", "Đóng/mở tiếp điểm sau thời gian đặt (trễ đóng, trễ mở)."],
      ["Tiếp điểm thường mở", "Normally open (NO)", "Hở khi chưa tác động; số đuôi 3–4 (13–14, 23–24)."],
      ["Tiếp điểm thường đóng", "Normally closed (NC)", "Kín khi chưa tác động; số đuôi 1–2 (21–22, 95–96)."],
      ["Dòng định mức", "Rated current (In)", "Dòng thiết bị làm việc lâu dài không vượt nhiệt độ cho phép."],
      ["Khả năng cắt", "Breaking capacity (Icu, Icn)", "Dòng ngắn mạch lớn nhất aptomat cắt được an toàn, đơn vị kA."],
      ["Chống sét lan truyền", "Surge protective device (SPD)", "Xả xung quá áp do sét, đóng cắt xuống đất, bảo vệ thiết bị."],
    ]],
    ["Dây & lắp đặt", [
      ["Dây pha", "Line conductor (L)", "Dây mang điện áp so với đất. Màu nâu, đen, xám (L1/L2/L3)."],
      ["Dây trung tính", "Neutral conductor (N)", "Dây nối về điểm trung tính nguồn, màu xanh lam."],
      ["Dây bảo vệ", "Protective earth (PE)", "Dây nối vỏ kim loại thiết bị xuống đất, màu vàng–xanh lá."],
      ["Dây PEN", "PEN conductor", "Dây kết hợp trung tính và bảo vệ (sơ đồ TN-C)."],
      ["Tiết diện dây", "Cross-sectional area", "Diện tích lõi dẫn điện, đơn vị mm²; chọn theo dòng tải và sụt áp."],
      ["Thanh cái", "Busbar", "Thanh đồng phân phối điện trong tủ cho nhiều nhánh."],
      ["Tủ phân phối", "Distribution board (DB)", "Tủ chứa aptomat tổng và các nhánh cấp điện cho khu vực."],
      ["Ống luồn dây", "Conduit", "Ống nhựa/thép bảo vệ dây đi âm tường hoặc nổi."],
      ["Máng cáp", "Cable tray / trunking", "Máng đỡ và dẫn hướng nhiều cáp trong công trình."],
      ["Đầu cốt (cos)", "Cable lug", "Đầu kim loại bấm vào đầu dây để bắt vít chắc vào cực thiết bị."],
      ["Hộp nối", "Junction box", "Hộp chứa mối nối dây, có nắp đậy."],
      ["Hệ thống nối đất", "Earthing system (TN, TT, IT)", "Cách nối điểm trung tính nguồn và vỏ thiết bị với đất."],
    ]],
    ["Máy điện & điều khiển", [
      ["Động cơ không đồng bộ", "Induction motor", "Động cơ xoay chiều phổ biến nhất; rotor lồng sóc quay chậm hơn từ trường."],
      ["Khởi động trực tiếp", "Direct-on-line (DOL) starting", "Đóng thẳng động cơ vào lưới; dòng khởi động 5–7 lần định mức."],
      ["Khởi động sao–tam giác", "Star–delta starting", "Khởi động ở đấu sao rồi chuyển tam giác để giảm dòng khởi động."],
      ["Đảo chiều quay", "Reversing", "Đổi hai trong ba pha cấp cho động cơ; phải khoá liên động hai contactor."],
      ["Khoá liên động", "Interlock", "Tiếp điểm NC chéo nhau để hai contactor không đóng cùng lúc."],
      ["Tự duy trì", "Self-holding (latching)", "Tiếp điểm NO của contactor song song nút Start để giữ mạch sau khi nhả nút."],
      ["Biến tần", "Variable frequency drive (VFD)", "Thay đổi tần số, điện áp để điều chỉnh tốc độ động cơ."],
      ["Máy biến áp", "Transformer", "Biến đổi điện áp xoay chiều nhờ cảm ứng điện từ."],
      ["Biến dòng", "Current transformer (CT)", "Hạ dòng lớn về 5 A/1 A để đo; không được hở mạch thứ cấp."],
      ["PLC", "Programmable logic controller", "Bộ điều khiển lập trình thay mạch rơ-le, lập trình bằng Ladder…"],
      ["Cảm biến tiệm cận", "Proximity sensor", "Phát hiện vật không tiếp xúc (điện cảm, điện dung)."],
      ["Công tắc hành trình", "Limit switch", "Tác động khi bộ phận máy chạm tới, báo vị trí/giới hạn."],
    ]],
    ["An toàn & đo lường", [
      ["Điện áp tiếp xúc", "Touch voltage", "Điện áp người phải chịu khi chạm vào vỏ thiết bị bị rò điện."],
      ["Điện áp bước", "Step voltage", "Điện áp giữa hai chân khi đứng gần chỗ dòng điện tản vào đất."],
      ["Cắt điện – khoá – treo biển", "Lockout–tagout (LOTO)", "Cắt nguồn, khoá và treo biển trước khi sửa chữa, tránh người khác đóng điện."],
      ["Đo nguội", "Dead testing", "Đo khi đã cắt nguồn: thông mạch, điện trở, cách điện."],
      ["Đo nóng", "Live testing", "Đo khi có điện: điện áp, dòng điện; phải dùng đúng thang và CAT."],
      ["Điện trở cách điện", "Insulation resistance", "Đo bằng megôm mét; giá trị thấp cho thấy cách điện hỏng."],
      ["Điện trở nối đất", "Earth resistance", "Điện trở giữa cọc tiếp địa và đất; càng nhỏ càng an toàn."],
      ["Đồng hồ vạn năng", "Multimeter (VOM/DMM)", "Đo điện áp, dòng điện, điện trở, thông mạch."],
      ["Ampe kìm", "Clamp meter", "Đo dòng điện bằng cách kẹp quanh một dây, không cắt mạch."],
      ["Megôm mét", "Insulation tester (megger)", "Phát điện áp cao (500–1000 V) để đo điện trở cách điện."],
      ["Bút thử điện", "Voltage tester", "Kiểm tra nhanh có điện hay không; thử bút trên nguồn biết trước."],
      ["Cấp đo lường CAT", "Measurement category (CAT II/III/IV)", "Mức chịu xung quá áp của dụng cụ đo theo vị trí đo trong lưới."],
      ["Đồ bảo hộ", "Personal protective equipment (PPE)", "Găng cách điện, kính, giày, mũ… đúng cấp điện áp làm việc."],
    ]],
    ["Bản vẽ điện", [
      ["Sơ đồ nguyên lý", "Schematic diagram", "Thể hiện nguyên lý làm việc của mạch bằng ký hiệu, không theo vị trí thật."],
      ["Sơ đồ đơn tuyến", "Single-line diagram (SLD)", "Vẽ mạch nhiều pha bằng một nét, gạch xiên chỉ số dây."],
      ["Sơ đồ nối dây", "Wiring diagram", "Chỉ rõ đấu dây giữa các cực thiết bị như ngoài thực tế."],
      ["Mặt bằng điện", "Electrical layout plan", "Vị trí đèn, ổ cắm, công tắc, tủ điện trên mặt bằng công trình."],
      ["Ký hiệu điện", "Graphical symbol", "Hình quy ước biểu diễn thiết bị trên bản vẽ (IEC 60617, TCVN 7922)."],
      ["Mã nhận dạng", "Reference designation", "Chữ đặt cạnh ký hiệu: Q aptomat, K contactor/rơ-le, F bảo vệ, M động cơ (IEC 81346)."],
    ]],
  ];
  function renderTerms(view) {
    document.title = "Sổ tay thuật ngữ · wh indel";
    const total = TERMS.reduce((a, g) => a + g[1].length, 0);
    view.innerHTML = `${hero("Học tập", "Sổ tay thuật ngữ", `${total} thuật ngữ nghề điện Việt – Anh, kèm giải thích ngắn`)}
      <div class="search-box fade"><span class="search-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></span>
        <input id="tq" type="search" inputmode="search" autocomplete="off" placeholder="Tìm tiếng Việt hoặc tiếng Anh, ví dụ: aptomat, RCD" aria-label="Tìm thuật ngữ" /></div>
      <div id="tList"></div>`;
    const input = view.querySelector("#tq"), list = view.querySelector("#tList");
    const draw = () => {
      const q = norm(input.value.trim());
      const hit = (r) => !q || norm(r[0]).includes(q) || norm(r[1]).includes(q) || norm(r[2]).includes(q);
      const groups = TERMS.map(([g, rows]) => [g, rows.filter(hit)]).filter((g) => g[1].length);
      let bk = "";
      if (q.length >= 3) {
        const found = ctx.bkSearch(q).slice(0, 6);
        if (found.length) bk = `<section class="hub-group fade"><h2>Trong Bách Khoa các môn</h2>${found.map((f) => `<a class="hub-row" href="${f.href}"><span class="hub-ico">${svg("book")}</span><span class="hub-body"><b>${esc(f.title)}</b><small>${esc(f.subject)}</small></span><span class="hub-chev" aria-hidden="true">›</span></a>`).join("")}</section>`;
      }
      list.innerHTML = groups.length || bk
        ? groups.map(([g, rows]) => `<section class="hub-group fade term-group"><h2>${esc(g)}</h2><dl class="term-list">${rows.map((r) => `<div class="term"><dt><b>${esc(r[0])}</b><span lang="en">${esc(r[1])}</span></dt><dd>${esc(r[2])}</dd></div>`).join("")}</dl></section>`).join("") + bk
        : `<p class="ui-note fade" style="text-align:center">Chưa có thuật ngữ khớp “${esc(input.value)}”.</p>`;
    };
    input.addEventListener("input", draw);
    draw();
  }

  /* ---------- Ký hiệu điện (gom từ tab Ký hiệu của mọi môn) ---------- */
  const DIAG = [["nguyen_li", "Nguyên lí"], ["don_tuyen", "Đơn tuyến"], ["mat_bang", "Mặt bằng"], ["noi_day", "Nối dây"]];
  let symDiag = "nguyen_li";
  function renderSymbols(view) {
    document.title = "Ký hiệu điện · wh indel";
    const docs = ctx.docs() || {};
    const seen = new Set(), all = [];
    Object.keys(docs).forEach((sid) => ((docs[sid] && docs[sid].ky_hieu) || []).forEach((k) => {
      const key = k.symbol + "|" + (k.diagram || "nguyen_li");
      if (!k.symbol || seen.has(key)) return;
      seen.add(key);
      all.push(Object.assign({ sid }, k));
    }));
    view.innerHTML = `${hero("Nghề điện", "Ký hiệu điện", `${all.length} ký hiệu theo IEC 60617 / TCVN 7922 (mặt bằng theo bảng ký hiệu hồ sơ thiết kế Việt Nam)`)}
      <div class="search-box fade"><span class="search-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></span>
        <input id="sq" type="search" inputmode="search" autocomplete="off" placeholder="Tìm ký hiệu, ví dụ: contactor, ổ cắm" aria-label="Tìm ký hiệu" /></div>
      <div class="pref-seg sym-diag fade" role="group" aria-label="Loại sơ đồ">${DIAG.map(([v, t]) => `<button type="button" class="pref-btn" data-diag="${v}">${t}</button>`).join("")}</div>
      <div id="sList" class="symlib"></div>`;
    const input = view.querySelector("#sq"), list = view.querySelector("#sList");
    const draw = () => {
      const q = norm(input.value.trim());
      view.querySelectorAll("[data-diag]").forEach((b) => { const on = !q && b.dataset.diag === symDiag; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
      const rows = all.filter((k) => (q ? norm(k.name).includes(q) || norm(k.note).includes(q) || norm(k.standard).includes(q) : (k.diagram || "nguyen_li") === symDiag));
      list.innerHTML = rows.length
        ? rows.map((k) => `<article class="symlib-card"><div class="symlib-fig">${ctx.symbolSvg(k.symbol, k.diagram)}</div><div class="symlib-body"><b>${esc(k.name)}</b><small>${esc(k.standard || "")}${q ? " · " + esc((DIAG.find((d) => d[0] === (k.diagram || "nguyen_li")) || [])[1] || "") : ""}</small>${k.note ? `<p>${esc(k.note)}</p>` : ""}<a href="#/subject/${encodeURIComponent(k.sid)}" data-sym-open="${esc(k.sid)}">${esc(ctx.subjectName(k.sid))} ›</a></div></article>`).join("")
        : `<p class="ui-note" style="text-align:center">Không thấy ký hiệu khớp “${esc(input.value)}”.</p>`;
    };
    view.addEventListener("click", (e) => {
      const b = e.target.closest("[data-diag]");
      if (b) { symDiag = b.dataset.diag; input.value = ""; draw(); return; }
      const a = e.target.closest("[data-sym-open]");
      if (a) ctx.openTab(a.dataset.symOpen, "ky_hieu");
    });
    input.addEventListener("input", draw);
    draw();
  }

  /* ---------- Tiến độ & kế hoạch học kỳ ---------- */
  function renderProgress(view) {
    document.title = "Tiến độ & kế hoạch · wh indel";
    const subs = ctx.subjects();
    const docs = ctx.docs() || {};
    const seen = readJSON("whindel_seen", {});
    const opened = subs.filter((s) => seen[s.id]).length;
    const withDocs = subs.filter((s) => docs[s.id]).length;
    const sems = {};
    subs.forEach((s) => { const k = s.semester || 0; (sems[k] = sems[k] || []).push(s); });
    view.innerHTML = `${hero("Học tập", "Tiến độ &amp; kế hoạch", `${subs.length} môn · ${subs.reduce((a, s) => a + (s.credits || 0), 0)} tín chỉ · 6 học kỳ`)}
      <section class="ui-card fade prog-sum">
        <div><b>${opened}/${subs.length}</b><small>môn đã mở trên máy này</small></div>
        <div><b>${withDocs}</b><small>môn đã có tài liệu trong app</small></div>
        <div class="prog-bar" role="img" aria-label="Đã mở ${opened} trên ${subs.length} môn"><i style="width:${Math.round((opened / Math.max(1, subs.length)) * 100)}%"></i></div>
      </section>
      ${Object.keys(sems).sort((a, b) => a - b).map((k) => {
        const list = sems[k];
        const yr = list[0] && list[0].year;
        return `<section class="hub-group fade"><h2>Học kỳ ${k}${yr ? ` · năm ${yr}` : ""} <small class="prog-cr">${list.reduce((a, s) => a + (s.credits || 0), 0)} tín chỉ</small></h2>${list.map((s) => `<a class="hub-row" href="#/subject/${encodeURIComponent(s.id)}"><span class="prog-dot${seen[s.id] ? " is-on" : ""}" aria-hidden="true">${seen[s.id] ? svg("check") : ""}</span><span class="hub-body"><b>${esc(s.name)}</b><small>${esc(s.code || "")} · ${s.credits || 0} tín chỉ${s.periods ? ` · ${(s.periods.theory || 0) + (s.periods.practice || 0)} tiết` : ""}${docs[s.id] ? " · có tài liệu" : ""}${seen[s.id] ? " · đã mở" : ""}</small></span><span class="hub-chev" aria-hidden="true">›</span></a>`).join("")}</section>`;
      }).join("")}`;
  }

  function init(c) {
    ctx = c;
    const chip = document.getElementById("focusChip");
    if (chip) chip.addEventListener("click", () => { location.hash = "#/tap-trung"; });
    focusTick();
  }
  window.HOMNAY = { init, noteVisit, todayHtml, bindToday, renderFocus, renderTerms, renderSymbols, renderProgress, tick: focusTick };
})();
