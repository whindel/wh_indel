/* Giao diện: bộ màu, phong cách, lớp bảo vệ tương phản chữ, trang Giao diện.
   Tách từ app.js (v341). Các tệp app-*.js đưa hàm dùng chung qua window.APP; thứ tự nạp ở danh-sach-tep.mjs. */
(() => {
  "use strict";
  const APP = window.APP;
  const { drawerEl, esc, iconSvg, view } = APP;

  /* ===== Mẫu thử Mục lục + Giao diện (chưa phát hành, xem drawer trong index.html) ===== */
  const PREF_KEY = "whindel_ui_pref";
  const uiPref = { theme: "light", font: "standard", bg: "tinh", set: "mint", accent: "macdinh", shape: "tron", style: "std", customAccent: "", btnColor: "", parts: {} };
  try {
    Object.assign(uiPref, JSON.parse(localStorage.getItem(PREF_KEY) || "{}"));
  } catch (_) {}
  /* v322 (specs/006 US2): còn 5 bộ màu + 6 phong cách, nền luôn tĩnh — lựa chọn cũ đã gỡ
     (bộ màu/phong cách cũ, nền động, thị sai) tự về mặc định và được lưu lại cho sạch. */
  const UI_STYLES = ["std", "dock", "phim", "game", "mem", "tem"];
  const UI_SETS = ["mint", "sakura", "xamlanh", "sanhho", "dentuyen"];
  {
    const truoc = JSON.stringify(uiPref);
    if (!UI_SETS.includes(uiPref.set)) uiPref.set = "mint";
    if (!UI_STYLES.includes(uiPref.style)) uiPref.style = "std";
    uiPref.bg = "tinh";
    delete uiPref.stars;
    delete uiPref.bgPrev;
    delete uiPref.parallax;
    if (JSON.stringify(uiPref) !== truoc) {
      try {
        localStorage.setItem(PREF_KEY, JSON.stringify(uiPref));
      } catch (_) {}
    }
  }
  const THEME_SETS = [
    { v: "mint", t: "Mint sáng", dark: false, dots: ["#eef9f7", "#007c7c", "#f0a21a"] },
    { v: "sakura", t: "Hồng anh đào", dark: false, dots: ["#fdf2f5", "#db5a7f", "#f6c453"] },
    { v: "xamlanh", t: "Xám lạnh", dark: false, dots: ["#eef1f4", "#64748b", "#94a3b8"] },
    { v: "sanhho", t: "San hô", dark: false, dots: ["#fff1ec", "#b23127", "#f59e0b"] },
    { v: "dentuyen", t: "Đen tuyền", dark: true, dots: ["#0a0a0a", "#e5e7eb", "#f0a21a"] },
  ];
  const ACCENT_OPTIONS = [
    { v: "macdinh", t: "Theo bộ", c: "#007c7c" },
    { v: "teal", t: "Teal", c: "#007c7c" },
    { v: "cam", t: "Cam", c: "#ea580c" },
    { v: "duong", t: "Dương", c: "#2563eb" },
    { v: "tim", t: "Tím", c: "#7c3aed" },
    { v: "do", t: "Đỏ", c: "#d92d20" },
    { v: "luc", t: "Lục", c: "#159947" },
  ];
  /* Trộn màu hex để suy ra màu đậm/nhạt của màu nhấn tùy ý và chữ trên nút */
  function hexRgb(hex) {
    const h = String(hex || "").replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const n = parseInt(full || "0", 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixHex(hex, target, amt) {
    const a = hexRgb(hex), b = hexRgb(target);
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * amt).toString(16).padStart(2, "0")).join("");
  }
  function isLightHex(hex) {
    const c = hexRgb(hex);
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 > 0.62;
  }

  /* ===== Lớp bảo vệ tương phản: chữ đã hiển thị không bao giờ hoà vào nền =====
     Quét mọi phần tử có chữ trong #view/.topbar/#drawer; cặp màu dưới ngưỡng
     (chữ thường 4.5:1, chữ lớn 3:1) được chuyển sang đen hoặc trắng — chọn màu
     có tỉ lệ tệ nhất cao hơn trên nền thật (kể cả gradient từng điểm dừng).
     Chạy lại (debounce 120ms) sau mỗi lần đổi trang/phong cách/bộ màu/màu nhấn
     nhờ MutationObserver nên cả màu tùy ý người dùng chọn và màu dữ liệu mới
     thêm cũng tự đạt chuẩn. .subject-hero bị bỏ qua vì nền là ảnh/banner —
     cặp chữ trắng trên lớp phủ tối của hero được bảo đảm bằng CSS đã đo. */
  let guardTimer = null;
  let guardSettleTimer = null;
  let guardRecheckTimer = null;
  let guardBusy = false;
  function cgParse(v) {
    v = (v || "").trim();
    let m = v.match(/^#([0-9a-f]{6})$/i);
    if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
    m = v.match(/^#([0-9a-f]{3})$/i);
    if (m) { const n = parseInt(m[1].split("").map((c) => c + c).join(""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
    m = v.match(/^rgba?\(([^)]+)\)/i);
    if (m) { const a = m[1].split(",").map((x) => parseFloat(x)); return [a[0], a[1], a[2], a[3] == null ? 1 : a[3]]; }
    m = v.match(/^color\(srgb ([0-9.]+) ([0-9.]+) ([0-9.]+)(?: \/ ([0-9.]+))?\)$/i);
    if (m) return [Math.round(parseFloat(m[1]) * 255), Math.round(parseFloat(m[2]) * 255), Math.round(parseFloat(m[3]) * 255), m[4] ? parseFloat(m[4]) : 1];
    return null;
  }
  function cgLum(c) {
    const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  function cgOver(fg, bg) { return [0, 1, 2].map((i) => Math.round(fg[3] * fg[i] + (1 - fg[3]) * bg[i])); }
  function cgRatio(fg, bg) {
    const fgc = fg && fg[3] < 1 ? cgOver(fg, bg) : fg;
    const l1 = cgLum(fgc), l2 = cgLum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function cgGradientStops(img) {
    if (!img || img === "none" || !img.includes("gradient")) return null;
    const stops = [];
    const re = /rgba?\([^)]+\)|#[0-9a-f]{6}|#[0-9a-f]{3}\b|color\(srgb [^)]+\)/gi;
    let m;
    while ((m = re.exec(img))) { const c = cgParse(m[0]); if (c) stops.push(c); }
    return stops.length ? stops : null;
  }
  function cgEffBgs(el) {
    const layers = [];
    const grads = [];
    let solid = null;
    let animating = false;
    let n = el;
    let depth = 0;
    while (n && n.nodeType === 1 && depth++ < 14) {
      if (!animating) {
        /* Chỉ hoãn khi animation/transition đang chạy đụng vào màu/nền/opacity:
           fade dịch chuyển thuần túy không làm sai phép đo nên vẫn lật ngay được. */
        try {
          const kebab = (p) => String(p).replace(/([A-Z])/g, "-$1").toLowerCase();
          const REL = { background: 1, "background-color": 1, color: 1, fill: 1, opacity: 1, all: 1 };
          for (const a of n.getAnimations ? n.getAnimations() : []) {
            let props = null;
            if (a.transitionProperty) props = [a.transitionProperty];
            else if (a.effect && a.effect.getKeyframes) {
              props = [];
              for (const kf of a.effect.getKeyframes()) for (const k in kf) props.push(kebab(k));
            }
            if (!props || props.some((p) => REL[p] || p.indexOf("background-") === 0)) { animating = true; break; }
          }
        } catch (_) {}
      }
      const cs = getComputedStyle(n);
      const stops = cgGradientStops(cs.backgroundImage);
      if (stops) grads.push(stops);
      const c = cgParse(cs.backgroundColor);
      if (c) {
        layers.push(c);
        if (c[3] > 0.99) { solid = c; break; }
      }
      n = n.parentElement;
    }
    if (!solid) solid = [255, 255, 255, 1];
    if (grads.length) {
      const top = grads[grads.length - 1];
      return {
        animating,
        list: top.map((s) => {
          let col = s[3] < 1 ? cgOver(s, solid) : s;
          for (let i = layers.length - 1; i >= 0; i--) if (layers[i][3] < 1) col = cgOver(layers[i], col);
          return col;
        }),
      };
    }
    let col = solid;
    for (let i = layers.length - 1; i >= 0; i--) if (layers[i][3] < 1) col = cgOver(layers[i], col);
    return { list: [col], animating };
  }
  function bestTextOn(bgHex, candidates) {
    const c = cgParse(String(bgHex || ""));
    if (!c) return candidates[0];
    const bg = c[3] < 1 ? cgOver(c, [255, 255, 255, 1]) : c;
    let best = candidates[0], bestR = -1;
    for (const cand of candidates) {
      const fg = cgParse(cand);
      if (!fg) continue;
      const r = cgRatio(fg, bg);
      if (r > bestR) { bestR = r; best = cand; }
    }
    return best;
  }
  /* Màu chữ cặp sẵn cho nền dữ liệu bất kỳ: ưu tiên hai tông thiết kế, không đạt thì đen/trắng đạt chuẩn nhất */
  function pairedTextOn(bgHex) {
    const c = cgParse(String(bgHex || ""));
    if (!c) return "#16202a";
    const bg = c[3] < 1 ? cgOver(c, [255, 255, 255, 1]) : c;
    if (cgRatio([22, 32, 42, 1], bg) >= 4.5) return "#16202a";
    if (cgRatio([245, 241, 232, 1], bg) >= 4.5) return "#f5f1e8";
    return bestTextOn(bgHex, ["#000000", "#ffffff"]);
  }
  function readableOn(fgHex, bgHex) {
    const fg = cgParse(String(fgHex || "")), bg = cgParse(String(bgHex || ""));
    if (!fg || !bg) return fgHex;
    const b = bg[3] < 1 ? cgOver(bg, [255, 255, 255, 1]) : bg;
    return cgRatio(fg, b) >= 4.5 ? fgHex : bestTextOn(bgHex, ["#000000", "#ffffff"]);
  }
  function contrastGuardScan(forceFlip) {
    if (guardBusy) return;
    guardBusy = true;
    try {
      const els = document.querySelectorAll("#view *, .topbar *, #drawer *");
      let deferred = 0;
      for (const el of els) {
        /* .ve-canvas: tờ vẽ có nền và màu chữ cố định riêng; bộ đo này không thấy <rect> nền của nhãn SVG nên lật nhầm chữ trắng thành đen */
        if (!el.getBoundingClientRect || (el.closest && el.closest(".subject-hero, .ve-canvas svg"))) continue;
        if (el.classList && el.classList.contains("ci-emoji")) continue;
        const tag = (el.tagName || "").toLowerCase();
        const isSvgText = tag === "text" || tag === "tspan";
        const isField = tag === "input" || tag === "textarea";
        const direct = Array.from(el.childNodes || []).some((x) => x.nodeType === 3 && x.textContent.trim().length >= 1);
        if (!direct && !isField) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.99) continue;
        if (!isSvgText && cs.webkitTextFillColor !== undefined) {
          const tf = cgParse(cs.webkitTextFillColor);
          if (tf && tf[3] === 0) continue;
        }
        const fs = parseFloat(cs.fontSize) || 0;
        const fw = cs.fontWeight || "";
        const bold = fw === "bold" || fw === "bolder" || parseInt(fw) >= 700;
        const thr = fs >= 24 || (fs >= 18.66 && bold) ? 3 : 4.5;
        const eff = cgEffBgs(el);
        const bgs = eff.list;
        const worstOf = (cand) => Math.min.apply(null, bgs.map((bg) => cgRatio(cand, bg)));
        const pickOn = () => (worstOf([0, 0, 0, 1]) >= worstOf([255, 255, 255, 1]) ? "#000000" : "#ffffff");
        if (isField) {
          // Ca chu goi y (placeholder, qua bien --ph-fg trong CSS) lan chu da go phai dat chuan tren nen cua chinh o nhap
          try {
            if (el.placeholder) {
              const ph = cgParse(getComputedStyle(el, "::placeholder").color);
              if (ph && ph[3] > 0 && worstOf(ph) < 4.5) {
                if (forceFlip || !eff.animating) el.style.setProperty("--ph-fg", pickOn());
                else deferred++;
              }
            }
          } catch (_) {}
          const textLike = tag === "textarea" || ["", "text", "search", "number", "password", "email", "tel", "url"].includes(el.type || "");
          const typedFg = textLike ? cgParse(cs.color) : null;
          if (typedFg && typedFg[3] > 0 && worstOf(typedFg) < thr) {
            if (forceFlip || !eff.animating) el.style.setProperty("color", pickOn(), "important");
            else deferred++;
          }
          if (!direct) continue;
        }
        const fg = isSvgText ? cgParse(cs.fill) || cgParse(cs.color) : cgParse(cs.color);
        if (!fg || fg[3] === 0) continue;
        if (worstOf(fg) >= thr) continue;
        // Dang co animation/transition tren phan tu hoac to tien tao nen: mau nen tam thoi chua on dinh,
        // hoan quyet dinh lat mau toi luot quet da lang (forceFlip) de tranh lat nham theo mau chuyen doi giua chung.
        if (!forceFlip && eff.animating) { deferred++; continue; }
        const pick = pickOn();
        if (isSvgText) el.style.setProperty("fill", pick, "important");
        else el.style.setProperty("color", pick, "important");
      }
      if (deferred && !forceFlip) {
        if (guardRecheckTimer) clearTimeout(guardRecheckTimer);
        guardRecheckTimer = setTimeout(() => { guardRecheckTimer = null; contrastGuardScan(true); }, 250);
      }
    } catch (_) {
    } finally {
      guardBusy = false;
    }
  }
  function scheduleContrastGuard() {
    if (guardTimer) clearTimeout(guardTimer);
    guardTimer = setTimeout(() => { guardTimer = null; contrastGuardScan(); }, 120);
  }
  function settleContrastGuard() {
    scheduleContrastGuard();
    /* Quét lại sau khi hiệu ứng mờ kết thúc: phần tử đang mờ (opacity < 0.99) bị lượt quét trước
       bỏ qua, mà animation kết thúc không phát mutation nên nếu không hẹn lượt này chúng bị sót tới lần đổi trang sau. */
    if (guardSettleTimer) clearTimeout(guardSettleTimer);
    guardSettleTimer = setTimeout(() => { guardSettleTimer = null; contrastGuardScan(true); }, 650);
  }
  function startContrastGuard() {
    try {
      const inDrawing = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return !!(e && e.closest && e.closest(".ve-canvas svg")); };
      const mo = new MutationObserver((list) => { if (!list.every((m) => inDrawing(m.target))) settleContrastGuard(); });
      const optsView = { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden", "aria-selected"] };
      if (view) mo.observe(view, optsView);
      const tb = document.querySelector(".topbar");
      if (tb) mo.observe(tb, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      if (typeof drawerEl !== "undefined" && drawerEl) mo.observe(drawerEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme", "data-theme-set", "data-accent", "data-style", "data-shape", "data-font"] });
    } catch (_) {}
    window.addEventListener("resize", scheduleContrastGuard, { passive: true });
    document.addEventListener("animationend", scheduleContrastGuard);
    document.addEventListener("transitionend", scheduleContrastGuard);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleContrastGuard).catch(() => {});
    settleContrastGuard();
  }

  function applyUiPref() {
    const de = document.documentElement;
    const darkOS = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const setDef = THEME_SETS.find((s) => s.v === uiPref.set);
    const dark = setDef
      ? setDef.dark
      : uiPref.theme === "dark" || (uiPref.theme === "auto" && darkOS);
    de.dataset.theme = dark ? "dark" : "light";
    de.dataset.themeSet = uiPref.set || "mint";
    de.dataset.accent = uiPref.accent || "macdinh";
    de.dataset.shape = uiPref.shape || "tron";
    de.dataset.style = UI_STYLES.includes(uiPref.style) ? uiPref.style : "std";
    /* Cỡ chữ theo % (thanh trượt ở Giao diện) thắng các mức cũ standard/large/xlarge */
    const fontBase = { "--text-micro": 10.5, "--text-caption": 12, "--text-note": 12.5, "--text-question": 15, "--text-prose": 15, "--text-bk": 14.5 };
    const fontScale = uiPref.fontScale != null ? uiPref.fontScale : { standard: 100, large: 112, xlarge: 125 }[uiPref.font] || 100;
    if (uiPref.fontScale != null && uiPref.fontScale !== 100) {
      de.dataset.font = "standard";
      for (const [k, base] of Object.entries(fontBase)) de.style.setProperty(k, Math.round((base * fontScale) / 10) / 10 + "px");
    } else {
      de.dataset.font = uiPref.font || "standard";
      for (const k of Object.keys(fontBase)) de.style.removeProperty(k);
    }
    de.dataset.reduce = uiPref.reduce ? "on" : "off";
    de.dataset.bg = "tinh";
    /* Màu chủ đạo: phần "Màu chủ đạo" ở phong cách Tiêu chuẩn thắng; màu nhấn cũ của pref trước đây vẫn được giữ */
    const partsPref = uiPref.parts || {};
    const isStdPref = de.dataset.style === "std";
    const partTeal = isStdPref && partsPref.teal ? partsPref.teal : uiPref.accent === "custom" && uiPref.customAccent ? uiPref.customAccent : null;
    if (partTeal) {
      de.style.setProperty("--teal", partTeal);
      de.style.setProperty("--teal-deep", mixHex(partTeal, "#000000", 0.24));
      de.style.setProperty("--teal-soft", mixHex(partTeal, "#ffffff", 0.88));
      de.style.setProperty("--sea", partTeal);
    } else {
      de.style.removeProperty("--teal");
      de.style.removeProperty("--teal-deep");
      de.style.removeProperty("--teal-soft");
      de.style.removeProperty("--sea");
    }
    /* Nút đang chọn: phần "Nút đang chọn" ở Tiêu chuẩn thắng màu nút cũ */
    const partBtn = isStdPref && partsPref.btn ? partsPref.btn : uiPref.btnColor;
    if (partBtn) {
      de.style.setProperty("--btn-on", partBtn);
      de.style.setProperty("--btn-on-ink", isLightHex(partBtn) ? "#1b1d1f" : "#ffffff");
    } else {
      de.style.removeProperty("--btn-on");
      de.style.removeProperty("--btn-on-ink");
    }
    /* Tuỳ chỉnh từng phần còn lại chỉ áp dụng ở Tiêu chuẩn; phong cách khác tự quyết định màu của nó */
    const partVarMap = { bg: ["--bg"], card: ["--card", "--surface", "--glass", "--glass-strong"], ink: ["--ink", "--text"], muted: ["--muted", "--body"] };
    for (const [pk, varNames] of Object.entries(partVarMap)) {
      for (const vn of varNames) {
        if (isStdPref && partsPref[pk]) de.style.setProperty(vn, partsPref[pk]);
        else de.style.removeProperty(vn);
      }
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#121c1e" : "#f5fbfa");
    scheduleContrastGuard();
  }
  function saveUiPref() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(uiPref));
    } catch (_) {}
    applyUiPref();
  }
  applyUiPref();
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").addEventListener) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyUiPref);
  }

  /* ---------- mẫu thử: Giao diện + trang Sắp có ---------- */
  function prefSeg(kind, options) {
    return options
      .map(
        (o) =>
          `<button type="button" class="pref-btn${uiPref[kind] === o.v ? " is-on" : ""}" data-pref-kind="${kind}" data-pref-value="${o.v}" aria-pressed="${uiPref[kind] === o.v}">${o.t}</button>`
      )
      .join("");
  }

  function setSeg(locked) {
    return THEME_SETS.map((s) => {
      const mid = s.dark ? "#232b33" : "#ffffff";
      return `<button type="button" class="set-card${uiPref.set === s.v ? " is-on" : ""}" data-pref-kind="set" data-pref-value="${s.v}" aria-pressed="${uiPref.set === s.v}"${locked ? " disabled" : ""}><span class="set-stripes" aria-hidden="true"><i style="background:${s.dots[0]}"></i><i style="background:${mid}"></i><i style="background:${s.dots[1]}"></i></span><span class="set-name">${s.t}</span><span class="set-mode">${s.dark ? "Nền tối" : "Nền sáng"}</span></button>`;
    }).join("");
  }

  function accentSeg() {
    return ACCENT_OPTIONS.map(
      (o) =>
        `<button type="button" class="pref-btn accent-btn${uiPref.accent === o.v ? " is-on" : ""}" data-pref-kind="accent" data-pref-value="${o.v}" aria-pressed="${uiPref.accent === o.v}"><span class="accent-dot" style="background:${o.c}"></span>${o.t}</button>`
    ).join("");
  }

  function renderUiSettings() {
    document.title = "Giao diện · wh indel";
    const fontScale = uiPref.fontScale != null ? uiPref.fontScale : { standard: 100, large: 112, xlarge: 125 }[uiPref.font] || 100;
    const isStd = uiPref.style === "std";
    const STYLE_ICONS = {
      std: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
      dock: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
      phim: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
      game: '<path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="18" cy="13" r=".6" fill="currentColor"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.5A3 3 0 0 0 5.9 17.6c.7 0 1.3-.3 1.8-.8L9.5 15h5l1.8 1.8c.5.5 1.1.8 1.8.8a3 3 0 0 0 2.9-2.5l.9-4.5A4.7 4.7 0 0 0 17.3 5z"/>',
      mem: '<path d="M2 8c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0 3-1.6 4-.8"/><path d="M2 13c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0 3-1.6 4-.8"/><path d="M2 18c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0 3-1.6 4-.8"/>',
      tem: '<path d="M4 4h16v12l-3 4H4z"/><path d="M4 10h16"/>',
    };
    function styleSeg() {
      const opts = [
        ["std", "Tiêu chuẩn"],
        ["dock", "Phòng điều khiển"],
        ["phim", "Điện ảnh"],
        ["game", "Sân chơi"],
        ["mem", "Mềm"],
        ["tem", "Tem nhãn"],
      ];
      return opts
        .map(
          ([v, t]) =>
            `<button type="button" class="style-btn${uiPref.style === v ? " is-on" : ""}" data-pref-kind="style" data-pref-value="${v}" aria-pressed="${uiPref.style === v}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STYLE_ICONS[v]}</svg><span>${t}</span></button>`
        )
        .join("");
    }
    function accTiles() {
      const tiles = ACCENT_OPTIONS.map((o) => {
        const bg =
          o.v === "macdinh"
            ? "background:linear-gradient(90deg,var(--teal) 33%,var(--card) 33% 66%,var(--amber) 66%)"
            : "background:" + o.c;
        return `<button type="button" class="acc-tile${uiPref.accent === o.v ? " is-on" : ""}" data-pref-kind="accent" data-pref-value="${o.v}" aria-pressed="${uiPref.accent === o.v}" style="${bg}" title="${o.t}" aria-label="Màu nhấn ${o.t}"></button>`;
      }).join("");
      const custom = `<label class="acc-tile acc-custom${uiPref.accent === "custom" ? " is-on" : ""}" title="Chọn màu nhấn tùy ý"><input type="color" id="customAccent" value="${uiPref.customAccent || "#007c7c"}" aria-label="Màu nhấn tùy ý" /><span aria-hidden="true">✎</span></label>`;
      return tiles + custom;
    }
    /* Tuỳ chỉnh màu từng phần (chỉ phong cách Tiêu chuẩn): mỗi phần gắn với một vùng trong khung Xem trước */
    const PART_DEFS = [
      { k: "bg", t: "Nền trang", sel: ".pv-screen", varName: "--bg", fb: "#f5fbfa" },
      { k: "card", t: "Thẻ", sel: ".pv-mini-tile", varName: "--card", fb: "#ffffff" },
      { k: "ink", t: "Chữ chính", sel: ".pv-mini-hero b", varName: "--ink", fb: "#1b1d1f" },
      { k: "muted", t: "Chữ phụ", sel: ".pv-mini-hero small", varName: "--muted", fb: "#5f6b6f" },
      { k: "teal", t: "Màu chủ đạo", sel: ".pv-mini-hero", varName: "--teal", fb: "#007c7c" },
      { k: "btn", t: "Nút đang chọn", sel: ".pv-btn-main", varName: "--btn-on", fb: "#f0a21a" },
    ];
    function partCurrentValue(d) {
      const saved = (uiPref.parts || {})[d.k];
      if (saved) return saved;
      const v = getComputedStyle(document.documentElement).getPropertyValue(d.varName).trim();
      return /^#[0-9a-f]{6}$/i.test(v) ? v : d.fb;
    }
    function partsRows() {
      const locked = uiPref.style !== "std";
      return PART_DEFS.map((d) => {
        const val = partCurrentValue(d);
        return `<label class="part-row" data-part="${d.k}"><span class="part-dot" style="background:${val}" aria-hidden="true"></span><span class="part-body"><b>${d.t}</b><small>${val}</small></span><input type="color" data-part-input="${d.k}" value="${val}"${locked ? " disabled" : ""} aria-label="Màu phần ${d.t}" /></label>`;
      }).join("");
    }
    function switchRow(id, ico, title, desc, on) {
      return `<div class="pref-row"><span class="hub-ico" aria-hidden="true">${iconSvg(ico)}</span><span class="hub-body"><b>${title}</b><small>${desc}</small></span><button type="button" class="switch" role="switch" aria-checked="${on}" data-switch="${id}" aria-label="${title}"><span class="switch-knob" aria-hidden="true"></span></button></div>`;
    }
    view.innerHTML = `
      <section class="hero compact">
        <div class="hero-body">
          <div class="hero-main">
            <p class="eyebrow">Ứng dụng</p>
            <h1>Giao diện</h1>
            <p class="sub">Tuỳ chọn hiển thị — lưu trên máy này, áp dụng ngay</p>
          </div>
        </div>
      </section>
      <section class="ui-card preview-card" aria-label="Xem trước giao diện">
        <h2>Xem trước</h2>
        <div class="pv-shell">
          <div class="pv-phone"><div class="pv-screen">
            <div class="pv-notch" aria-hidden="true"></div>
            <div class="pv-top"><span class="pv-menu" aria-hidden="true">☰</span><span class="pv-brand">wh indel</span><span class="pv-pill">${esc((document.querySelector(".app-version") || {}).textContent || "")}</span></div>
            <div class="pv-mini-hero"><b>Điện Công Nghiệp</b><small>31 môn · 97 tín chỉ</small></div>
            <div class="pv-mini-tiles"><span class="pv-mini-tile"><b aria-hidden="true">${iconSvg("zap")}</b>Mạch điện 1</span><span class="pv-mini-tile alt"><b aria-hidden="true">${iconSvg("shield")}</b>An toàn điện</span></div>
            <div class="pref-seg pv-actions"><button type="button" class="pref-btn is-on pv-btn-main">Nút chính</button><span class="pref-btn">Nút phụ</span></div>
          </div></div>
        </div>
        <p class="ui-note">Khung trên dùng đúng màu và nút của app — đổi lựa chọn bên dưới là thấy ngay.</p>
      </section>
      <section class="ui-card">
        <h2>Chủ đề</h2>
        <p class="ui-sub-label">Phong cách</p>
        <div class="style-seg" role="group" aria-label="Phong cách">${styleSeg()}</div>
        <div class="lockwrap${isStd ? "" : " is-locked"}">
          <p class="ui-sub-label">Bộ giao diện</p>
          <div class="set-grid" role="group" aria-label="Bộ giao diện">${setSeg(!isStd)}</div>
          <p class="ui-sub-label">Tuỳ chỉnh từng phần</p>
          <p class="ui-note">Chỉ áp dụng ở phong cách Tiêu chuẩn. Chạm hoặc di chuột vào một phần để thấy nó nằm ở đâu trong khung Xem trước phía trên.</p>
          <div class="parts-list">${partsRows()}</div>
        </div>
        ${isStd ? "" : '<p class="ui-note lock-note">Bộ giao diện và tuỳ chỉnh từng phần chỉ dùng ở phong cách Tiêu chuẩn — chọn Tiêu chuẩn ở trên để mở.</p>'}
        <p class="ui-sub-label">Kiểu bo góc</p>
        <div class="pref-seg" role="group" aria-label="Kiểu bo góc">${prefSeg("shape", [
          { v: "tron", t: "Bo tròn" },
          { v: "vua", t: "Bo vừa" },
          { v: "sac", t: "Góc sắc" },
        ])}</div>
      </section>
      <section class="ui-card">
        <h2>Hiển thị</h2>
        <div class="font-scale">
          <div class="font-scale-top"><span class="hub-body"><b>Cỡ chữ giao diện</b><small>Kéo để chữ to/nhỏ theo ý bạn, áp dụng ngay cả khi đọc bài</small></span><span class="font-scale-val" id="fontScaleVal">${fontScale}%</span></div>
          <input type="range" id="fontRange" min="90" max="125" step="5" value="${fontScale}" aria-label="Cỡ chữ giao diện theo phần trăm" />
          <div class="font-scale-marks"><span>90%</span><span>125%</span></div>
        </div>
        ${switchRow("reduce", "shield", "Giảm chuyển động", "Tắt hoạt ảnh chuyển trang, mở thẻ và hiệu ứng khi bấm", !!uiPref.reduce)}
      </section>`;
    view.querySelectorAll("[data-pref-kind]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiPref[btn.dataset.prefKind] = btn.dataset.prefValue;
        saveUiPref();
        renderUiSettings();
      });
    });
    document.querySelectorAll(".part-row").forEach((row) => {
      const key = row.dataset.part;
      const def = PART_DEFS.find((d) => d.k === key);
      const mark = (on) => {
        document.querySelectorAll(".pv-screen,.pv-top,.pv-mini-hero,.pv-mini-tile,.pv-btn-main").forEach((el) => { el.style.outline = ""; el.style.outlineOffset = ""; });
        if (on && def) document.querySelectorAll(def.sel).forEach((el) => { el.style.outline = "2.5px dashed var(--amber)"; el.style.outlineOffset = "2px"; });
      };
      row.addEventListener("mouseenter", () => mark(true));
      row.addEventListener("mouseleave", () => mark(false));
      const inp = row.querySelector("input");
      if (inp) {
        inp.addEventListener("focus", () => mark(true));
        inp.addEventListener("blur", () => mark(false));
        inp.addEventListener("change", () => {
          if (!uiPref.parts) uiPref.parts = {};
          uiPref.parts[key] = inp.value;
          saveUiPref();
          renderUiSettings();
        });
      }
    });
    const fontRange = view.querySelector("#fontRange");
    const fontVal = view.querySelector("#fontScaleVal");
    if (fontRange) {
      fontRange.addEventListener("input", () => {
        uiPref.fontScale = Number(fontRange.value);
        if (fontVal) fontVal.textContent = fontRange.value + "%";
        applyUiPref();
      });
      fontRange.addEventListener("change", () => saveUiPref());
    }
    view.querySelectorAll("[data-switch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-switch");
        if (id === "reduce") uiPref.reduce = !uiPref.reduce;
        saveUiPref();
        renderUiSettings();
      });
    });
  }

  Object.assign(APP, { pairedTextOn, readableOn, renderUiSettings, startContrastGuard });
})();
