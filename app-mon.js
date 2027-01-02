/* Trang môn học: các tab, công thức, ký hiệu, tải giáo trình Tiếng Anh.
   Tách từ app.js (v341). Các tệp app-*.js đưa hàm dùng chung qua window.APP; thứ tự nạp ở danh-sach-tep.mjs. */
(() => {
  "use strict";
  const APP = window.APP;
  const { EMPTY_TEXT, TABS, esc, icon, state, subjectById, view } = APP;
  /* hàm ở tệp nạp sau: gọi qua APP lúc chạy */
  const attachBkDragReorder = (...a) => APP.attachBkDragReorder(...a),
    exApplyExamView = (...a) => APP.exApplyExamView(...a), exExamDangMo = (...a) => APP.exExamDangMo(...a),
    exHardApplyFilter = (...a) => APP.exHardApplyFilter(...a),
    exHardFilterMode = (...a) => APP.exHardFilterMode(...a),
    exHardResetFilters = (...a) => APP.exHardResetFilters(...a), exHardVaoMon = (...a) => APP.exHardVaoMon(...a),
    renderBkList = (...a) => APP.renderBkList(...a), renderExercise = (...a) => APP.renderExercise(...a),
    renderExercisesTab = (...a) => APP.renderExercisesTab(...a), renderTextbook = (...a) => APP.renderTextbook(...a),
    scrollTabToNext = (...a) => APP.scrollTabToNext(...a);

  /* Tầng 3: nhóm ảnh cho 31 trang môn (môn cùng nhóm dùng chung 1 banner) */
  const BN_SUBJECT = {
    "md-07": "an-toan", "mh5-dn-02": "an-toan",
    "mh6-03": "dai-cuong", "mh6-04": "dai-cuong", "mh6-05": "dai-cuong", "mh6-06": "dai-cuong",
    "mh6-01": "tieng-anh", "mh5-dn-01": "tieng-anh", "mh6-02": "tin-hoc",
    "md5-dn-03": "ve-dien", "mh5-dn-04": "mach-dien", "mh6-dn-01": "mach-dien",
    "mh5-dn-05": "cung-cap", "mh6-dn-02": "cung-cap", "md6-dn-11": "cung-cap",
    "md5-dn-06": "lap-dat", "md5-dn-07": "lap-dat", "md6-dn-07": "lap-dat",
    "md5-dn-09": "may-dien", "md6-dn-03": "may-dien",
    "md5-dn-10": "trang-bi", "md6-dn-04": "trang-bi", "md5-dn-08": "trang-bi",
    "md5-dn-11": "plc", "md6-dn-05": "plc", "md6-dn-06": "plc", "md6-dn-10": "plc",
    "md5-dn-12": "dien-tu", "md6-dn-12": "nang-luong", "md6-dn-09": "thuc-tap", "md6-dn-08": "thuc-tap",
  };

  /* ---------- subject detail ---------- */
  function renderSubject(id) {
    const s = subjectById(id);
    if (!s) {
      view.innerHTML = `
        <div class="empty">
          <div class="ico">🔍</div>
          <h3>Không tìm thấy môn học</h3>
          <p>Môn này không có trong chương trình.</p>
          <p style="margin-top:10px"><a class="btn btn-primary" href="#/">Về danh sách môn</a></p>
        </div>`;
      return;
    }

    const d = state.docs[s.id] || {};
    const tabDefs =
      Array.isArray(d.tabs) && d.tabs.length
        ? TABS.filter((t) => d.tabs.includes(t.key))
        : TABS;
    const counts = {};
    tabDefs.forEach((t) => {
      const arr = Array.isArray(d[t.key]) ? d[t.key] : [];
      counts[t.key] =
        t.key === "giao_trinh"
          ? s.id === "mh6-01"
            ? arr.reduce(
                (n, it) =>
                  n +
                  (Array.isArray(it.units)
                    ? it.units.filter((u) => String(u.code || "").startsWith("Unit")).length
                    : 1),
                0
              )
            : arr.reduce((n, it) => n + (Array.isArray(it.units) && it.units.length ? it.units.length : 1), 0)
          : t.key === "bai_tap"
            ? arr.reduce((n, it) => n + (Array.isArray(it.items) ? it.items.length : 1), 0)
            : arr.length;
    });
    document.title = `${s.name} · wh indel`;

    let active = state.activeTab[s.id];
    if (!active || !tabDefs.some((t) => t.key === active))
      active =
        d.default_tab && tabDefs.some((t) => t.key === d.default_tab)
          ? d.default_tab
          : tabDefs.find((t) => counts[t.key] > 0)?.key || "giao_trinh";
    state.activeTab[s.id] = active;

    const p = s.periods || {};
    view.innerHTML = `
      <article class="subject-hero${{ "an-toan": " hero-banner-at", "tieng-anh": " hero-banner-ta", "tin-hoc": " hero-banner-th" }[BN_SUBJECT[s.id]] || ""} fade" data-bn="${BN_SUBJECT[s.id] || ""}">
        <div class="subject-title-row">
          <h1>${esc(s.name)}</h1>
          <span class="code-badge">${esc(s.code)}</span>
        </div>
        <div class="meta">
          <span>${s.credits} tín chỉ</span>
          <span>${p.theory || 0} tiết LT</span>
          <span>${p.practice || 0} tiết TH</span>
        </div>
      </article>

      <div class="tabs tabs-${tabDefs.length}" role="tablist" aria-label="Tài liệu môn học">
        ${tabDefs.map((t) => `
          <button class="tab-btn tab-${t.key}" type="button" role="tab"
            data-tab="${t.key}" aria-selected="${t.key === active}">
            <span class="ti ${t.text ? "text" : ""}" aria-hidden="true">${t.text || icon(t.icon)}</span><span class="tl">${t.label}</span>
            <span class="n">${counts[t.key]}</span>
          </button>`).join("")}
      </div>

      <section id="tabContent" class="fade" role="tabpanel"></section>
    `;

    renderTabContent(s, d, active);
    scrollTabToNext(view.querySelector('.tab-btn[aria-selected="true"]'), false);

    view.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.tab;
        if (key === state.activeTab[s.id] || btn.getAttribute("aria-selected") === "true") return;
        state.activeTab[s.id] = key;
        view.querySelectorAll(".tab-btn").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        scrollTabToNext(btn, true);
        renderTabContent(s, d, key);
      });
    });
  }

  /* v244 — Tieng Anh (mh6-01): bo doc giao trinh trong app theo yeu cau nguoi dung,
     thay bang muc tai file giao trinh ve may. File .txt sinh tu du lieu catalog
     (18 unit, 2235 dong) ngay tren trinh duyet nen chay duoc ca khi offline,
     khong can them file PDF goc vao ban dong goi. */
  function englishUnitText(unit) {
    const lines = [`${unit.code ? unit.code + " — " : ""}${unit.title || ""}`.trim()];
    for (const sec of unit.sections || []) {
      lines.push("", sec.h || "");
      for (const ln of sec.lines || []) lines.push(String(ln));
    }
    return lines.join("\n");
  }

  function englishBookText(book) {
    const head = [book.title, book.source ? `Nguồn: ${book.source}` : "", book.summary || "", book.note || ""]
      .filter(Boolean)
      .join("\n");
    const body = (book.units || []).map((u) => englishUnitText(u)).join("\n\n---\n\n");
    return head + "\n\n=====\n\n" + body + "\n";
  }

  function downloadTextFile(filename, text) {
    const blob = new Blob(["\ufeff" + text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderEnglishDownloads(items, s) {
    const book = items[0] || {};
    const units = Array.isArray(book.units) ? book.units : [];
    const totalLines = units.reduce(
      (n, u) => n + (u.sections || []).reduce((m, sec) => m + (sec.lines || []).length, 0),
      0
    );
    return `
      <div class="dl-book">
        <h3>${esc(book.title || "Giáo trình Tiếng Anh")}</h3>
        ${book.summary ? `<p>${esc(book.summary)}</p>` : ""}
        ${book.note ? `<p>${esc(book.note)}</p>` : ""}
        <p class="dl-meta">${units.filter((u) => String(u.code || "").startsWith("Unit")).length} unit + ${units.length - units.filter((u) => String(u.code || "").startsWith("Unit")).length} bài ôn tập · ${totalLines} dòng nội dung — bấm tải để lưu file về máy.</p>
        <a class="dl-btn dl-btn-all" href="tieng-anh-giao-trinh.doc" download>Tải giáo trình gốc (.doc)</a>
        <button type="button" class="dl-btn dl-btn-all" data-dl-all data-subject="${esc(s.id)}">Tải toàn bộ nội dung (.txt)</button>
      </div>`;
  }

  function renderTabContent(s, d, key, opts) {
    const box = document.getElementById("tabContent");
    if (!box) return;
    /* v289 — Rời tab Bài tập hoặc sang môn khác thì bộ lọc Câu đã ghim tự tắt (vào lại hiện mọi mục);
       đổi chế độ Tự làm↔Câu hỏi & Đáp án trong cùng lượt xem vẫn giữ lọc. */
    if (key !== "bai_tap") exHardResetFilters();
    else if (s) exHardVaoMon(s.id);

    /* v228 — Đổi chế độ cách làm phải lặng lẽ, không giật: khi opts.silent
       (bấm công tắc Tự làm/Câu hỏi & Đáp án) thì giữ nguyên các nhóm/mục đang
       mở và vị trí cuộn, bỏ hiệu ứng mờ-trượt của khối nội dung. */
    const silent = Boolean(opts && opts.silent);
    let savedScroll = null;
    let openGroups = [];
    let openRows = [];
    if (silent && key === "bai_tap") {
      savedScroll = window.scrollY;
      box.querySelectorAll(".exgroup").forEach((r, i) => {
        if (r.classList.contains("is-open")) openGroups.push(i);
      });
      box.querySelectorAll(".ex-chrow").forEach((r, i) => {
        if (r.classList.contains("is-open")) openRows.push(i);
      });
    }
    const items = Array.isArray(d[key]) ? d[key] : [];
    box.classList.remove("fade");
    box.innerHTML =
      key === "bai_tap"
        ? renderExercisesTab(items, s)
        : key === "giao_trinh" && s.id === "mh6-01"
          ? renderEnglishDownloads(items, s)
          : items.length
          ? renderItems(key, items, s)
          : emptyState(key);
    if (key === "bai_tap") {
      box.querySelectorAll(".exg-body").forEach((b) => {
        b.hidden = true;
      });
      box.querySelectorAll(".exgroup.is-open").forEach((r) => r.classList.remove("is-open"));
      box.querySelectorAll(".exg-head").forEach((h) => h.setAttribute("aria-expanded", "false"));
      box.querySelectorAll(".ex-chrow-body").forEach((b) => {
        b.hidden = true;
      });
      box.querySelectorAll(".ex-chrow.is-open").forEach((r) => r.classList.remove("is-open"));
      box.querySelectorAll(".ex-chrow-head").forEach((h) => h.setAttribute("aria-expanded", "false"));
      if (silent) {
        const groups = box.querySelectorAll(".exgroup");
        openGroups.forEach((i) => {
          const g = groups[i];
          if (!g) return;
          g.classList.add("is-open");
          const b = g.querySelector(".exg-body");
          if (b) b.hidden = false;
          const h = g.querySelector(".exg-head");
          if (h) h.setAttribute("aria-expanded", "true");
        });
        const rows = box.querySelectorAll(".ex-chrow");
        openRows.forEach((i) => {
          const r = rows[i];
          if (!r) return;
          r.classList.add("is-open");
          const b = r.querySelector(".ex-chrow-body");
          if (b) b.hidden = false;
          const h = r.querySelector(".ex-chrow-head");
          if (h) h.setAttribute("aria-expanded", "true");
        });
      }
      /* v286 — Ôn câu khó: lọc đang bật theo môn thì áp lại ngay sau khi dựng */
      const hardModeNow = exHardFilterMode(s.id);
      if (hardModeNow !== "off") exHardApplyFilter(box, s.id, hardModeNow);
      if (exExamDangMo(s.id)) exApplyExamView(s.id);
    }
    if (silent && savedScroll !== null) {
      window.scrollTo(0, savedScroll);
    }
    if (key === "bach_khoa") {
      attachBkDragReorder(
        box.querySelector(".bk-topics"),
        ".bk-topic",
        `whindel_bk_topic_order_${s.id}`
      );
    }
    if (!silent && box.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.animate(
        [
          { opacity: 0, transform: "translateY(3px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 200, easing: "ease" }
      );
    }
  }

  function renderItems(key, items, s) {
    if (key === "bach_khoa") return renderBkList(items, s);
    if (key === "giao_trinh") return items.map(renderTextbook).join("");
    if (key === "cong_thuc") return renderFormulasTab(items, s);
    if (key === "ky_hieu") return renderSymbolsTab(items, s);
    if (key === "bai_tap") return items.map(renderExercise).join("");
    return "";
  }

  /* ---------- Bộ lọc Công thức / Ký hiệu ---------- */
  function filtersFor(sid, key) {
    const all = state.filters[sid] || (state.filters[sid] = {});
    return all[key] || (all[key] = {});
  }

  function chipRow(label, field, options, current, s, key) {
    return `<div class="filter-row">
      <span class="filter-label">${esc(label)}</span>
      <div class="chips ${options.length > 3 || options.some((o) => String(o.label).length > 12) ? "chips-cols2" : "chips-cols3"}">
        ${options
          .map(
            (o) => `<button type="button" class="chip${o.value === current ? " is-on" : ""}"
              data-subject="${esc(s.id)}" data-tab="${esc(key)}" data-filter="${esc(field)}"
              data-value="${esc(o.value)}" aria-pressed="${o.value === current}">
              <span class="chip-label">${esc(o.label)}</span>${o.n != null ? `<span class="chip-n">${o.n}</span>` : ""}
            </button>`
          )
          .join("")}
      </div>
    </div>`;
  }

  function fmtFormula(text) {
    return esc(text)
      .replace(/_([A-Za-z0-9À-ỹΔđαπ]+)/gu, "<sub>$1</sub>")
      .replace(/\^([0-9]+)/g, "<sup>$1</sup>");
  }

  // Công thức trong câu hỏi/phương án: ký hiệu ngắn (1-3 chữ + chỉ số dưới 1-4 ký tự) dùng font STIX
  // như mục Công thức và không nhảy dòng giữa cụm; giới hạn này tránh đụng từ tiếng Anh có "_".
  function fmtExText(text) {
    const t = String(text == null ? "" : text);
    // v324: chỉ số dưới chỉ nhận khi ký hiệu đứng đầu từ — "stopped_buy" (2 chỗ trống) hay =TÊN_HÀM không còn bị hạ "buy"/"HÀM" xuống chỉ số.
    const hasSub = /(?<![A-Za-zÀ-ỹα-ωΑ-Ω0-9_])[A-Za-zα-ωΑ-Ω]{1,3}_[A-Za-zÀ-ỹ0-9]{1,4}(?![A-Za-zÀ-ỹ0-9])/.test(t);
    const hasEq = /(^|\s)[A-Za-zα-ωΑ-Ω]{1,3}\s*(=|≥|≤)/.test(t);
    const words = t.trim().split(/\s+/).filter(Boolean).length;
    if (t.length <= 64 && words <= 10 && (hasSub || hasEq) && !/[.!?]\s/.test(t.trim())) {
      return `<span class="fml">${fmtFormula(t)}</span>`;
    }
    let html = esc(t)
      .replace(/\n+/g, "<br>")
      .replace(/((?<![A-Za-zÀ-ỹα-ωΑ-Ω0-9_])[A-Za-zα-ωΑ-Ω]{1,3}_[A-Za-zÀ-ỹ0-9]{1,4}(?![A-Za-zÀ-ỹ0-9]))/g, (m) =>
        `<span class="fml">${m.replace(/_([A-Za-zÀ-ỹ0-9]{1,4})/, "<sub>$1</sub>")}</span>`
      );
    // Câu sắp xếp đoạn hội thoại (a. "…" b. "…" …): mỗi muc a–e xuống dòng riêng cho dễ đọc.
    // Chỉ áp dụng khi có ít nhất 3 muc a–e đứng đầu câu trích dẫn, tránh đụng văn xuôi thường.
    if ((t.match(/\b[a-e]\.\s*["“]/g) || []).length >= 3) {
      html = html.replace(/\s+([a-e]\.\s*(?:&quot;|“))/g, "<br>$1");
    }
    return html;
  }

  // Ký hiệu/công thức trong thân bài Bách Khoa & Giáo trình: font STIX như mục Công thức.
  // Dòng ngắn mở đầu bằng ký hiệu rồi dấu =/≤/≥ thì cả dòng là công thức; văn xuôi chỉ bọc từng cụm ký hiệu.
  function fmtBkText(text) {
    const t = String(text == null ? "" : text);
    const trimmed = t.trim();
    if (
      trimmed.length <= 90 &&
      /^\s*(?:[A-Za-zα-ωΑ-ΩΔΣ]{1,4}(?:\([^)]{0,12}\))?(?:_[A-Za-zÀ-ỹ0-9]{1,4}|[₀-₉⁰-⁹²³¹]+)?\s*(?:=|≤|≥))/.test(t) &&
      !/[.!?]\s/.test(trimmed)
    ) {
      return `<span class="fml">${fmtFormula(t)}</span>`;
    }
    return esc(t)
      .replace(/((?<![A-Za-zÀ-ỹα-ωΑ-Ω0-9_])[A-Za-zα-ωΑ-Ω]{1,3}_[A-Za-zÀ-ỹ0-9]{1,4}(?![A-Za-zÀ-ỹ0-9]))/g, (m) =>
        `<span class="fml">${m.replace(/_([A-Za-zÀ-ỹ0-9]{1,4})/, "<sub>$1</sub>")}</span>`
      )
      .replace(/([A-Za-zα-ωΑ-Ω]+[₀-₉⁰-⁹²³¹]+)/g, '<span class="fml">$1</span>')
      .replace(/\b(cos|sin|tan)φ(?![A-Za-zÀ-ỹ])/g, '<span class="fml">$1φ</span>');
  }

  // Giải thích bài tập An toàn điện: cụm công thức/ký hiệu (biến có chỉ số dưới, phương trình,
  // bất đẳng thức, phân số, chữ Hy Lạp) dùng font STIX (.fml) như mục Công thức; văn xuôi giữ nguyên.
  // Cụm chỉ được bọc khi có yếu tố mạnh (chỉ số dưới, toán tử, dấu gạch chéo, chữ Hy Lạp) để
  // không đụng số/chữ thường trong câu chữ. Dấu câu cuối cụm (, . ; :) nằm ngoài span công thức.
  function fmtSafetyWhy(text) {
    const t = String(text == null ? "" : text);
    const parts = t.split(/(\s+)/);
    const isStrong = (core) =>
      /(?<![A-Za-zÀ-ỹα-ωΑ-Ω0-9_])[A-Za-zα-ωΑ-Ω]{1,3}_[A-Za-zÀ-ỹ0-9]{1,4}/.test(core) ||
      /^[=≤≥≈<>+\-−×·\/^]$/.test(core) ||
      /^[α-ωΑ-Ω]$/.test(core) ||
      (/^[A-Za-zÀ-ỹ0-9]{1,6}\/[A-Za-zÀ-ỹ0-9]{1,6}$/.test(core) && !/[À-ỹ]{2,}/.test(core.replace(/^[A-Za-z0-9]+/, "")));
    const isWeak = (core) =>
      /^[A-Za-zα-ωΑ-Ω]$/.test(core) ||
      /^\d+(?:[.,]\d+)?$/.test(core) ||
      /^(?:mA|kV|V|A|Ω|kΩ|ms|s|m|cm|mm|%|Hz|kHz)$/.test(core) ||
      /^[α-ωΑ-Ω]$/.test(core);
    const coreOf = (w) => w.replace(/^[“"'(]+/, "").replace(/[,.;:]+$/, "");
    let start = -1;
    let strong = false;
    let out = "";
    const flush = (endIdx) => {
      if (start < 0) return;
      const seg = parts.slice(start, endIdx);
      // Tách khoảng trắng cuối cụm và dấu câu cuối của từ cuối cụm ra ngoài span
      let tail = "";
      while (seg.length && /^\s+$/.test(seg[seg.length - 1])) tail = seg.pop() + tail;
      const last = seg[seg.length - 1];
      if (last && /[,.;:]+$/.test(last)) {
        const m = last.match(/[,.;:]+$/);
        tail = m[0] + tail;
        seg[seg.length - 1] = last.slice(0, -m[0].length);
      }
      out += strong ? `<span class="fml">${fmtFormula(seg.join(""))}</span>${esc(tail)}` : esc(seg.join("")) + esc(tail);
      start = -1;
      strong = false;
    };
    for (let i = 0; i < parts.length; i++) {
      const tok = parts[i];
      if (!tok) continue;
      if (/^\s+$/.test(tok)) {
        if (start < 0) out += esc(tok);
        continue;
      }
      const core = coreOf(tok);
      const s = isStrong(core);
      const w = s || isWeak(core);
      if (w) {
        if (start < 0) {
          start = i;
          strong = s;
        } else strong = strong || s;
      } else {
        flush(i);
        out += esc(tok);
      }
    }
    flush(parts.length);
    return out;
  }

  const FORMULA_NOTES = {
    "Thường dùng": "Những công thức hay gặp nhất khi giải bài, kiểm tra hiện trường và đọc giáo trình.",
    "Cơ thể người": "Các đại lượng quyết định mức nguy hiểm: điện trở người, điện áp tiếp xúc và ngưỡng dòng.",
    "Chạm điện": "Tính dòng qua người theo từng dạng chạm: hai cực, một cực mạng IT, mạng TT/TN, chạm dây N và điện áp bước.",
    "Nối đất – TT/TN/IT": "Điện trở nối đất, điều kiện cắt mạch và điện trở cọc — nền tảng để chọn bảo vệ.",
    "Thiết bị bảo vệ": "Chọn aptomat, RCD và dây PE theo IEC 60364; kiểm tra lại với quy định hiện hành khi làm hồ sơ.",
  };

  function formulaNoteText(count, active) {
    return FORMULA_NOTES[active]
      ? `${count} công thức · ${FORMULA_NOTES[active]}`
      : `${count} công thức · Nhóm ${active}.`;
  }

  function formulaGroups(items) {
    const groups = [];
    items.forEach((it) => {
      const g = it.group || "Khác";
      if (!groups.includes(g)) groups.push(g);
    });
    const first = groups.indexOf("Thường dùng");
    if (first > 0) groups.unshift(groups.splice(first, 1)[0]);
    return groups;
  }

  function formulaFilterRows(items, active, s) {
    const groups = formulaGroups(items);
    const options = groups.map((g) => ({
      value: g,
      label: g,
      n: items.filter((it) => (it.group || "Khác") === g).length,
    }));
    return chipRow("Nhóm công thức", "group", options, active, s, "cong_thuc");
  }

  function renderFormulaList(items, group) {
    return items
      .filter((it) => (it.group || "Khác") === group)
      .map(renderFormula)
      .join("");
  }

  function renderFormulasTab(items, s) {
    const conf = filtersFor(s.id, "cong_thuc");
    const groups = formulaGroups(items);
    const active = groups.includes(conf.group) ? conf.group : groups[0];
    conf.group = active;
    const count = items.filter((it) => (it.group || "Khác") === active).length;
    return `
      ${groups.length > 1 ? `<div class="filter-block" id="formulaFilters">${formulaFilterRows(items, active, s)}</div>` : ""}
      <p class="filter-note" id="formulaNote">${esc(formulaNoteText(count, active))}</p>
      <div class="formula-list" id="formulaList">${renderFormulaList(items, active)}</div>`;
  }

  const DIAGRAMS = [
    {
      key: "nguyen_li",
      label: "Nguyên lí",
      note: "Thể hiện chức năng và quan hệ điện; không thể hiện vị trí lắp đặt thực tế.",
    },
    {
      key: "noi_day",
      label: "Nối dây",
      note: "Thể hiện đầu cực, số cực và cách nối dây thực tế trong tủ hoặc sau thiết bị.",
    },
    {
      key: "don_tuyen",
      label: "Đơn tuyến",
      note: "Một nét đại diện cả hệ ba pha; dùng để đọc tủ phân phối, trạm biến áp và tuyến cáp.",
    },
    {
      key: "mat_bang",
      label: "Mặt bằng",
      note: "Thể hiện vị trí thiết bị trên mặt bằng công trình theo hồ sơ thiết kế điện tại Việt Nam; đối chiếu TCVN 7922:2008 (IEC 60617:2002), chưa gắn mã số từng ký hiệu.",
    },
  ];

  const SYMBOL_SHEETS = [
    {
      key: "day_dan",
      label: "Dây dẫn và đầu cực",
      note: "Quy ước dây pha, trung tính, bảo vệ; cách ghi số cực và điểm đấu trên bản vẽ.",
    },
    {
      key: "ma_tham_chieu",
      label: "Mã tham chiếu thiết bị",
      note: "Mã chữ đặt cạnh ký hiệu để nhận diện thiết bị trong tủ và trên hồ sơ (IEC 81346).",
    },
    {
      key: "bao_ve",
      label: "Đóng cắt và bảo vệ",
      note: "Aptomat, RCD/RCBO, contactor, rơ-le nhiệt, cầu chì, chống sét; chú ý số cực và chiều đấu.",
    },
    {
      key: "do_luong",
      label: "Đo lường và điều khiển",
      note: "Mạch đo, nút bấm, công tơ; phân biệt cực vào – ra và tỉ số biến dòng, biến điện áp.",
    },
    {
      key: "mau_mach",
      label: "Phần tử mạch điện",
      note: "Điện trở, tụ điện, cuộn cảm, nguồn điện — ký hiệu dùng khi vẽ mạch nguyên lí môn Mạch điện.",
    },
    {
      key: "chieu_sang",
      label: "Chiếu sáng, ổ cắm và quạt",
      note: "Đồ dùng điện thường gặp: đèn, chuông, quạt, công tắc, ổ cắm; xem kèm cực L/N/PE.",
    },
    {
      key: "dong_luc",
      label: "Động lực và biến đổi",
      note: "Động cơ, máy biến áp, máy phát, tụ bù, tải nhiệt và điều hòa; chú ý cực, chiều quay, dòng định mức.",
    },
    {
      key: "tu_dien",
      label: "Tủ điện, thanh cái và nối đất",
      note: "Tủ phân phối, thanh cái, cáp và hệ nối đất; đọc theo một nét khi xem sơ đồ tổng.",
    },
    {
      key: "mat_bang",
      label: "Thiết bị trên mặt bằng",
      note: "Ký hiệu thiết bị điện trên bản vẽ mặt bằng công trình theo hồ sơ thiết kế Việt Nam; đối chiếu TCVN 7922:2008 (IEC 60617:2002).",
    },
  ];

  function symbolFilterRows(items, diagram, s) {
    const diagrams = DIAGRAMS.filter((d) => items.some((x) => x.diagram === d.key));
    const options = diagrams.map((d) => ({
      value: d.key,
      label: d.label,
      n: items.filter((x) => x.diagram === d.key).length,
    }));
    return chipRow("Loại sơ đồ", "diagram", options, diagram, s, "ky_hieu");
  }

  function renderSymbolSheet(sheet, list, no) {
    if (!list.length) return "";
    return `<section class="sym-sheet">
      <div class="sym-sheet-head">
        <span class="sym-sheet-no">Bảng ${String(no).padStart(2, "0")}</span>
        <h3>${esc(sheet.label)}</h3>
        <span class="sym-sheet-count">${list.length} ký hiệu</span>
      </div>
      <p class="sym-sheet-note">${esc(sheet.note)}</p>
      <div class="sym-thead"><span>Ký hiệu</span><span>Tên thiết bị — ghi chú</span></div>
      ${list.map(renderSymbol).join("")}
    </section>`;
  }

  function renderSymbolPanel(items, diagram, query) {
    let pool = items.filter((x) => x.diagram === diagram);
    if (query && String(query).trim()) {
      pool = pool.filter((x) => symbolMatchesQuery(x, query));
      if (!pool.length) {
        return `<p class="filter-note sym-search-empty">Không tìm thấy ký hiệu nào cho “${esc(query)}” trong sơ đồ này. Gõ tên khác hoặc bấm ✕ để xóa tìm kiếm.</p>`;
      }
    }
    let no = 0;
    const known = new Set(SYMBOL_SHEETS.map((sh) => sh.key));
    const sheets = SYMBOL_SHEETS.map((sheet) => {
      const list = pool.filter((x) => (x.sheet || "khac") === sheet.key);
      if (!list.length) return "";
      no += 1;
      return renderSymbolSheet(sheet, list, no);
    }).join("");
    const extra = pool.filter((x) => !known.has(x.sheet || ""));
    const tail = extra.length
      ? renderSymbolSheet(
          {
            label: "Ký hiệu khác",
            note: "Các ký hiệu chưa xếp vào bảng chuyên dụng; đối chiếu tiêu chuẩn trước khi dùng.",
          },
          extra,
          no + 1
        )
      : "";
    return sheets + tail;
  }

  /* v236 — Tim kiem trong tab Ky hieu: bo dau tieng Viet + khop gan dung theo token.
     Chi loc trong so do dang chon; du lieu lay tu catalog ky_hieu trung tam (docs.json). */
  function normalizeSearchText(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, " ");
  }

  function symbolMatchesQuery(item, query) {
    const tokens = normalizeSearchText(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return true;
    const hay = normalizeSearchText(
      [item.symbol, item.name, item.note, item.standard, item.sheet].join(" ")
    );
    const hayFlat = hay.replace(/ /g, "");
    return tokens.every((tok) => hay.includes(tok) || hayFlat.includes(tok.replace(/ /g, "")));
  }

  function symbolSearchBox(s, conf) {
    const q = conf.search || "";
    return `
      <div class="sym-search" role="search">
        <input id="symbolSearch" data-subject="${esc(s.id)}" type="search" autocomplete="off"
          placeholder="Tìm ký hiệu theo tên, mã, từ khóa…"
          aria-label="Tìm ký hiệu trong sơ đồ đang chọn" value="${esc(q)}">
        <button type="button" id="symbolSearchClear" class="sym-search-clear" aria-label="Xóa nội dung tìm kiếm"${q ? "" : " hidden"}>✕</button>
      </div>`;
  }

  function renderSymbolsTab(items, s) {
    const conf = filtersFor(s.id, "ky_hieu");
    const diagrams = DIAGRAMS.filter((d) => items.some((x) => x.diagram === d.key));
    if (!diagrams.length) {
      const norm = items.map((x) => (x.diagram ? x : { ...x, diagram: "nguyen_li" }));
      return `${symbolSearchBox(s, conf)}<div id="symbolPanel">${renderSymbolPanel(norm, "nguyen_li", conf.search)}</div>`;
    }
    const diagram = diagrams.some((d) => d.key === conf.diagram) ? conf.diagram : diagrams[0].key;
    conf.diagram = diagram;
    const d = DIAGRAMS.find((x) => x.key === diagram);
    return `
      ${diagrams.length > 1 ? `<div class="filter-block" id="symbolFilters">${symbolFilterRows(items, diagram, s)}</div>` : ""}
      ${symbolSearchBox(s, conf)}
      <p class="filter-note" id="symbolNote">${esc(d ? d.note : "")}</p>
      <div id="symbolPanel">${renderSymbolPanel(items, diagram, conf.search)}</div>`;
  }

  function symbolSvg(id, diagram) {
    const lib = window.DIEN_SYMBOLS || {};
    const v = lib[id];
    if (!v) return "";
    if (typeof v === "string") return v;
    return v[diagram] || v.nguyen_li || "";
  }

  /* Đổi bộ lọc tại chỗ — không dựng lại cả tab, giữ nguyên vị trí đang đọc. */
  document.addEventListener("click", (e) => {
    const clearBtn = e.target.closest("#symbolSearchClear");
    if (clearBtn) {
      const wrap = clearBtn.closest(".sym-search");
      const input = wrap ? wrap.querySelector("#symbolSearch") : null;
      const sid = input ? input.dataset.subject : "";
      const s2 = subjectById(sid);
      const d2 = state.docs[sid];
      if (s2 && d2 && input) {
        const conf2 = filtersFor(sid, "ky_hieu");
        conf2.search = "";
        input.value = "";
        clearBtn.hidden = true;
        const items2 = Array.isArray(d2.ky_hieu) ? d2.ky_hieu : [];
        const diagrams2 = DIAGRAMS.filter((x) => items2.some((it) => it.diagram === x.key));
        const diagram2 = diagrams2.some((x) => x.key === conf2.diagram)
          ? conf2.diagram
          : diagrams2.length
            ? diagrams2[0].key
            : "nguyen_li";
        const panel2 = document.getElementById("symbolPanel");
        if (panel2) panel2.innerHTML = renderSymbolPanel(items2, diagram2, "");
        input.focus();
      }
      return;
    }
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    e.preventDefault();
    const sid = chip.dataset.subject;
    const key = chip.dataset.tab;
    const field = chip.dataset.filter;
    const value = chip.dataset.value;
    const s = subjectById(sid);
    const d = state.docs[sid];
    if (!s || !d) return;
    const items = Array.isArray(d[key]) ? d[key] : [];
    const conf = filtersFor(sid, key);
    conf[field] = value;

    if (key === "cong_thuc") {
      const groups = formulaGroups(items);
      const active = groups.includes(value) ? value : groups[0];
      conf.group = active;
      const host = document.getElementById("formulaFilters");
      if (host) host.innerHTML = formulaFilterRows(items, active, s);
      const note = document.getElementById("formulaNote");
      if (note) {
        const count = items.filter((it) => (it.group || "Khác") === active).length;
        note.textContent = formulaNoteText(count, active);
      }
      const list = document.getElementById("formulaList");
      if (list) list.innerHTML = renderFormulaList(items, active);
    } else if (key === "ky_hieu") {
      const diagrams = DIAGRAMS.filter((x) => items.some((it) => it.diagram === x.key));
      const diagram = diagrams.some((x) => x.key === conf.diagram) ? conf.diagram : diagrams[0].key;
      conf.diagram = diagram;
      const host = document.getElementById("symbolFilters");
      if (host) host.innerHTML = symbolFilterRows(items, diagram, s);
      const note = document.getElementById("symbolNote");
      const dm = DIAGRAMS.find((x) => x.key === diagram);
      if (note) note.textContent = dm ? dm.note : "";
      const panel = document.getElementById("symbolPanel");
      if (panel) panel.innerHTML = renderSymbolPanel(items, diagram, conf.search);
    }
  });

  /* v236 — Go vao o tim kiem ky hieu: loc ngay trong so do dang chon, chi dung lai panel. */
  document.addEventListener("input", (e) => {
    if (e.target.id !== "symbolSearch") return;
    const input = e.target;
    const sid = input.dataset.subject || "";
    const s = subjectById(sid);
    const d = state.docs[sid];
    if (!s || !d) return;
    const conf = filtersFor(sid, "ky_hieu");
    conf.search = input.value;
    const clearBtn = document.getElementById("symbolSearchClear");
    if (clearBtn) clearBtn.hidden = !input.value;
    const items = Array.isArray(d.ky_hieu) ? d.ky_hieu : [];
    const diagrams = DIAGRAMS.filter((x) => items.some((it) => it.diagram === x.key));
    const diagram = diagrams.some((x) => x.key === conf.diagram)
      ? conf.diagram
      : diagrams.length
        ? diagrams[0].key
        : "nguyen_li";
    const panel = document.getElementById("symbolPanel");
    if (panel) panel.innerHTML = renderSymbolPanel(items, diagram, conf.search);
  });

  /* v244 — Nut tai giao trinh Tieng Anh: sinh file .txt tu catalog roi tai ve may. */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-dl-all]");
    if (!btn) return;
    const sid = btn.dataset.subject || "mh6-01";
    const book = (state.docs[sid]?.giao_trinh || [])[0];
    if (!book) return;
    if (btn.hasAttribute("data-dl-all")) {
      downloadTextFile("tieng-anh-giao-trinh.txt", englishBookText(book));
    }
  });

  function renderFormula(f) {
    const vars = Array.isArray(f.vars) ? f.vars : [];
    return `
      <article class="formula-card">
        <div class="formula-head">
          <h3>${esc(f.title)}</h3>
          ${f.ref ? `<span class="formula-ref">${esc(f.ref)}</span>` : ""}
        </div>
        <div class="formula">${fmtFormula(f.formula)}</div>
        ${vars.length ? `<ul class="vars">${vars.map((v) => `
          <li>
            <span><span class="sym">${fmtFormula(v.s)}</span> — ${esc(v.name)}</span>
            <span class="unit">${esc(v.unit)}</span>
          </li>`).join("")}</ul>` : ""}
        ${f.note ? `<p class="formula-note">${esc(f.note)}</p>` : ""}
      </article>`;
  }

  function renderSymbol(sy) {
    const svg = symbolSvg(sy.symbol, sy.diagram);
    return `
      <div class="sym-row">
        <div class="sym-cell">${svg || `<span class="glyph-fallback">${esc((sy.name || "?").slice(0, 2))}</span>`}</div>
        <div class="sym-info">
          <div class="sym-title">
            <h4>${esc(sy.name)}</h4>
            ${sy.standard ? `<span class="sym-std">${esc(sy.standard)}</span>` : ""}
          </div>
          ${sy.note ? `<p>${esc(sy.note)}</p>` : ""}
        </div>
      </div>`;
  }

  function emptyState(key) {
    return `
      <div class="empty">
        <div class="ico">${key === "bach_khoa" ? icon("book") : key === "bai_tap" ? icon("pencil") : key === "cong_thuc" ? icon("calculator") : key === "ky_hieu" ? icon("bolt") : icon("clipboard")}</div>
        <h3>Đang cập nhật</h3>
        <p>${esc(EMPTY_TEXT[key] || "Chưa có tài liệu.")}</p>
      </div>`;
  }

  Object.assign(APP, { emptyState, fmtBkText, fmtExText, fmtSafetyWhy, renderSubject, renderTabContent, symbolSvg });
})();
