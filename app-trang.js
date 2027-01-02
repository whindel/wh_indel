/* Các trang chung: Tìm kiếm, Giới thiệu, Tra cứu, Lắp đặt, Sơ đồ, Dụng cụ (bản dự phòng), danh sách môn.
   Tách từ app.js (v341). Các tệp app-*.js đưa hàm dùng chung qua window.APP; thứ tự nạp ở danh-sach-tep.mjs. */
(() => {
  "use strict";
  const APP = window.APP;
  const { colorIcon, esc, iconSvg, norm, state, view } = APP;
  /* hàm ở tệp nạp sau: gọi qua APP lúc chạy */
  const attachBkDragReorder = (...a) => APP.attachBkDragReorder(...a),
    bkStoredOrder = (...a) => APP.bkStoredOrder(...a);

  function renderComingSoon(title) {
    document.title = `${title} · wh indel`;
    view.innerHTML = `
      <section class="ui-card fade soon-card">
        <h1>${esc(title)}</h1>
        <p class="ui-note">Đang phát triển — mục này chưa dùng được.</p>
        <p><a class="ui-home-link" href="#/">← Về trang chủ</a></p>
      </section>`;
  }

  function renderGlobalSearch() {
    document.title = "Tìm kiếm · wh indel";
    view.innerHTML = `
      <section class="hero compact fade">
        <div class="hero-body"><div class="hero-main">
          <p class="eyebrow">Ứng dụng</p><h1>Tìm kiếm toàn app</h1>
          <p class="sub">Tìm môn học, hoặc hỏi cách làm trong Writer, Calc, Impress</p>
        </div></div>
      </section>
      <div class="search-box fade">
        <span class="search-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></span>
        <input id="gq" type="search" inputmode="search" autocomplete="off" placeholder="Ví dụ: an toàn, MH5, gộp ô…" aria-label="Tìm toàn app" />
      </div>
      <div id="gList" class="subject-list fade"></div>`;
    const input = view.querySelector("#gq");
    const list = view.querySelector("#gList");
    const draw = () => {
      const q = (input.value || "").trim().toLowerCase();
      const hits = state.subjects.filter(
        (s) => !q || (s.name || "").toLowerCase().includes(q) || (s.code || "").toLowerCase().includes(q) || (s.id || "").toLowerCase().includes(q)
      );
      const cach = window.TINHOC && q.length >= 2 ? window.TINHOC.hits(q, 5) : [];
      const cachHtml = cach.length ? `<h2 class="th-h2">Cách làm trong phần mềm văn phòng</h2><div class="th-list">${cach.map((h) => `<a class="th-row" href="${h.href}"><span><b>${esc(h.title)}</b><small>${esc(h.app === "Chung" ? "Cả ba phần mềm" : h.app)}</small></span><i aria-hidden="true">›</i></a>`).join("")}</div>` : "";
      list.innerHTML = (hits.length
        ? hits
            .map(
              (s) =>
                `<a class="ui-card g-hit" href="#/subject/${encodeURIComponent(s.id)}"><b>${esc(s.name)}</b><span class="ui-note">${esc(s.code || "")} · ${s.credits || ""} tín chỉ</span></a>`
            )
            .join("")
        : `<p class="ui-note">Không thấy môn nào khớp “${esc(input.value)}”.</p>`) + cachHtml;
    };
    input.addEventListener("input", draw);
    draw();
    input.focus();
  }

  function renderAbout() {
    const m = state.meta || {};
    document.title = "Giới thiệu · wh indel";
    view.innerHTML = `
      <section class="hero compact fade">
        <div class="hero-body"><div class="hero-main">
          <p class="eyebrow">Ứng dụng</p><h1>Giới thiệu</h1>
          <p class="sub">wh indel · Study &amp; Lookup — Điện Công Nghiệp DNTEC</p>
        </div></div>
      </section>
      <section class="ui-card fade">
        <h2>Về app này</h2>
        <p class="ui-note">${m.totalSubjects || 31} môn · ${m.totalCredits || 97} tín chỉ. Chạy không cần mạng sau lần mở đầu; mọi tiến độ, câu sai, bài thi lưu ngay trên máy bạn.</p>
      </section>
      <section class="ui-card fade">
        <h2>Mục lục có gì</h2>
        <ul class="wiring-steps">
          <li><b>Hôm nay</b> — trang chủ (việc nên làm tiếp, câu cần ôn, lịch hôm nay), Luyện thi, Đồng hồ tập trung 25/5 hoặc 50/10, Thời khóa biểu của lớp lấy từ trang trường, Lịch âm – dương có ngày lễ Việt Nam và ghi chú lịch học, lịch thi.</li>
          <li><b>Học tập</b> — 31 môn, Tiến độ &amp; kế hoạch 6 học kỳ, Sổ tay thuật ngữ Việt – Anh, Tin học văn phòng (hỏi cách làm trong LibreOffice, bài tập có đáp án).</li>
          <li><b>Nghề điện</b> — Dụng cụ nghề, Sơ đồ &amp; đi dây, Tính toán, Ký hiệu điện, Xưởng &amp; an toàn.</li>
          <li><b>Bàn vẽ điện</b> — một lối vào; chọn chế độ (sơ đồ, mặt bằng, mô phỏng, logic, Ladder, máy tính, bài tập) ở thanh trên cùng bàn vẽ.</li>
        </ul>
        <h2>Thao tác nhanh</h2>
        <ul class="wiring-steps">
          <li>Nút Mục lục ở góc trái; đóng bằng nút ✕, chạm ra ngoài, phím Esc hoặc nút Back của điện thoại.</li>
          <li>Giữ lâu thẻ môn rồi kéo để sắp xếp lại danh sách môn.</li>
          <li>Đồng hồ tập trung vẫn chạy khi bạn sang trang khác — xem giờ ở ô nhỏ trên thanh đầu trang.</li>
          <li>Điện thoại bật “Giảm chuyển động” thì app tắt hiệu ứng trượt.</li>
        </ul>
        <p class="ui-note">Tuỳ chỉnh màu, phong cách và cỡ chữ ở mục Giao diện.</p>
        <p><a class="ui-home-link" href="#/">← Về trang chủ</a></p>
      </section>`;
  }
  function hubRow(route, ico, label, desc, badge) {
    return `<a class="hub-row" href="${route}"><span class="hub-ico" aria-hidden="true">${iconSvg(ico)}</span><span class="hub-body"><b>${label}</b>${desc ? `<small>${desc}</small>` : ""}</span>${badge ? `<span class="drawer-badge">${badge}</span>` : `<span class="hub-chev" aria-hidden="true">›</span>`}</a>`;
  }
  function hubGroup(title, rows) {
    return `<section class="hub-group fade"><h2>${title}</h2>${rows}</section>`;
  }
  const TRA_CUU_GROUPS = [
    {
      key: "tinh-toan",
      title: "Tính toán & chọn thiết bị",
      rows: [
        ["#/ve-tinh-toan", "calc", "Máy tính điện tử", "Ohm, mã màu điện trở, chia áp, LED, RC, song song", ""],
        ["#/tra-day", "ruler", "Bảng tra dây & aptomat", "Dòng cho phép theo tiết diện, chọn aptomat theo tải", "Đang phát triển"],
        ["#/don-vi", "percent", "Đơn vị & quy đổi", "V, A, Ω, W, kW, var, VA và cách quy đổi nhanh", "Đang phát triển"],
      ],
    },
    {
      key: "ly-thuyet",
      title: "Tra cứu lý thuyết",
      rows: [
        ["#/cam-nang", "clip", "Cẩm nang công thức", "Công thức điện kèm đơn vị SI, tra nhanh ở xưởng", "Đang phát triển"],
        ["#/ky-hieu", "zap", "Ký hiệu điện", "Tra ký hiệu theo nguyên lí, đơn tuyến, mặt bằng, nối dây", ""],
        ["#/thuat-ngu", "book", "Sổ tay thuật ngữ", "Thuật ngữ nghề điện Việt – Anh, giải thích ngắn", ""],
      ],
    },
    {
      key: "xuong",
      title: "Xưởng & an toàn",
      rows: [
        ["#/dung-cu", "wrench", "Dụng cụ nghề", "VOM, ampe kìm, bút thử, tua vít cách điện — công dụng và lỗi cần tránh", ""],
        ["#/do-dien", "activity", "Đo nguội & đo nóng", "Thang đo VOM/ampe kìm, lỗi đốt đồng hồ cần tránh", "Đang phát triển"],
        ["#/an-toan", "shield", "An toàn & PPE", "Cắt nguồn, bút thử, LOTO, bảo hộ lao động", "Đang phát triển"],
        ["#/5s", "clip", "Checklist 5S xưởng", "Sàng lọc–sắp xếp–sạch sẽ–săn sóc–sẵn sàng", "Đang phát triển"],
        ["#/sua-loi", "gear", "Sửa lỗi nhanh", "Cây chẩn đoán tủ điện: mất nhánh, MCB/RCCB nhảy lặp lại", "Đang phát triển"],
      ],
    },
  ];
  function renderTraCuu(sub) {
    const g = TRA_CUU_GROUPS.find((x) => x.key === sub);
    document.title = (g ? g.title + " · " : "") + "Tra cứu nghề · wh indel";
    const hero = `<section class="hero compact fade"><div class="hero-body"><div class="hero-main">
        <p class="eyebrow">Nghề điện</p><h1>${g ? esc(g.title) : "Tra cứu nghề"}</h1>
        <p class="sub">${g ? "Bấm vào từng mục để xem; mục ghi “Đang phát triển” sẽ có ở bản sau" : "Tính toán · tra cứu · xưởng & an toàn"}</p>
      </div></div></section>`;
    const oneGroup = (gr) => hubGroup(gr.title, gr.rows.map((r) => hubRow(r[0], r[1], r[2], r[3], r[4] || undefined)).join(""));
    view.innerHTML = hero + (g ? oneGroup(g) : TRA_CUU_GROUPS.map(oneGroup).join(""));
  }

  /* ---------- mẫu thử: Phần mềm vẽ & Lắp đặt đi dây (mục riêng như Sơ đồ đấu dây) ---------- */
  const PHAN_MEM_GROUPS = [
    {
      name: "Mô phỏng mạch — tập đấu dây ảo trước khi đấu thật",
      items: [
        { name: "CADe_SIMU", desc: "Mô phỏng mạch điện động lực và điều khiển rơ-le — contactor ngay trên máy tính: khởi động động cơ, đảo chiều, sao–tam giác.", meta: "Môn: Trang bị điện, Lắp đặt điện công nghiệp · Windows" },
        { name: "EKTS", desc: "Mô phỏng mạch điện dùng trong đào tạo nghề, dựng mạch và xem linh kiện hoạt động trực quan.", meta: "Môn: Điện tử, Mạch điện · Windows" },
      ],
    },
    {
      name: "Vẽ sơ đồ kỹ thuật",
      items: [
        { name: "AutoCAD Electrical", desc: "Vẽ sơ đồ nguyên lý, sơ đồ nối dây và đơn tuyến theo ký hiệu IEC — bản vẽ tủ điện công nghiệp làm theo chuẩn này.", meta: "Môn: Vẽ điện · Windows" },
        { name: "QElectroTech", desc: "Phần mềm vẽ sơ đồ điện mã nguồn mở với thư viện ký hiệu lớn; thư viện ký hiệu của dự án 08-thư viện ký hiệu điện dựng từ nguồn QElectroTech.", meta: "Môn: Vẽ điện · Windows/Linux, miễn phí" },
      ],
    },
    {
      name: "Khí nén & lập trình PLC",
      items: [
        { name: "FluidSIM", desc: "Mô phỏng mạch khí nén, thủy lực và điều khiển điện khí nén trước khi đấu mạch thật.", meta: "Môn: Điều khiển điện khí nén · Windows" },
        { name: "TIA Portal", desc: "Lập trình PLC Siemens S7-1200: viết chương trình Ladder, mô phỏng trước khi nạp xuống PLC thật.", meta: "Môn: Lập trình PLC cơ bản/nâng cao · Windows" },
      ],
    },
  ];
  /* ---------- Bàn vẽ điện (spec 005): engine ở ve-kho.js + ve-studio.js ----------
     window.VE.render(route, view) được gọi từ router; bản vẽ cũ whindel_drawing_v1
     được ve-studio.js tự migration sang whindel_drawing_v2_so-do. */
  const LAP_DAT_GROUPS = [
    {
      name: "Nguồn điện",
      items: [
        { id: "nguon-mot-pha", ico: "home", title: "Hệ thống dây điện nguồn vào một pha", desc: "Công tơ → aptomat chính → RCCB/RCBO → tủ DB, xem sơ đồ mẫu", detail: true },
        { id: "ba-pha", ico: "zap", title: "Hệ thống dây điện nguồn ba pha đầu vào", desc: "Cấp nguồn 3 pha cho nhà xưởng và thiết bị công suất lớn" },
        { id: "db-chinh", ico: "layers", title: "Hệ thống dây điện tủ phân phối chính (DB)", desc: "Thanh cái, aptomat nhánh và phân chia tải toàn nhà" },
        { id: "sub-db", ico: "layers", title: "Đấu dây tủ phân phối phụ (Sub DB)", desc: "Tủ phụ cho từng tầng/khu vực, cấp từ DB chính" },
      ],
    },
    {
      name: "Đi dây điện trong nhà",
      items: [
        { id: "mot-phong", ico: "home", title: "Đi dây cho một phòng", desc: "Chiếu sáng + ổ cắm một phòng theo mạch nhánh chuẩn" },
        { id: "phong-doi", ico: "layers", title: "Đi dây phòng đôi", desc: "Hai phòng dùng chung tuyến nguồn, tách mạch riêng" },
        { id: "toan-nha", ico: "home", title: "Hệ thống dây điện toàn bộ ngôi nhà", desc: "Quy hoạch tuyến chính, hộp nối và mạch nhánh theo từng khu vực" },
        { id: "phong-ngu", ico: "book", title: "Đi dây phòng ngủ", desc: "Đèn, ổ cắm và công tắc cầu thang đầu giường" },
      ],
    },
  ];
  /* v329 — Mục lục gộp "Sơ đồ & đi dây": hai trang chuyển qua lại bằng thanh này */
  function sdSwitch(on) {
    return `<nav class="pref-seg sd-switch fade" aria-label="Sơ đồ & đi dây">${[["so-do", "Sơ đồ đấu dây"], ["lap-dat", "Lắp đặt & đi dây"]].map(([k, t]) => `<a class="pref-btn${k === on ? " is-on" : ""}" href="#/${k}"${k === on ? ' aria-current="page"' : ""}>${esc(t)}</a>`).join("")}</nav>`;
  }
  function renderLapDat(subId) {
    if (subId) {
      const found = LAP_DAT_GROUPS.flatMap((g) => g.items).find((it) => it.id === subId);
      if (found && found.detail) return renderSoDoDetail(found.detail);
      return renderComingSoon(found ? found.title : "Lắp đặt & đi dây");
    }
    document.title = "Lắp đặt & đi dây · wh indel";
    view.innerHTML = `
      <section class="hero compact fade"><div class="hero-body"><div class="hero-main">
        <p class="eyebrow">Nghề điện</p><h1>Lắp đặt &amp; đi dây</h1>
        <p class="sub">Hệ thống nguồn và đi dây trong nhà theo từng hạng mục</p>
      </div></div></section>
      ${sdSwitch("lap-dat")}
      ${LAP_DAT_GROUPS.map(
        (gr) =>
          `<section class="hub-group fade"><h2>${esc(gr.name)}</h2>${gr.items
            .map((it) => hubRow("#/lap-dat/" + it.id, it.ico || "wrench", it.title, it.desc, it.detail ? undefined : "Đang phát triển"))
            .join("")}</section>`
      ).join("")}`;
  }

  /* ---------- mẫu thử: Sơ đồ đấu dây (danh sách -> chi tiết) ---------- */
  function wiringSvg(kind) {
    const L = "#d92d20", N = "#2563eb", PE = "#0f7a38", K = "#20242a";
    const w = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
    const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
    const txt = (x, y, t, c) => `<text x="${x}" y="${y + 4}" font-size="12" font-weight="800" fill="${c}" text-anchor="middle">${t}</text>`;
    const lamp = (x, y) =>
      `<circle cx="${x}" cy="${y}" r="16" fill="#fff3bf" stroke="${K}" stroke-width="2"/><path d="M${x - 9} ${y - 9} L${x + 9} ${y + 9} M${x + 9} ${y - 9} L${x - 9} ${y + 9}" stroke="${K}" stroke-width="1.6"/>`;
    const spst = (x, y, on) =>
      `<rect x="${x}" y="${y}" width="54" height="30" rx="6" fill="#ffffff" stroke="${K}" stroke-width="2"/><line x1="${x + 10}" y1="${y + 22}" x2="${x + 34}" y2="${y + (on ? 10 : 6)}" stroke="${K}" stroke-width="2.4"/><circle cx="${x + 10}" cy="${y + 22}" r="3" fill="${K}"/><circle cx="${x + 44}" cy="${y + 22}" r="3" fill="${K}"/>`;
    let body = "";
    if (kind === "don") {
      body =
        txt(26, 50, "L", L) + txt(26, 130, "N", N) +
        w("M32 50 H120 V70", L) + spst(110, 48, true) +
        w("M164 70 H218 V60", L) + lamp(234, 60) +
        w("M250 60 H282 V130 H32", N) +
        dot(32, 50, L) + dot(32, 130, N);
    } else if (kind === "cau-thang") {
      const spdt = (x, sel) =>
        `<rect x="${x}" y="70" width="64" height="34" rx="6" fill="#ffffff" stroke="${K}" stroke-width="2"/>` +
        `<line x1="${x + 32}" y1="104" x2="${x + (sel === 0 ? 12 : 52)}" y2="70" stroke="${K}" stroke-width="2.4"/>` +
        `<circle cx="${x + 32}" cy="104" r="3.4" fill="${K}"/><circle cx="${x + 12}" cy="70" r="3" fill="${K}"/><circle cx="${x + 52}" cy="70" r="3" fill="${K}"/>`;
      body =
        txt(28, 42, "L", L) + txt(28, 150, "N", N) +
        w("M28 42 H82 V100", L) + spdt(50, 0) + spdt(186, 0) +
        w("M62 70 V34 H198 V70", L) +
        w("M102 70 V48 H238 V70", "#ea580c") +
        w("M218 104 V150 H150 V148", L) + lamp(150, 132) +
        w("M134 132 H28 V150", N) +
        dot(28, 42, L) + dot(28, 150, N);
    } else if (kind === "o-cam") {
      body =
        txt(24, 48, "L", L) + txt(24, 86, "N", N) + txt(24, 124, "PE", PE) +
        w("M32 48 H135 V82", L) + w("M32 86 H165 V88", N) + w("M32 124 H150 V131", PE) +
        `<rect x="110" y="52" width="84" height="84" rx="12" fill="#fff8e1" stroke="${K}" stroke-width="2.2"/>` +
        `<rect x="129" y="78" width="11" height="17" rx="4" fill="${K}"/><rect x="163" y="78" width="11" height="17" rx="4" fill="${K}"/>` +
        `<path d="M138 118 A14 12 0 0 0 166 118" fill="none" stroke="${K}" stroke-width="2.2"/>` +
        dot(32, 48, L) + dot(32, 86, N) + dot(32, 124, PE);
    } else if (kind === "combo") {
      body =
        txt(24, 48, "L", L) + txt(24, 128, "N", N) + txt(24, 152, "PE", PE) +
        w("M32 48 H132 V64", L) + w("M96 48 V124 H128", L) + dot(96, 48, L) + spst(122, 42, true) +
        w("M176 64 H222 V60", L) + lamp(238, 60) +
        w("M254 60 H282 V128 H168 V122", N) +
        w("M32 152 H150 V146", PE) + dot(150, 146, PE) +
        `<rect x="108" y="104" width="84" height="52" rx="10" fill="#fff8e1" stroke="${K}" stroke-width="2"/>` +
        `<rect x="126" y="114" width="10" height="16" rx="3.5" fill="${K}"/><rect x="162" y="114" width="10" height="16" rx="3.5" fill="${K}"/>` +
        `<path d="M141 140 A10 8 0 0 0 159 140" fill="none" stroke="${K}" stroke-width="2"/>` +
        dot(32, 48, L) + dot(32, 128, N) + dot(32, 152, PE);
    } else {
      const box = (x, t1, t2) =>
        `<rect x="${x}" y="44" width="56" height="48" rx="7" fill="#ffffff" stroke="${K}" stroke-width="2"/><text x="${x + 28}" y="66" font-size="10.5" font-weight="800" fill="${K}" text-anchor="middle">${t1}</text><text x="${x + 28}" y="81" font-size="9.5" fill="${K}" text-anchor="middle">${t2}</text>`;
      body =
        box(6, "Nguồn", "230V") + box(72, "Công tơ", "điện") + box(138, "MCB", "chính") + box(204, "RCCB", "/RCBO") +
        w("M62 68 H72", L) + w("M128 68 H138", L) + w("M194 68 H204", L) + w("M260 68 H282", L) +
        `<rect x="268" y="36" width="46" height="64" rx="7" fill="#ffffff" stroke="${K}" stroke-width="2"/><text x="291" y="54" font-size="10.5" font-weight="800" fill="${K}" text-anchor="middle">DB</text>` +
        `<rect x="276" y="62" width="9" height="18" fill="#ffffff" stroke="${K}"/><rect x="287" y="62" width="9" height="18" fill="#ffffff" stroke="${K}"/><rect x="298" y="62" width="9" height="18" fill="#ffffff" stroke="${K}"/>` +
        w("M282 100 V118 H72 V92", N) + w("M138 92 V118", N) + w("M204 92 V118", N) +
        w("M280 100 V118 H252 V126", L) + w("M291 100 V118 H277 V134", L) + w("M302 100 V134", L) +
        lamp(252, 142) + `<rect x="268" y="134" width="18" height="16" rx="3" fill="#ffffff" stroke="${K}" stroke-width="1.8"/>` +
        `<rect x="292" y="134" width="15" height="16" rx="3" fill="#ffffff" stroke="${K}" stroke-width="1.8"/>` +
        `<rect x="96" y="164" width="74" height="11" rx="5" fill="${PE}"/><path d="M133 175 L133 188" stroke="${PE}" stroke-width="3"/>` +
        w("M306 100 H314 V164 H170", PE) +
        txt(26, 140, "N", N) + txt(84, 172, "PE", PE);
    }
    return `<svg viewBox="0 0 320 190" role="img" aria-label="Sơ đồ đấu dây mẫu" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  const SO_DO = [
    {
      id: "cong-tac-don", kind: "don", group: "Công tắc & ổ cắm", title: "Công tắc đơn điều khiển 1 bóng",
      intro: "Mạch cơ bản nhất của điện dân dụng: dây pha (L) đi qua công tắc trước khi tới bóng đèn, dây trung tính (N) đi thẳng về bóng. Tắt công tắc là cắt pha tới bóng, bóng tắt hẳn.",
      steps: [
        "Cắt aptomat nhánh đèn, kiểm tra bút thử điện tại điểm đấu: không còn điện mới chạm tay vào dây.",
        "Đấu dây pha L vào một đầu công tắc, đầu còn lại của công tắc nối tới đui bóng.",
        "Đấu dây trung tính N trực tiếp vào đui bóng (không qua công tắc).",
        "Nếu đui bóng/đế đèn bằng kim loại: nối dây bảo vệ PE (xanh lá sọc vàng) vào vỏ kim loại.",
        "Đóng điện, bật/tắt công tắc kiểm tra bóng sáng/tắt dứt khoát, không chập chờn.",
      ],
    },
    {
      id: "cau-thang", kind: "cau-thang", group: "Công tắc & ổ cắm", title: "Công tắc cầu thang — bật/tắt đèn 2 nơi",
      intro: "Hai công tắc hai cực đổi chiều (loại 3 chân): một chân chung và hai chân chạy. Đổi vị trí ở bất kỳ công tắc nào cũng đảo được trạng thái đèn — kiểu dùng ở cầu thang và hai đầu giường.",
      steps: [
        "Cắt nguồn và kiểm tra mất điện bằng bút thử như mạch công tắc đơn.",
        "Dây pha L vào chân chung của công tắc 1; chân chung của công tắc 2 nối tới bóng đèn, bóng nối về N.",
        "Nối hai dây trung gian (dây chạy) giữa hai chân còn lại của hai công tắc theo đúng cặp L1–L1, L2–L2.",
        "Đóng điện và thử: bật ở công tắc 1, tắt được ở công tắc 2 và ngược lại.",
      ],
    },
    {
      id: "o-cam", kind: "o-cam", group: "Công tắc & ổ cắm", title: "Sơ đồ nối dây ổ cắm 3 chân L–N–PE",
      intro: "Ổ cắm dân dụng chuẩn có 3 cực: pha L, trung tính N và tiếp địa bảo vệ PE. Sai cực PE là lỗi nguy hiểm dù đèn/phích vẫn chạy.",
      steps: [
        "Cắt nguồn nhánh ổ cắm, kiểm tra mất điện.",
        "Đấu L vào cực trái, N vào cực phải, PE (xanh lá sọc vàng) vào cực tiếp địa ở giữa — không đấu tắt PE với N.",
        "Đo nguội bằng VOM thang thông mạch để chắc chắn đúng cực trước khi đóng điện.",
        "Đóng điện, dùng bút thử/VOM đo nóng xác nhận đúng thứ tự L–N–PE.",
      ],
    },
    {
      id: "o-cam-cong-tac", kind: "combo", group: "Công tắc & ổ cắm", title: "Ổ cắm và công tắc trên cùng một đế",
      intro: "Ổ cắm lấy điện trực tiếp từ L và N luôn có điện; bóng đèn lấy từ L qua công tắc riêng nên bật/tắt độc lập với ổ cắm.",
      steps: [
        "Cắt nguồn, kiểm tra mất điện tại đế đấu.",
        "Đấu L và N vào ổ cắm; PE vào cực tiếp địa của ổ.",
        "Lấy thêm dây pha từ cực L của ổ vào công tắc, đầu ra công tắc nối tới bóng, bóng nối về N.",
        "Đóng điện: ổ luôn có điện, bóng chỉ sáng khi bật công tắc.",
      ],
    },
    {
      id: "nguon-mot-pha", kind: "nguon", group: "Nguồn điện", title: "Sơ đồ đi dây nguồn một pha đầu vào nhà",
      intro: "Điện 230V từ cáp dịch vụ qua công tơ điện, aptomat chính và RCCB/RCBO, rồi vào tủ phân phối chính (DB). Từ DB, từng aptomat nhánh bảo vệ riêng cho mạch chiếu sáng, ổ cắm và thiết bị; thanh N và thanh PE đi riêng về tủ.",
      steps: [
        "Thứ tự bảo vệ: công tơ → cách ly/aptomat chính → RCCB/RCBO → thanh cái DB → aptomat từng nhánh.",
        "Mỗi nhánh ra tải (đèn, quạt, ổ cắm, thiết bị) đều qua aptomat riêng để sự cố một nhánh không mất điện toàn nhà.",
        "Dây PE từ DB nối xuống cọc tiếp địa (điện cực đất) của nhà; thanh N và thanh PE đặt riêng, không đấu chung sau RCCB.",
        "Đánh nhãn từng nhánh ngay tại DB để sửa chữa sau này tắt đúng nhánh cần làm.",
      ],
    },
  ];

  function renderSoDo() {
    document.title = "Sơ đồ đấu dây · wh indel";
    const groups = [];
    for (const it of SO_DO) {
      if (!groups.find((g) => g.name === it.group)) groups.push({ name: it.group, items: [] });
      groups.find((g) => g.name === it.group).items.push(it);
    }
    view.innerHTML = `
      <section class="hero compact fade"><div class="hero-body"><div class="hero-main">
        <p class="eyebrow">Nghề điện</p><h1>Sơ đồ đấu dây</h1>
        <p class="sub">Chọn mạch để xem sơ đồ, thứ tự đấu và bước an toàn</p>
      </div></div></section>
      ${sdSwitch("so-do")}
      ${groups
        .map(
          (g) =>
            `<section class="hub-group fade"><h2>${esc(g.name)}</h2>${g.items
              .map(
                (it) =>
                  `<a class="hub-row wiring-row" href="#/so-do/${it.id}"><span class="wiring-thumb" aria-hidden="true">${wiringSvg(it.kind)}</span><span class="hub-body"><b>${esc(it.title)}</b></span><span class="hub-chev" aria-hidden="true">›</span></a>`
              )
              .join("")}</section>`
        )
        .join("")}`;
  }

  function renderSoDoDetail(id) {
    const it = SO_DO.find((x) => x.id === id);
    if (!it) return renderSoDo();
    document.title = `${it.title} · wh indel`;
    view.innerHTML = `
      <p class="fade"><a class="ui-home-link" href="#/so-do">← Sơ đồ đấu dây</a></p>
      <section class="ui-card fade">
        <h1>${esc(it.title)}</h1>
        <p class="ui-note">${esc(it.intro)}</p>
        <figure class="wiring-figure">${wiringSvg(it.kind)}</figure>
        <div class="warn-box"><b>An toàn trước khi đấu:</b> cắt nguồn nhánh cần làm, kiểm tra bằng bút thử/VOM là đã mất điện, treo biển hoặc khoá cấm đóng điện (LOTO). Không đấu nối khi mạch còn điện.</div>
        <h2>Cách đấu từng bước</h2>
        <ol class="wiring-steps">${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      </section>`;
  }

  /* ---------- mẫu thử: Dụng cụ nghề ---------- */
  function toolSvg(kind) {
    const K = "#20242a";
    if (kind === "vom")
      return `<svg viewBox="0 0 300 190" role="img" aria-label="Đồng hồ vạn năng" xmlns="http://www.w3.org/2000/svg"><rect x="105" y="14" width="92" height="150" rx="14" fill="#f7b731" stroke="${K}" stroke-width="2.4"/><rect x="121" y="28" width="60" height="30" rx="5" fill="#dfee" stroke="${K}" stroke-width="1.8"/><text x="151" y="50" font-size="15" font-weight="800" fill="${K}" text-anchor="middle">0.000</text><circle cx="151" cy="102" r="27" fill="#ffffff" stroke="${K}" stroke-width="2.2"/><line x1="151" y1="102" x2="166" y2="86" stroke="#d92d20" stroke-width="3"/><circle cx="128" cy="146" r="7" fill="#d92d20" stroke="${K}"/><circle cx="174" cy="146" r="7" fill="#20242a" stroke="${K}"/><path d="M128 153 C90 168 84 142 104 118" fill="none" stroke="#d92d20" stroke-width="3"/><path d="M174 153 C214 170 224 140 198 116" fill="none" stroke="${K}" stroke-width="3"/></svg>`;
    if (kind === "ampe")
      return `<svg viewBox="0 0 300 190" role="img" aria-label="Ampe kìm" xmlns="http://www.w3.org/2000/svg"><path d="M132 96 C104 58 128 22 168 26 C196 29 206 54 198 78" fill="none" stroke="#374151" stroke-width="13"/><rect x="126" y="78" width="66" height="92" rx="14" fill="#374151"/><rect x="140" y="94" width="38" height="24" rx="4" fill="#dfee"/><text x="159" y="111" font-size="12" font-weight="800" fill="${K}" text-anchor="middle">12.4</text><circle cx="159" cy="146" r="13" fill="#ffffff" stroke="${K}" stroke-width="2"/></svg>`;
    if (kind === "but-thu")
      return `<svg viewBox="0 0 300 190" role="img" aria-label="Bút thử điện" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(28 150 95)"><rect x="138" y="34" width="24" height="74" rx="10" fill="#d92d20" stroke="${K}" stroke-width="2"/><rect x="146" y="108" width="8" height="52" fill="#c7ccd1" stroke="${K}" stroke-width="1.8"/><path d="M146 160 L154 160 L150 178 Z" fill="#9aa3ab" stroke="${K}"/></g></svg>`;
    return `<svg viewBox="0 0 300 190" role="img" aria-label="Tua vít cách điện" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(24 150 95)"><rect x="132" y="28" width="36" height="66" rx="14" fill="#d92d20" stroke="${K}" stroke-width="2.2"/><rect x="159" y="94" width="11" height="62" fill="#c7ccd1" stroke="${K}" stroke-width="1.8"/><rect x="156" y="150" width="17" height="12" fill="#9aa3ab" stroke="${K}"/></g><text x="150" y="182" font-size="11" font-weight="800" fill="#b42318" text-anchor="middle">1000V</text></svg>`;
  }
  const DUNG_CU = [
    {
      id: "vom", kind: "vom", title: "Đồng hồ vạn năng (VOM)",
      intro: "Dụng cụ trung tâm của thợ điện: đo điện áp AC/DC, dòng điện, điện trở và thông mạch. Nhiều mẫu đo thêm tần số, điện dung và kiểm tra diode.",
      points: [
        "Đo nóng (thang V~): đặt hai que song song vào hai điểm cần đo — que không phân cực ở thang điện áp.",
        "Đo nguội (thang Ω/thông mạch): chỉ đo khi mạch đã cắt nguồn hoàn toàn.",
        "Lỗi đốt đồng hồ kinh điển: để thang Ω hoặc thang dòng A chọc thẳng vào ổ 220V — chọn đúng thang và đúng ô cắm que đo (COM và VΩ) trước khi chạm que.",
      ],
    },
    {
      id: "ampe", kind: "ampe", title: "Ampe kìm",
      intro: "Đo dòng điện mà không cần ngắt dây: hàm kẹp đặt quanh một dây dẫn duy nhất để đo dòng chạy qua dây đó. Hầu hết ampe kìm cũng đo được điện áp, điện trở và thông mạch như VOM.",
      points: [
        "Chỉ kẹp đúng một dây pha (hoặc một dây trung tính) — kẹp cả cặp L+N cùng lúc thì từ trường triệt tiêu, đồng hồ báo gần 0.",
        "Đo dòng trong tủ điện đang vận hành mà không tháo dây, an toàn hơn cách ngắt mạch đấu nối tiếp ampe kế.",
      ],
    },
    {
      id: "but-thu", kind: "but-thu", title: "Bút thử điện",
      intro: "Kiểm tra nhanh một điểm đấu còn điện hay không trước khi chạm tay. Bút thử chỉ cho biết “có điện”, không đo được giá trị điện áp.",
      points: [
        "Dùng bút thử kiểm tra lại ngay tại điểm sắp đấu sau khi cắt nguồn — bước bắt buộc trước khi chạm vào dây trần.",
        "Muốn biết điện áp bao nhiêu và điện áp tiếp xúc có nguy hiểm không thì dùng VOM ở thang V~.",
      ],
    },
    {
      id: "tua-vit", kind: "tua-vit", title: "Tua vít & kìm cách điện",
      intro: "Dụng cụ cầm tay dùng trong tủ điện phải có lớp cách điện đạt chuẩn (đánh dấu 1000V), kể cả khi làm việc trong tủ đã cắt nguồn.",
      points: [
        "Kiểm tra vỏ cách điện trước mỗi lần dùng: nứt, vỡ, mòn tới lõi kim loại thì loại bỏ ngay.",
        "Không dùng tua vít thường cho đầu mối trong tủ đang có điện.",
      ],
    },
  ];
  function renderDungCu() {
    document.title = "Dụng cụ nghề · wh indel";
    view.innerHTML = `
      <section class="hero compact fade"><div class="hero-body"><div class="hero-main">
        <p class="eyebrow">Nghề điện</p><h1>Dụng cụ nghề</h1>
        <p class="sub">Nhận biết công dụng từng dụng cụ thợ điện và lỗi thao tác cần tránh</p>
      </div></div></section>
      <section class="ui-card fade"><div class="warn-box"><b>Quy tắc chung:</b> cắt nguồn — kiểm tra bằng bút thử/VOM — treo biển/khoá cấm đóng điện (LOTO) trước khi chạm vào dây dẫn. Phân biệt rõ đo nguội (cắt nguồn, thang Ω) và đo nóng (thang V~).</div></section>
      ${DUNG_CU.map(
        (t) => `<section class="ui-card fade"><h2>${esc(t.title)}</h2><p class="ui-note">${esc(t.intro)}</p><figure class="tool-fig">${toolSvg(t.kind)}</figure><ul class="wiring-steps">${t.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></section>`
      ).join("")}`;
  }

  /* ---------- main: danh sách môn ---------- */
  function renderMain(withToday) {
    const m = state.meta;
    document.title = withToday ? "wh indel · Study & Lookup" : "Môn học · wh indel";
    const today = withToday && window.HOMNAY ? window.HOMNAY.todayHtml() : "";

    view.innerHTML = `
      <section class="hero compact fade">
        <div class="hero-body">
          <div class="hero-main">
            <p class="eyebrow">Trường CĐKT-CN Đồng Nai</p>
            <h1>Điện Công Nghiệp</h1>
            <p class="sub">Chương trình đào tạo · ${m.totalSubjects || 31} môn · ${m.totalCredits || 97} tín chỉ</p>
          </div>
          <div class="hero-credits">
            <span>Dành cho <b>DN126CD1</b></span>
            <span>Tạo bởi <b>NGUYỄN NGỌC ĐĂNG KHÔI</b></span>
          </div>
        </div>
      </section>
      ${today}
      ${today ? '<h2 class="home-sec">Môn học</h2>' : ""}
      <div class="search-box">
        <span class="search-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
        </span>
        <input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Tìm môn hoặc mã môn" aria-label="Tìm môn học" />
      </div>

      <div id="listMeta" class="result-meta" hidden></div>
      <p class="bk-hint">Giữ lâu thẻ môn rồi kéo để sắp xếp</p>
      <div id="subjectList" class="subject-list"></div>
    `;

    const input = document.getElementById("q");
    const listBox = document.getElementById("subjectList");
    const meta = document.getElementById("listMeta");

    const renderList = () => {
      const q = norm(input.value.trim());
      let list = !q
        ? state.subjects
        : state.subjects.filter((s) => norm(s.name).includes(q) || norm(s.code).includes(q));
      if (!q) {
        const storedIds = bkStoredOrder("whindel_subject_order");
        if (storedIds && storedIds.length) {
          const pos = new Map(storedIds.map((id, k) => [id, k]));
          list = [...list].sort((a, b) => {
            const pa = pos.has(a.id) ? pos.get(a.id) : 100000;
            const pb = pos.has(b.id) ? pos.get(b.id) : 100000;
            return pa - pb;
          });
        }
      }

      if (q) {
        meta.hidden = false;
        meta.textContent = `${list.length} kết quả cho “${input.value.trim()}”`;
      } else {
        meta.hidden = true;
      }

      listBox.innerHTML = list.length
        ? list.map(subjectRow).join("")
        : `<div class="empty"><div class="ico">🔍</div><h3>Không tìm thấy</h3><p>Thử từ khóa khác, ví dụ “PLC”, “an toàn”, “mạch”.</p></div>`;
    };

    input.addEventListener("input", renderList);
    renderList();
    if (today) window.HOMNAY.bindToday(view);
    /* v254 — Giu lau the mon roi keo de sap xep man hinh chinh (luoi 2 chieu),
       dung co che keo da dung cho Bach Khoa; tat tim kiem thi khong sap xep. */
    attachBkDragReorder(listBox, ".subject-tile", "whindel_subject_order", () => !input.value.trim(), "swap");
  }

  const SUBJ_THEME = {
    "md-07": { accent: "#43a047", outer: "#cad6b9", inner: "#fcfeff" },
    "mh5-dn-02": { accent: "#1e88e5", outer: "#c3d1d8", inner: "#fcfeff" },
    "mh6-03": { accent: "#00acc1", outer: "#bdd8d1", inner: "#fcfeff" },
    "mh6-04": { accent: "#f4511e", outer: "#eec6b0", inner: "#fcfeff" },
    "mh6-02": { accent: "#7e57c2", outer: "#d6c7d1", inner: "#fcfeff" },
    "md5-dn-03": { accent: "#26a69a", outer: "#c4d7c9", inner: "#fcfeff" },
    "mh5-dn-05": { accent: "#ffb300", outer: "#f0d9aa", inner: "#fcfeff" },
    "mh6-06": { accent: "#ec407a", outer: "#ecc2c3", inner: "#fcfeff" },
    "md5-dn-06": { accent: "#fb8c00", outer: "#efd2aa", inner: "#fcfeff" },
    "mh5-dn-04": { accent: "#29b6f6", outer: "#c5dadc", inner: "#fcfeff" },
    "mh6-01": { accent: "#8e24aa", outer: "#d9bdcc", inner: "#fcfeff" },
    "mh6-dn-02": { accent: "#d81b60", outer: "#e8bbbe", inner: "#fcfeff" },
    "md5-dn-12": { accent: "#5c6bc0", outer: "#cfcbd1", inner: "#fcfeff" },
    "md5-dn-07": { accent: "#00897b", outer: "#bdd1c3", inner: "#fcfeff" },
    "mh6-dn-01": { accent: "#42a5f5", outer: "#cad7db", inner: "#fcfeff" },
    "md5-dn-09": { accent: "#607d8b", outer: "#d0cfc6", inner: "#fcfeff" },
    "mh6-05": { accent: "#3949ab", outer: "#c8c4cd", inner: "#fcfeff" },
    "md5-dn-11": { accent: "#7c4dff", outer: "#d6c5dd", inner: "#fcfeff" },
    "mh5-dn-01": { accent: "#ab47bc", outer: "#dfc4d0", inner: "#fcfeff" },
    "md5-dn-10": { accent: "#ef5350", outer: "#edc6ba", inner: "#fcfeff" },
    "md6-dn-03": { accent: "#448aff", outer: "#cad1dd", inner: "#fcfeff" },
    "md5-dn-08": { accent: "#ff7043", outer: "#f0ccb8", inner: "#fcfeff" },
    "md6-dn-07": { accent: "#66bb6a", outer: "#d1dbc0", inner: "#fcfeff" },
    "md6-dn-06": { accent: "#78909c", outer: "#d5d2ca", inner: "#fcfeff" },
    "md6-dn-05": { accent: "#673ab7", outer: "#d1c1cf", inner: "#fcfeff" },
    "md6-dn-04": { accent: "#f06292", outer: "#edc9c8", inner: "#fcfeff" },
    "md6-dn-09": { accent: "#ffa000", outer: "#f0d6aa", inner: "#fcfeff" },
    "md6-dn-12": { accent: "#ef6c00", outer: "#edcbaa", inner: "#fcfeff" },
    "md6-dn-08": { accent: "#afb42b", outer: "#e0dab3", inner: "#fcfeff" },
    "md6-dn-11": { accent: "#90a4ae", outer: "#dad6cd", inner: "#fcfeff" },
    "md6-dn-10": { accent: "#26c6da", outer: "#c4ddd6", inner: "#fcfeff" },
  };

  const SUBJ_ICONS = {
    "md-07": "check",
    "mh5-dn-02": "shield",
    "mh6-03": "clipboard",
    "mh6-04": "lock",
    "mh6-02": "monitor",
    "md5-dn-03": "ruler",
    "mh5-dn-05": "bolt",
    "mh6-06": "fire",
    "md5-dn-06": "house",
    "mh5-dn-04": "wave",
    "mh6-01": "book",
    "mh6-dn-02": "plug",
    "md5-dn-12": "calculator",
    "md5-dn-07": "wrench",
    "mh6-dn-01": "storm",
    "md5-dn-09": "wrench",
    "mh6-05": "shield",
    "md5-dn-11": "monitor",
    "mh5-dn-01": "pencil",
    "md5-dn-10": "plug",
    "md6-dn-03": "storm",
    "md5-dn-08": "extinguisher",
    "md6-dn-07": "ruler",
    "md6-dn-06": "calculator",
    "md6-dn-05": "monitor",
    "md6-dn-04": "plug",
    "md6-dn-09": "clipboard",
    "md6-dn-12": "fire",
    "md6-dn-08": "house",
    "md6-dn-11": "calculator",
    "md6-dn-10": "link",
  };

  function subjectHasDocs(s) {
    const d = (state.docs && state.docs[s.id]) || {};
    return ["bach_khoa", "giao_trinh", "cong_thuc", "ky_hieu", "bai_tap"].some(
      (k) => Array.isArray(d[k]) && d[k].length > 0
    );
  }

  function subjectRow(s) {
    const hasDocs = subjectHasDocs(s);
    const nameLen = (s.name || "").length;
    const nameStyle = nameLen > 36 ? "font-size:11px" : nameLen >= 31 ? "font-size:11.5px" : "";
    const th = SUBJ_THEME[s.id] || {};
    const logo = (window.SUBJECT_LOGOS && window.SUBJECT_LOGOS[s.id]) || colorIcon(SUBJ_ICONS[s.id] || "stack");
    /* v264/v266 — Ngat dong co dinh tren the mon theo yeu cau nguoi dung (chi anh
       huong hien thi the o man hinh chinh). Moi muc co the kem co chu rieng (fs)
       de dong dau du so chu khong bi vo them: PLC nang cao dong dau 3 chu,
       Thuc tap/Tieng Anh chuyen nganh/Truyen thong moi dong 2 chu, so 1/2 cua
       Cung cap dien canh giua o dong thu hai. */
    const NAME_LINES = {
      "md6-dn-08": { h: "THỰC TẬP<br>DOANH NGHIỆP", fs: "10.5px" },
      "md6-dn-05": { h: "LẬP TRÌNH PLC<br>NÂNG CAO", fs: "10px" },
      "mh5-dn-05": { h: "CUNG CẤP ĐIỆN<br>1", fs: "10.5px" },
      "mh6-dn-02": { h: "CUNG CẤP ĐIỆN<br>2", fs: "10.5px" },
      "mh6-05": { h: "GIÁO DỤC<br>QUỐC PHÒNG<br>AN NINH" },
      "mh5-dn-01": { h: "TIẾNG ANH<br>CHUYÊN NGÀNH", fs: "11px" },
      "md6-dn-10": { h: "TRUYỀN THÔNG<br>VÀ ROBOT<br>CÔNG NGHIỆP", fs: "10.5px" },
      "md6-dn-04": { h: "TRANG BỊ ĐIỆN<br>NÂNG CAO", fs: "10.5px" },
    };
    const nl = NAME_LINES[s.id];
    const nameHtml = nl ? nl.h : esc(s.name);
    const effNameStyle = nl && nl.fs ? `font-size:${nl.fs}` : nameStyle;
    return `
      <a class="subject-tile${hasDocs ? " has-docs" : ""}" data-id="${s.id}" data-idx="${s.id}" style="--acc:${th.accent || "#0f766e"};--outer:${th.outer || "#ece3d5"};--inner:${th.inner || "#fffdf8"}" href="#/subject/${encodeURIComponent(s.id)}">
        <span class="st-preview">${logo}</span>
        <span class="st-strip"><span class="st-strip-text"><span class="st-name"${effNameStyle ? ` style="${effNameStyle}"` : ""}>${nameHtml}</span><span class="st-code">${esc(s.code)}</span></span></span>
      </a>`;
  }

  Object.assign(APP, { renderAbout, renderComingSoon, renderDungCu, renderGlobalSearch, renderLapDat, renderMain,
    renderSoDo, renderSoDoDetail, renderTraCuu, toolSvg });
})();
