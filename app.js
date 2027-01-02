/* ===== Điện Công Nghiệp · DNTEC =====
   Ứng dụng học tập dạng PWA, không phụ thuộc thư viện ngoài.
   Dữ liệu: data/curriculum.json + data/docs.json
   Tệp này: mục lục, nạp dữ liệu, chuyển trang, nút quay lại, khởi động. Các trang nằm ở app-*.js (nạp trước).

   Cấu trúc màn hình (theo yêu cầu):
   - Trang chính = danh sách môn học, có banner chương trình đào tạo + ô tìm kiếm.
   - Bấm môn -> trang tài liệu 4 tab; mã môn nằm cạnh tên môn.
*/
(() => {
  "use strict";
  const APP = window.APP;
  const { appBadge, bkTopicTitle, drawerEl, esc, exHardCounts, exHardQid, exHardRecord, exMediaHtml, exSlug,
    fmtExText, icon, norm, renderAbout, renderBkTopic, renderComingSoon, renderDungCu, renderGlobalSearch,
    renderLapDat, renderMain, renderSoDo, renderSoDoDetail, renderSubject, renderTraCuu, renderUiSettings,
    startContrastGuard, state, subjectById, symbolSvg, toolSvg, view } = APP;

  const backBtn = document.getElementById("backBtn");
  const brandEl =
    typeof document.querySelector === "function" ? document.querySelector(".brand") : null;
  if (brandEl && brandEl.addEventListener) {
    brandEl.addEventListener("click", (e) => {
      e.preventDefault();
      // Về trang chính rồi mới reload: tránh trường hợp đang ở #/subject/... mà reload lại đúng trang đó.
      if (location.hash && location.hash !== "#/") {
        try {
          history.replaceState(null, "", location.pathname + location.search + "#/");
        } catch (_) {
          location.hash = "#/";
        }
      }
      window.location.reload();
    });
  }
  document.addEventListener("contextmenu", (e) => {
    if (e.target && e.target.closest && e.target.closest(".subject-tile")) e.preventDefault();
  });
  const SOON_SECTIONS = {
    "cam-nang": "Cẩm nang công thức",
    "tra-day": "Bảng tra dây & aptomat",
    "don-vi": "Đơn vị & quy đổi",
    "sua-loi": "Sửa lỗi nhanh",
    "do-dien": "Đo nguội & đo nóng",
    "an-toan": "An toàn & PPE",
    "5s": "Checklist 5S xưởng",
    "tro-giup": "Trợ giúp & thao tác",
  };

  const menuBtn = document.getElementById("menuBtn");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerCloseBtn = document.getElementById("drawerClose");
  /* Mục lục tham gia history: mở drawer = thêm 1 entry {drawer:1} cùng URL,
     bấm mục trong drawer = trang đích nằm trên entry đó. Bấm back từ trang đích
     rơi đúng entry drawer -> hiện lại mục lục; back nữa mới đóng drawer. */
  let tuMucLuc = false; // trang sắp mở nằm trên sentinel của drawer
  let thayTu = null; // trạng thái của mục lịch sử đang được thay tại chỗ (thayTrang)
  let drawerOnHist = false; // entry hiện tại là sentinel drawer do ta push
  let drawerReturn = null; // {from, target, sub} chờ back từ trang đích (khi không có sentinel ở dưới)
  let keepDrawerOnRoute = false; // popstate vừa mở lại drawer: route() kế tiếp không đóng
  let lastHash = location.hash || "";
  function drawerSubVisible() {
    const subEl = document.getElementById("drawerSub");
    return !!(subEl && !subEl.hidden);
  }
  function syncDrawerHistState() {
    if (!drawerOnHist) return;
    try { history.replaceState({ drawer: 1, sub: drawerSubVisible() }, "", location.href); } catch (e) {}
  }
  function showDrawerList(sub) {
    const mainEl = document.getElementById("drawerMain");
    const subEl = document.getElementById("drawerSub");
    if (!mainEl || !subEl) return;
    mainEl.hidden = !!sub;
    subEl.hidden = !sub;
    if (sub) {
      const back = document.getElementById("traSubBack");
      if (back) back.focus();
    }
  }
  function setDrawerUI(open, sub) {
    if (!drawerEl || !menuBtn) return;
    drawerEl.classList.toggle("is-open", open);
    if (drawerBackdrop) {
      drawerBackdrop.hidden = !open;
      drawerBackdrop.classList.toggle("is-open", open);
    }
    menuBtn.setAttribute("aria-expanded", String(open));
    drawerEl.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("drawer-open", open);
    document.documentElement.classList.toggle("drawer-lock", open);
    if (open) {
      view.inert = true;
      const wantSub = typeof sub === "boolean" ? sub : false;
      showDrawerList(wantSub);
      if (!wantSub && drawerCloseBtn) drawerCloseBtn.focus();
    } else {
      view.inert = false;
      showDrawerList(false);
      menuBtn.focus();
    }
  }
  /* Đóng drawer thuần giao diện, không đụng history (route/link dùng đường này). */
  /* Chuyển hướng mà không thêm mục lịch sử: giữ nguyên số bước lùi của mục cũ */
  function thayTrang(h) {
    const st = history.state;
    thayTu = st && !st.drawer ? st : { goc: 1 };
    location.replace(h);
  }
  function hideDrawerUI() {
    if (drawerOnHist) tuMucLuc = true;
    drawerOnHist = false;
    setDrawerUI(false);
  }
  /* Đóng/mở từ thao tác người dùng: đóng thì back qua entry sentinel của chính nó. */
  function setDrawer(open) {
    if (!drawerEl || !menuBtn) return;
    if (open) {
      if (!drawerOnHist) {
        try { history.pushState({ drawer: 1, sub: drawerSubVisible() }, "", location.href); drawerOnHist = true; } catch (e) {}
      }
      setDrawerUI(true);
      syncDrawerHistState();
    } else {
      const wasOnHist = drawerOnHist;
      drawerReturn = null;
      keepDrawerOnRoute = false;
      hideDrawerUI();
      tuMucLuc = false;
      if (wasOnHist) { try { history.back(); } catch (e) {} }
    }
  }
  function closeDrawer() {
    setDrawer(false);
  }
  window.addEventListener("popstate", () => {
    if (!drawerEl || !menuBtn) return;
    const st = history.state;
    if (st && st.drawer) {
      /* Lùi/tới trúng entry sentinel: hiện lại mục lục đúng danh sách đã lưu. */
      drawerOnHist = true;
      drawerReturn = null;
      keepDrawerOnRoute = true;
      setDrawerUI(true, !!st.sub);
      return;
    }
    const isOpen = drawerEl.classList.contains("is-open");
    if (isOpen && drawerOnHist) {
      /* Vừa lùi khỏi sentinel: đóng drawer, tuyệt đối không history.back() nữa. */
      hideDrawerUI();
      if (location.hash === lastHash) tuMucLuc = false;
      return;
    }
    if (drawerReturn && location.hash === drawerReturn.from && lastHash === drawerReturn.target) {
      /* Không có sentinel ở dưới (hiếm): hiện lại mục lục + tạo sentinel cho lần back sau. */
      const sub = drawerReturn.sub;
      drawerReturn = null;
      try { history.pushState({ drawer: 1, sub }, "", location.href); drawerOnHist = true; } catch (e) {}
      keepDrawerOnRoute = true;
      setDrawerUI(true, sub);
    }
  });
  if (menuBtn && drawerEl) {
    menuBtn.addEventListener("click", () => setDrawer(!drawerEl.classList.contains("is-open")));
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener("click", closeDrawer);
      drawerBackdrop.addEventListener("touchmove", (e) => { if (drawerEl.classList.contains("is-open")) e.preventDefault(); }, { passive: false });
    }
    if (drawerCloseBtn) drawerCloseBtn.addEventListener("click", closeDrawer);
    drawerEl.querySelectorAll(".drawer-link[href]").forEach((a) => a.addEventListener("click", (e) => {
      let targetHash = "";
      try { targetHash = new URL(a.href, location.href).hash; } catch (err) {}
      if (targetHash && targetHash === (location.hash || "")) {
        e.preventDefault();
        closeDrawer();
        return;
      }
      /* Sang trang đích bằng điều hướng mặc định (entry đích nằm trên sentinel):
         chỉ đóng giao diện, không history.back() — back sau này mới về sentinel. */
      drawerReturn = { from: location.hash || "", target: targetHash, sub: drawerSubVisible() };
      hideDrawerUI();
    }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawerEl.classList.contains("is-open")) closeDrawer();
    });
    const traToggle = document.getElementById("traCuuToggle");
    if (traToggle) {
      traToggle.addEventListener("click", () => { showDrawerList(true); syncDrawerHistState(); });
      const traBack = document.getElementById("traSubBack");
      if (traBack)
        traBack.addEventListener("click", () => {
          showDrawerList(false);
          syncDrawerHistState();
          traToggle.focus();
        });
    }
  }

  /* ---------- data ---------- */
  /* Bản web nhiều tệp (build-web.mjs đặt window.__WEB): phần nặng chỉ tải khi mở trang cần tới. */
  const WEB = window.__WEB;
  const goiXong = {};
  const taiGoi = (k) => goiXong[k] || (goiXong[k] = Promise.all(WEB.goi[k].map((src) => new Promise((ok, loi) => {
    const s = document.createElement("script"); s.src = src; s.async = false;
    s.onload = ok; s.onerror = () => { s.remove(); loi(new Error(src)); }; document.head.appendChild(s);
  }))).then(() => { goiXong[k].xong = true; }, (e) => { delete goiXong[k]; throw e; }));
  function canGoi(name, parts) {
    if (!WEB) return [];
    const k = name === "dung-cu" ? ["dc"] : name === "so-do" || name === "lap-dat" ? ["dc", "sd"] : name === "tin-hoc" || name === "tim-kiem" || (name === "subject" && parts[1] === "mh6-02") ? ["th"] : name.indexOf("ve-") === 0 ? ["ve"] : [];
    return k.filter((x) => !(goiXong[x] && goiXong[x].xong));
  }
  async function loadData() {
    if (WEB) {
      const j = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error("Không tải được " + u.split("?")[0]); return r.json(); });
      const ids = Object.keys(WEB.mon), [curriculum, ...mon] = await Promise.all([j(WEB.cur), ...ids.map((id) => j(WEB.mon[id]))]);
      return { curriculum, docs: Object.fromEntries(ids.map((id, i) => [id, mon[i]])) };
    }
    const embedded = window.__DIEN_DATA__;
    if (
      (location.protocol === "file:" || location.protocol === "content:") &&
      embedded &&
      embedded.curriculum
    ) {
      return embedded;
    }
    // Ưu tiên đọc JSON trực tiếp (luôn mới). Nếu mở bằng file:// hoặc mất mạng,
    // dùng bản đóng gói sẵn trong data/bundle.js.
    // Nội dung tách theo môn ở data/mon/<mã môn>.json (mỗi môn một file) để hai máy
    // sửa câu hỏi song song mà không đụng nhau; bản phát hành vẫn dùng data/docs.json
    // đã gộp sẵn (không có data/mon/ thì tự rơi về docs.json).
    try {
      const [curRes, monRes] = await Promise.all([
        fetch("data/curriculum.json", { cache: "no-cache" }),
        fetch("data/mon/index.json", { cache: "no-cache" }),
      ]);
      if (!curRes.ok) throw new Error("Không tải được curriculum.json");
      const curriculum = await curRes.json();
      let docs = {};
      if (monRes.ok) {
        const ids = await monRes.json();
        const parts = await Promise.all(
          ids.map((id) =>
            fetch(`data/mon/${id}.json`, { cache: "no-cache" })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          )
        );
        ids.forEach((id, i) => {
          if (parts[i]) docs[id] = parts[i];
        });
      }
      if (!Object.keys(docs).length) {
        const docsRes = await fetch("data/docs.json", { cache: "no-cache" });
        docs = docsRes.ok ? await docsRes.json() : {};
      }
      return { curriculum, docs };
    } catch (err) {
      if (embedded && embedded.curriculum) return embedded;
      throw err;
    }
  }

  async function init() {
    try {
      const data = await loadData();
      const cur = data.curriculum || {};
      state.meta = cur.meta || {};
      state.subjects = (cur.subjects || []).slice().sort((a, b) => a.order - b.order);
      state.docs = data.docs || {};
      state.loaded = true;
      if (window.THI && window.THI.init) window.THI.init(thiCtx());
      if (window.HOMNAY) window.HOMNAY.init(homCtx());
      route();
    } catch (err) {
      view.innerHTML = `
        <div class="empty">
          <div class="ico">${icon("warning")}</div>
          <h3>Không tải được dữ liệu</h3>
          <p>${esc(err.message)}</p>
          <p style="margin-top:8px">Chạy <code>node serve.mjs</code> rồi mở http://localhost:5173, hoặc chạy <code>node build-data.mjs</code> để đóng gói dữ liệu.</p>
        </div>`;
    }
  }

  /* ---------- router ---------- */
  function route() {
    const raw = (location.hash || "#/").replace(/^#/, "");
    const parts = raw.split("?")[0].split("/").filter(Boolean);
    const name = parts[0] || "subjects";

    if (window.HOMNAY) window.HOMNAY.noteVisit(name, parts);
    capNhatNutLui();
    setActiveTab(parts.length > 1 ? name + "/" + parts[1] : name);
    if (keepDrawerOnRoute) keepDrawerOnRoute = false;
    else hideDrawerUI();
    lastHash = location.hash || "";
    window.scrollTo({ top: 0, behavior: "auto" });

    if (!state.loaded) return;
    if (window.THI && typeof window.THI.stop === "function") window.THI.stop();

    const luot = ++luotMo, thieu = canGoi(name, parts);
    if (!thieu.length) { moTrang(name, parts); return; }
    /* tải nhanh thì vào thẳng, chậm mới hiện dòng chờ; đã sang trang khác thì bỏ */
    const cho = setTimeout(() => { if (luot === luotMo) view.innerHTML = '<div class="loading" role="status">Đang tải phần này…</div>'; }, 150);
    Promise.all(thieu.map(taiGoi)).then(() => { clearTimeout(cho); if (luot === luotMo) moTrang(name, parts); }, () => {
      clearTimeout(cho);
      if (luot !== luotMo) return;
      view.innerHTML = '<section class="ui-card" role="alert"><h2>Chưa tải được phần này</h2><p class="ui-note">Phần này chưa được lưu trên máy. Hãy nối mạng rồi thử lại.</p><p><button type="button" class="btn btn-primary" data-thu-lai>Thử lại</button></p></section>';
      view.querySelector("[data-thu-lai]").addEventListener("click", route);
    });
  }
  let luotMo = 0;
  function moTrang(name, parts) {
    if (window.HOMNAY) window.HOMNAY.tick();
    if (name === "subject") {
      const id = parts[1];
      if (parts[2] === "bach-khoa" && parts[3] != null) renderBkTopic(id, Number(parts[3]));
      else renderSubject(id);
    } else if (name === "on-tap" || name === "bai-tap-hom-nay") {
      thayTrang("#/luyen-thi");
    } else if (name === "luyen-thi" || name === "thi-thu") {
      if (window.THI && typeof window.THI.render === "function") window.THI.render(parts, view, thiCtx());
      else view.innerHTML = '<section class="ui-card"><h2>Luyện thi</h2><p class="ui-note">Không tải được module phòng thi. Hãy mở lại app.</p></section>';
    } else if (name === "mon-hoc") {
      renderMain(false);
    } else if (name === "tap-trung" && window.HOMNAY) {
      window.HOMNAY.renderFocus(view);
    } else if ((name === "thuat-ngu" || name === "tu-dien") && window.HOMNAY) {
      window.HOMNAY.renderTerms(view);
    } else if (name === "ky-hieu" && window.HOMNAY) {
      window.HOMNAY.renderSymbols(view);
    } else if ((name === "tien-do" || name === "ke-hoach") && window.HOMNAY) {
      window.HOMNAY.renderProgress(view);
    } else if (name === "lich") {
      if (window.LICH) window.LICH.render(view, parts);
      else view.innerHTML = '<section class="ui-card"><h2>Lịch</h2><p class="ui-note">Không tải được module lịch. Hãy mở lại app.</p></section>';
    } else if (name === "thoi-khoa-bieu") {
      if (window.TKB) window.TKB.render(view);
      else view.innerHTML = '<section class="ui-card"><h2>Thời khóa biểu</h2><p class="ui-note">Không tải được phần thời khóa biểu. Hãy mở lại app.</p></section>';
    } else if (name === "tin-hoc") {
      if (window.TINHOC) window.TINHOC.render(view, parts, { badge: appBadge });
      else view.innerHTML = '<section class="ui-card"><h2>Hỏi cách làm</h2><p class="ui-note">Không tải được phần Tin học. Hãy mở lại app.</p></section>';
    } else if (name === "may-tinh") {
      thayTrang("#/ve-tinh-toan");
    } else if (name === "ban-ve") {
      thayTrang("#/ve-so-do");
    } else if (name === "giao-dien") {
      renderUiSettings();
    } else if (name === "tim-kiem") {
      renderGlobalSearch();
    } else if (name === "gioi-thieu") {
      renderAbout();
    } else if (name === "so-do") {
      if (window.SD && window.SD.render) window.SD.render(view, parts[1] || "", { esc, subjectName: (sid) => (subjectById(sid) || {}).name || sid });
      else if (parts[1]) renderSoDoDetail(parts[1]);
      else renderSoDo();
    } else if (name === "dung-cu") {
      if (window.DC) window.DC.render(view, parts[1] || "", { esc, norm, subjectName: (sid) => (subjectById(sid) || {}).name || sid, oldSvg: toolSvg });
      else renderDungCu();
    } else if (name === "phan-mem") {
      thayTrang("#/ve-so-do");
    } else if (name.indexOf("ve-") === 0) {
      if (window.VE && typeof window.VE.render === "function") window.VE.render(name, view);
      else view.innerHTML = '<section class="ui-card"><h2>Bàn vẽ điện</h2><p class="ui-note">Không tải được module bàn vẽ. Hãy mở lại app (tải lại cứng) rồi thử lại.</p></section>';
    } else if (name === "lap-dat") {
      /* v333 — US5: "Lắp đặt & đi dây" gộp vào bài Sơ đồ & đi dây; giữ link cũ */
      const LD = { "nguon-mot-pha": "nguon-mot-pha", "ba-pha": "nguon-ba-pha", "db-chinh": "tu-db", "sub-db": "tu-db", "mot-phong": "quy-hoach-mach", "phong-doi": "quy-hoach-mach", "toan-nha": "quy-hoach-mach", "phong-ngu": "quy-hoach-mach" };
      if (window.SD && window.SD.render) { thayTrang("#/so-do" + (parts[1] ? "/" + (LD[parts[1]] || "") : "")); return; }
      renderLapDat(parts[1] || "");
    } else if (name === "tra-cuu") {
      renderTraCuu(parts[1] || "");
    } else if (SOON_SECTIONS[name]) {
      renderComingSoon(SOON_SECTIONS[name]);
    } else {
      renderMain(true);
    }
    decorateHero(name);
    /* v329 — chuyển trang: chỉ mờ dần (opacity), không transform để không phá thanh dính/fixed */
    view.classList.remove("view-in");
    void view.offsetWidth;
    view.classList.add("view-in");
  }

  /* v332 — specs/006 US6: banner chia tầng (xem specs/006-xay-lai-app-v4/banner-he-thong.md).
     Tầng 1: chỉ trang chủ giữ banner lớn (nhận ra nhờ .hero-credits).
     Tầng 2: trang mục → dải banner thấp .hero-sec, ảnh riêng theo data-bn (gắn CSS khi người học đã duyệt ảnh).
     Tầng 4: trang công cụ (Giao diện, Tìm kiếm) → dải thấp không ảnh (data-bn rỗng). */
  const BN_SECTION = {
    "mon-hoc": "trang-chu", "gioi-thieu": "trang-chu",
    "tap-trung": "hoc-tap", "tien-do": "hoc-tap", "ke-hoach": "hoc-tap", "lich": "hoc-tap", "thoi-khoa-bieu": "hoc-tap",
    "thuat-ngu": "tra-cuu", "tu-dien": "tra-cuu", "ky-hieu": "tra-cuu", "tra-cuu": "tra-cuu", "tin-hoc": "tin-hoc",
    "so-do": "so-do", "dung-cu": "dung-cu", "lap-dat": "lap-dat",
  };
  function decorateHero(name) {
    const h = view.querySelector(".hero.compact");
    if (!h) return;
    const credits = h.querySelector(".hero-credits");
    if (credits && !(name in BN_SECTION)) return; // trang chủ
    if (credits) credits.remove();
    h.classList.remove("compact");
    h.classList.add("hero-sec");
    h.setAttribute("data-bn", BN_SECTION[name] || "");
  }

  /* v329 — ngữ cảnh cho module Hôm nay (hom-nay.js, specs/006 US3) */
  function homCtx() {
    return {
      esc,
      norm,
      docs: () => state.docs,
      subjects: () => state.subjects,
      subjectName: (sid) => {
        const s = subjectById(sid);
        return s ? s.name : sid;
      },
      hardCounts: (sid) => (state.docs && state.docs[sid] ? exHardCounts(sid) : { pin: 0, wrong: 0 }),
      symbolSvg,
      openTab: (sid, tab) => {
        state.activeTab[sid] = tab;
      },
      bkSearch: (q) => {
        const out = [];
        Object.keys(state.docs || {}).forEach((sid) => {
          ((state.docs[sid] && state.docs[sid].bach_khoa) || []).forEach((t, i) => {
            const hay = norm([t.title, t.en, t.definition, t.intro].filter(Boolean).join(" "));
            if (hay.includes(q)) out.push({ title: t.title, subject: (subjectById(sid) || {}).name || sid, href: `#/subject/${encodeURIComponent(sid)}/bach-khoa/${i}` });
          });
        });
        return out;
      },
    };
  }

  /* v323 — ngữ cảnh cho module phòng thi (thi-thu.js, specs/006 US1) */
  function thiCtx() {
    return {
      docs: state.docs,
      esc,
      fmt: fmtExText,
      media: exMediaHtml,
      subjects: () => state.subjects.filter((s) => state.docs && state.docs[s.id]).map((s) => ({ id: s.id, name: s.name, code: s.code || "" })),
      subjectName: (sid) => {
        const s = subjectById(sid);
        return s ? s.name : sid;
      },
      hardRecord: (sid, title, item, good) => exHardRecord(sid, exHardQid(sid, exSlug(title), item), good, false),
      bk: (sid, idx) => {
        const t = bkTopicTitle(sid, idx);
        return t ? { href: `#/subject/${encodeURIComponent(sid)}/bach-khoa/${idx}`, title: t } : null;
      },
    };
  }

  function exExamRoomCard(sid, set, n) {
    const sm = window.THI && typeof window.THI.summary === "function" ? window.THI.summary(sid, n) : { state: "new" };
    const st =
      sm.state === "run"
        ? `Đang làm dở · còn ${String(Math.floor(sm.left / 60)).padStart(2, "0")}:${String(sm.left % 60).padStart(2, "0")}`
        : sm.state === "done"
          ? `Điểm cao nhất ${sm.score}/10 · ${sm.tries} lần`
          : "Chưa làm";
    return `<div class="thi thi-room-card"><p>${(set.items || []).length} câu · 45 phút · 0,25 điểm/câu. ${esc(st)}.</p><a class="thi-btn thi-btn-main" href="#/thi-thu/${encodeURIComponent(sid)}/${n}">${sm.state === "run" ? "Làm tiếp" : "Vào phòng thi"}</a></div>`;
  }

  function setActiveTab(routeStr) {
    const r = routeStr || "subjects";
    document.querySelectorAll(".drawer-link[data-route]").forEach((a) => {
      const active =
        a.dataset.route === r ||
        (a.dataset.route === "mon-hoc" && r.startsWith("subject/")) ||
        (a.dataset.route === "so-do" && (r.startsWith("so-do") || r.startsWith("lap-dat"))) ||
        (a.dataset.route === "ve-so-do" && r.startsWith("ve-")) ||
        (a.dataset.route === "dung-cu" && r.startsWith("dung-cu/")) ||
        (a.dataset.route === "tien-do" && r === "ke-hoach") ||
        (a.dataset.route === "lich" && r.startsWith("lich")) ||
        (a.dataset.route === "tin-hoc" && r.startsWith("tin-hoc")) ||
        (a.dataset.route === "thuat-ngu" && r === "tu-dien") ||
        (a.dataset.route === "luyen-thi" && (r.startsWith("thi-thu") || r.startsWith("luyen-thi"))) ||
        (a.dataset.route === "lap-dat" && r.startsWith("lap-dat"));
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  /* Trượt thanh tab sao cho mép phải của mục kế tiếp khít đúng mép
     trong của thanh: mục đang chọn và mục kế hiện trọn, không lộ
     thêm một vệt của mục sau nữa. Tab cuối thì khít cuối thanh. */
  function scrollTabToNext(btn, smooth) {
    if (!btn || typeof btn.getBoundingClientRect !== "function") return;
    const bar = btn.closest ? btn.closest(".tabs") : null;
    if (!bar || typeof bar.scrollTo !== "function") return;
    const max = Math.max(0, (bar.scrollWidth || 0) - (bar.clientWidth || 0));
    if (!max) return;
    const barRect = bar.getBoundingClientRect();
    const next = btn.nextElementSibling;
    let target;
    if (next && typeof next.getBoundingClientRect === "function") {
      const cs = window.getComputedStyle ? window.getComputedStyle(bar) : null;
      const step = (cs && (parseFloat(cs.columnGap) || parseFloat(cs.gap))) || 3;
      const borderR = (cs && parseFloat(cs.borderRightWidth)) || 1;
      target =
        (bar.scrollLeft || 0) +
        (next.getBoundingClientRect().right - barRect.right) +
        step +
        borderR;
    } else {
      target = max;
    }
    const left = Math.min(max, Math.max(0, target));
    const reduce =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bar.scrollTo({ left, behavior: smooth && !reduce ? "smooth" : "auto" });
  }

  /* ---------- back ---------- */
  /* Mỗi mục lịch sử của app mang theo "truoc": số bước lùi để về trang liền trước
     (2 khi đi qua Mục lục, vì giữa hai trang có mục sentinel của drawer).
     Không có "truoc" nghĩa là mở thẳng vào trang này: nút ← về trang cha. */
  const buocLui = () => (history.state && history.state.truoc) || 0;
  function trangCha() {
    const parts = (location.hash || "#/").replace(/^#/, "").split("?")[0].split("/").filter(Boolean);
    if (parts[0] === "subject" && parts.length > 2) return "#/subject/" + parts[1];
    if (parts[0] === "thi-thu") return "#/luyen-thi";
    if (parts.length > 1 && ["tin-hoc", "dung-cu", "so-do", "luyen-thi"].includes(parts[0])) return "#/" + parts[0];
    return "#/";
  }
  /* Có ở mọi trang; chỉ ẩn khi đang ở trang chủ mà phía sau không còn trang nào */
  function capNhatNutLui() {
    const h = location.hash || "#/";
    backBtn.hidden = (h === "#/" || h === "#") && !buocLui();
  }
  backBtn.addEventListener("click", () => {
    if (drawerEl && drawerEl.classList.contains("is-open")) return closeDrawer();
    const n = buocLui();
    drawerReturn = null;
    if (n) history.go(-n);
    else thayTrang(trangCha());
  });

  if (!history.state) { try { history.replaceState({ goc: 1 }, "", location.href); } catch (e) {} }
  window.addEventListener("hashchange", () => {
    const st = history.state;
    if (!(st && (st.truoc || st.goc || st.drawer))) {
      try { history.replaceState(thayTu || { truoc: tuMucLuc ? 2 : 1 }, "", location.href); } catch (e) {}
    }
    tuMucLuc = false;
    thayTu = null;
    route();
  });

  /* v220 — Chống xuống dòng lẻ 1 từ cuối khối (vd câu hỏi "...tiếp / xúc").
     text-wrap:pretty trong CSS chỉ cứu được trên trình duyệt hỗ trợ; phần còn
     lại vẫn lẻ từ. Bộ chống lẻ tiến bộ bằng DOM: nếu dòng cuối của một khối
     chỉ có đúng 1 từ, từ áp chót nằm cùng text node và dòng trước còn >=3 từ,
     thay khoảng trắng giữa hai từ cuối bằng NBSP để từ áp chót xuống theo,
     dòng cuối thành 2 từ. Đo lại sau khi nối — vẫn lẻ hoặc tràn ngang thì
     hoàn nguyên. Chỉ đụng text node thuần; bỏ qua khối có input (câu điền),
     khối hidden; đánh dấu theo chữ ký (chiều rộng + độ dài + đuôi nội dung)
     để không thử lại vô hạn sau khi hoàn nguyên. Chạy sau mỗi lần đổi màn
     (MutationObserver), đổi kích thước cửa sổ và khi font tải xong. */
  const ORPHAN_SEL =
    ".exq, .qa-q, .ex-opt-text, .qa-trans-q, .qa-a-text, .doc p, .bk-result p, .exfb, .bk-sec p, .bk-sec-lead, .bk-definition p, .bk-intro, .bk-note p, details.exercise .prompt, details.exercise summary h3";
  let orphanBusy = false;
  let orphanTimer = 0;

  function orphanWordTop(ref) {
    const range = document.createRange();
    range.setStart(ref.node, ref.start);
    range.setEnd(ref.node, ref.end);
    const rects = range.getClientRects();
    return rects.length ? rects[0].top : null;
  }

  function fixOneOrphan(el) {
    if (!el || el.hidden || el.querySelector("input, select, textarea, button")) return;
    if (!el.getClientRects().length) return;
    const sig = el.clientWidth + "|" + el.textContent.length + "|" + el.textContent.slice(-40);
    if (el.dataset.orphanSig === sig) return;
    el.dataset.orphanSig = sig;
    const refs = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    let node;
    while ((node = walker.nextNode())) {
      const re = /\S+/g;
      let m;
      while ((m = re.exec(node.nodeValue))) {
        refs.push({ node, start: m.index, end: m.index + m[0].length });
      }
    }
    if (refs.length < 4) return;
    const last = refs[refs.length - 1];
    const lastTop = orphanWordTop(last);
    if (lastTop === null) return;
    let onLastLine = 1;
    for (let i = refs.length - 2; i >= 0; i--) {
      const t = orphanWordTop(refs[i]);
      if (t === null || Math.abs(t - lastTop) >= 3) break;
      onLastLine++;
      if (onLastLine > 1) return;
    }
    if (onLastLine !== 1) return;
    const prev = refs[refs.length - 2];
    if (prev.node !== last.node) return;
    if (!/^\s+$/.test(prev.node.nodeValue.slice(prev.end, last.start))) return;
    const prevTop = orphanWordTop(prev);
    if (prevTop === null) return;
    let prevLineCount = 1;
    for (let i = refs.length - 3; i >= 0 && prevLineCount < 3; i--) {
      const t = orphanWordTop(refs[i]);
      if (t === null || Math.abs(t - prevTop) >= 3) break;
      prevLineCount++;
    }
    if (prevLineCount < 3) return;
    const original = prev.node.nodeValue;
    prev.node.nodeValue =
      original.slice(0, prev.end) + "\u00A0" + original.slice(last.start);
    const joinedLast = { node: last.node, start: prev.end + 1, end: prev.end + 1 + (last.end - last.start) };
    const joinedPrev = { node: prev.node, start: prev.start, end: prev.end };
    const topLast = orphanWordTop(joinedLast);
    const topPrev = orphanWordTop(joinedPrev);
    const stillOrphan = topLast === null || topPrev === null || Math.abs(topLast - topPrev) >= 3;
    if (stillOrphan || el.scrollWidth > el.clientWidth + 1) {
      prev.node.nodeValue = original;
    }
  }

  function runOrphanFix() {
    if (orphanBusy) return;
    orphanBusy = true;
    try {
      document.querySelectorAll(ORPHAN_SEL).forEach(fixOneOrphan);
    } catch (e) {
      /* tiến bộ tuỳ chọn: lỗi ở bộ này không được làm hỏng app */
    }
    orphanBusy = false;
  }

  function scheduleOrphanFix() {
    if (orphanBusy) return;
    clearTimeout(orphanTimer);
    orphanTimer = setTimeout(runOrphanFix, 120);
  }

  init();
  new MutationObserver(scheduleOrphanFix).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  window.addEventListener("resize", scheduleOrphanFix);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleOrphanFix).catch(() => {});
  }
  scheduleOrphanFix();
  startContrastGuard();

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    /* Có bản mới: vừa mở, chưa chạm gì thì tự tải lại một lần; đang làm dở thì chỉ báo, người học tự bấm. */
    const coSan = !!navigator.serviceWorker.controller; let daCham = false, daBao = false;
    ["pointerdown", "keydown"].forEach((t) => window.addEventListener(t, () => { daCham = true; }, { capture: true, once: true, passive: true }));
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!coSan || daBao) return; daBao = true;
      if (!daCham && performance.now() < 15000) { location.reload(); return; }
      const b = document.createElement("div"); b.className = "ban-moi"; b.setAttribute("role", "status");
      b.innerHTML = '<span>Đã có bản mới của app.</span><button type="button" data-tai>Tải lại</button><button type="button" data-de>Để sau</button>';
      b.addEventListener("click", (e) => { if (e.target.closest("[data-tai]")) location.reload(); else if (e.target.closest("[data-de]")) b.remove(); });
      document.body.appendChild(b);
    });
    navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .then((reg) => {
        const nhac = () => { if (reg.waiting && reg.active) reg.waiting.postMessage("thay-ban"); };
        reg.addEventListener("updatefound", () => { const w = reg.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed") [300, 1500, 5000].forEach((t) => setTimeout(nhac, t)); }); });
        setTimeout(nhac, 1500);
        return reg.update && reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  Object.assign(APP, { exExamRoomCard, scrollTabToNext });
})();
