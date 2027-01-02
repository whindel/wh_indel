/* Bách khoa và giáo trình: danh sách chủ đề, kéo đổi thứ tự, trang chủ đề, trang sách.
   Tách từ app.js (v341). Các tệp app-*.js đưa hàm dùng chung qua window.APP; thứ tự nạp ở danh-sach-tep.mjs. */
(() => {
  "use strict";
  const APP = window.APP;
  const { appBadge, colorIcon, esc, fmtBkText, icon, norm, pairedTextOn, readableOn, renderSubject,
    scrollWhenSettled, state, subjectById, view } = APP;
  /* hàm ở tệp nạp sau: gọi qua APP lúc chạy */
  const scrollTabToNext = (...a) => APP.scrollTabToNext(...a);

  /* ---------- Bách Khoa ---------- */
  /* v242 — Sap xep thu tu bang cach giu lau (long-press) roi keo tha: dung cho
     danh sach chuyen de BACH KHOA va cac muc nho (bk-sec) trong tung chuyen de.
     Thu tu luu localStorage theo khoa truyen vao; cham thuong, cuon trang khong
     bi anh huong (keo qua 10px la huy lenh giu). */
  let bkDragEndAt = 0;
  function bkStoredOrder(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return Array.isArray(v) ? v : null;
    } catch (_) {
      return null;
    }
  }
  function bkSaveOrder(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (_) {}
  }
  function bkOrderByIndices(list, order) {
    const wrapped = list.map((x, i) => ({ x, i }));
    if (!order || !order.length) return wrapped;
    const pos = new Map(order.map((v, i) => [Number(v), i]));
    return wrapped.sort((a, b) => {
      const pa = pos.has(a.i) ? pos.get(a.i) : 100000 + a.i;
      const pb = pos.has(b.i) ? pos.get(b.i) : 100000 + b.i;
      return pa - pb || a.i - b.i;
    });
  }
  function attachBkDragReorder(container, itemSelector, storageKey, enabledFn, mode) {
    if (!container || container.dataset.bkDragBound) return;
    container.dataset.bkDragBound = "1";
    let timer = null, dragEl = null, items = [], origins = [], startIdx = 0, curIdx = 0;
    let downX = 0, downY = 0, pointerId = null, pressingEl = null;
    let scrollY0 = 0, lastX = 0, lastY = 0, rafId = 0, contRect0 = null;
    const clearVisual = () => {
      items.forEach((el) => {
        el.style.transform = "";
        el.style.transition = "";
        el.style.touchAction = "";
        el.classList.remove("bk-dragging");
        el.classList.remove("bk-drop-target");
      });
    };
    const stopAutoScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const endDrag = (commit) => {
      if (pressingEl) pressingEl.classList.remove("bk-pressing");
      pressingEl = null;
      clearTimeout(timer);
      timer = null;
      stopAutoScroll();
      if (!dragEl) return;
      const el = dragEl, from = startIdx, to = curIdx;
      dragEl = null;
      if (commit && to !== from) {
        if (mode === "swap") {
          /* v257 — Luoi mon: hoan vi 1-1 voi the dich, cac the con lai dung yen. */
          const targetEl = items[to];
          const elNext = el.nextSibling;
          targetEl.before(el);
          if (elNext) el.parentNode.insertBefore(targetEl, elNext);
          else el.parentNode.appendChild(targetEl);
        } else if (to > from) items[to].after(el);
        else items[to].before(el);
        bkDragEndAt = Date.now();
        if (navigator.vibrate) navigator.vibrate(25);
        if (storageKey) {
          const ids = Array.from(container.querySelectorAll(":scope > " + itemSelector)).map((n) =>
            n.dataset.idx !== undefined ? n.dataset.idx : n.dataset.title || n.dataset.id
          );
          bkSaveOrder(storageKey, ids);
        }
      }
      clearVisual();
      items = [];
      origins = [];
    };
    const updateDrag = () => {
      if (!dragEl) return;
      const scrolled = window.scrollY - scrollY0;
      const dx = lastX - downX;
      const dy = lastY - downY;
      /* v257 — Kep the dang keo luon trong vung chua: keo tran ra ngoai mep
         truoc day lam tran ngang ca trang va the nhu "mat" khoi luoi. */
      let tdx = dx;
      let tdy = dy + scrolled;
      if (contRect0) {
        const o0 = origins[startIdx];
        tdx = Math.max(contRect0.left - o0.l, Math.min(tdx, contRect0.right - (o0.l + o0.w)));
        const contTopLayout = contRect0.top + scrollY0;
        const contBotLayout = contRect0.bottom + scrollY0;
        const itemTopLayout = o0.t + scrollY0;
        tdy = Math.max(
          contTopLayout - itemTopLayout,
          Math.min(tdy, contBotLayout - (itemTopLayout + o0.h))
        );
      }
      dragEl.style.transform = `translate(${tdx}px, ${tdy}px) scale(1.03)`;
      const cx = origins[startIdx].cx + tdx;
      const cy = origins[startIdx].cy + (tdy - scrolled);
      /* v259 — O dich tinh theo dien tich chong lap lon nhat giua the dang keo
         va tung the con lai (nhin truc quan dung cam giac "dang keo len the nao"),
         thay vi diem tam truoc day de lam lech o dich khi the dang keo nam giua
         hai o. Khong chong lap o nao thi chon tam gan nhat tam the dang keo. */
      let target = -1;
      if (mode === "swap") {
        /* v259 — Luoi mon: o dich tinh bang hinh chu nhat THAT tren man hinh cua
           the dang keo (da gom transform) va tung the khac, khong qua phep bu
           toa do cua toan do goc — het lech o dich khi dang tu truot trang. */
        const dr = dragEl.getBoundingClientRect();
        const dcx = dr.left + dr.width / 2;
        const dcy = dr.top + dr.height / 2;
        /* v263 — O dich luoi mon chi "nhan" khi the dang keo chiem it nhat 25%
           dien tich cua the kia; chua du 25% thi van la o nha (tha tay quay ve
           cho cu, khong hien noi bat). Trong so cac o duoc chiem, chon muc chiem cao nhat. */
        let bestRatio = 0;
        target = startIdx;
        items.forEach((el, i) => {
          if (el === dragEl) return;
          const r = el.getBoundingClientRect();
          const ow = Math.min(dr.right, r.right) - Math.max(dr.left, r.left);
          const oh = Math.min(dr.bottom, r.bottom) - Math.max(dr.top, r.top);
          const area = ow > 0 && oh > 0 ? ow * oh : 0;
          const ratio = area / Math.max(1, r.width * r.height);
          if (ratio >= 0.25 && ratio > bestRatio) {
            bestRatio = ratio;
            target = i;
          }
        });
      } else {
        let bestArea = 0;
        let nearest = -1;
        let bestDist = Infinity;
        const dragL = origins[startIdx].l + tdx;
        const dragT = origins[startIdx].t + tdy - scrolled;
        const dragR = dragL + origins[startIdx].w;
        const dragB = dragT + origins[startIdx].h;
        origins.forEach((o, i) => {
          if (i === startIdx) return;
          const top = o.t - scrolled;
          const ow = Math.min(dragR, o.l + o.w) - Math.max(dragL, o.l);
          const oh = Math.min(dragB, top + o.h) - Math.max(dragT, top);
          const area = ow > 0 && oh > 0 ? ow * oh : 0;
          if (area > bestArea) {
            bestArea = area;
            target = i;
          }
          if (!area) {
            const d = (o.cx - cx) ** 2 + (o.cy - scrolled - cy) ** 2;
            if (d < bestDist) {
              bestDist = d;
              nearest = i;
            }
          }
        });
        if (bestArea <= 0) {
          const home = origins[startIdx];
          const homeTop = home.t - scrolled;
          const homeInside =
            cx >= home.l && cx <= home.l + home.w && cy >= homeTop && cy <= homeTop + home.h;
          target = homeInside ? startIdx : nearest;
        }
      }
      if (target < 0 || target === curIdx) return;
      curIdx = target;
      /* v256 — Cham rung nhe moi khi doi o dich de cam nhan vi tri bang tay,
         va danh dau noi bat o sap bi thay cho (ven net dut) de nhin ro se roi xuong dau. */
      if (navigator.vibrate) navigator.vibrate(8);
      items.forEach((el) => el.classList.remove("bk-drop-target"));
      if (target !== startIdx) items[target].classList.add("bk-drop-target");
      items.forEach((el, i) => {
        if (el === dragEl) return;
        let shiftX = 0, shiftY = 0;
        if (mode === "swap") {
          /* v258 — Luoi mon: cac the con lai dung yen hoan toan khi keo;
             chi the dang keo di chuyen, the dich duoc danh dau bang vien
             bk-drop-target (them o tren). */
          shiftX = 0;
          shiftY = 0;
        } else if (target > startIdx && i > startIdx && i <= target) {
          shiftX = origins[i - 1].l - origins[i].l;
          shiftY = origins[i - 1].t - origins[i].t;
        } else if (target < startIdx && i >= target && i < startIdx) {
          shiftX = origins[i + 1].l - origins[i].l;
          shiftY = origins[i + 1].t - origins[i].t;
        }
        el.style.transition = "transform .12s ease";
        el.style.transform = shiftX || shiftY ? `translate(${shiftX}px, ${shiftY}px)` : "";
      });
    };
    /* v255 — Tu truot man hinh khi keo giu o mep tren/duoi: giu o day duoi de
       trang tu truot xuong cac muc phia duoi (va nguoc lai), toc do tang dan
       theo do gan mep; toa do keo duoc bu theo luong da cuon de the van bam tay. */
    const autoScrollTick = () => {
      if (!dragEl) return;
      const margin = 90;
      const vh = window.innerHeight || 0;
      let speed = 0;
      if (lastY > vh - margin) speed = 4 + ((lastY - (vh - margin)) / margin) * 12;
      else if (lastY < margin) speed = -(4 + ((margin - lastY) / margin) * 12);
      if (speed) window.scrollBy(0, speed);
      updateDrag();
      rafId = requestAnimationFrame(autoScrollTick);
    };
    container.addEventListener("contextmenu", (e) => e.preventDefault());
    container.addEventListener(
      "touchmove",
      (e) => {
        if (dragEl) e.preventDefault();
      },
      { passive: false }
    );
    container.addEventListener("pointerdown", (e) => {
      if (enabledFn && !enabledFn()) return;
      const item = e.target.closest(itemSelector);
      if (!item || (e.button !== undefined && e.button !== 0)) return;
      pressingEl = item;
      item.classList.add("bk-pressing");
      clearTimeout(timer);
      downX = e.clientX;
      downY = e.clientY;
      pointerId = e.pointerId;
      timer = setTimeout(() => {
        timer = null;
        items = Array.from(container.querySelectorAll(":scope > " + itemSelector));
        if (items.length < 2) return;
        dragEl = item;
        startIdx = items.indexOf(item);
        curIdx = startIdx;
        scrollY0 = window.scrollY;
        lastX = downX;
        lastY = downY;
        origins = items.map((el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
        });
        contRect0 = container.getBoundingClientRect();
        item.classList.add("bk-dragging");
        item.style.transition = "none";
        item.style.touchAction = "none";
        try {
          container.setPointerCapture(e.pointerId);
        } catch (_) {}
        if (navigator.vibrate) navigator.vibrate(12);
        stopAutoScroll();
        rafId = requestAnimationFrame(autoScrollTick);
      }, 350);
    });
    container.addEventListener("pointermove", (e) => {
      if (!dragEl) {
        if (timer && (Math.abs(e.clientX - downX) > 10 || Math.abs(e.clientY - downY) > 10)) {
          clearTimeout(timer);
          timer = null;
          if (pressingEl) pressingEl.classList.remove("bk-pressing");
          pressingEl = null;
        }
        return;
      }
      if (e.pointerId !== pointerId) return;
      lastX = e.clientX;
      lastY = e.clientY;
      updateDrag();
    });
    container.addEventListener("pointerup", (e) => {
      if (!dragEl && timer) {
        clearTimeout(timer);
        timer = null;
        if (pressingEl) pressingEl.classList.remove("bk-pressing");
        pressingEl = null;
      }
      if (dragEl && e.pointerId === pointerId) endDrag(true);
    });
    container.addEventListener("pointercancel", (e) => {
      if (pressingEl) pressingEl.classList.remove("bk-pressing");
      pressingEl = null;
      if (dragEl && e.pointerId === pointerId) endDrag(false);
      else {
        clearTimeout(timer);
        timer = null;
      }
    });
    container.addEventListener(
      "click",
      (e) => {
        if (Date.now() - bkDragEndAt < 450) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );
  }



  function renderBkList(topics, s) {
    const storedTitles = bkStoredOrder(`whindel_bk_topic_order_${s.id}`);
    let orderedTopics = topics.map((t, i) => ({ t, i }));
    if (storedTitles && storedTitles.length) {
      const pos = new Map(storedTitles.map((title, k) => [title, k]));
      orderedTopics.sort((a, b) => {
        const pa = pos.has(a.t.title) ? pos.get(a.t.title) : 100000 + a.i;
        const pb = pos.has(b.t.title) ? pos.get(b.t.title) : 100000 + b.i;
        return pa - pb || a.i - b.i;
      });
    }
    return `${s.id === "mh6-02" && window.TINHOC ? `<div class="th-mon">${window.TINHOC.card()}</div>` : ""}
      <p class="bk-hint">${topics.length} chuyên đề · Chạm để đọc · Giữ lâu để sắp xếp</p>
      <div class="bk-topics${topics.length <= 3 ? " bk-topics-fill" : ""}">
        ${orderedTopics
          .map(({ t, i }) => {
            const iconHtml = t.appIcon
              ? `<span class="app-badge">${appBadge(t.appIcon)}</span>`
              : `<span class="bk-ring"><span class="bk-lineic" aria-hidden="true">${icon(t.icon)}</span></span>`;
            let styleAttr = "";
            let nameStyleAttr = "";
            if (t.accSoft) {
              /* Màu chữ đặt thẳng trên .bk-name/.chev theo nền của chính hàng (nền dữ liệu không ăn theo theme);
                 đặt ở thẻ cha không có tác dụng vì .bk-name tự khai color trong CSS. */
              const tc = pairedTextOn(t.accSoft);
              styleAttr = ` style="background:${t.accSoft};border-color:${t.accent || "#0f766e"}40"`;
              nameStyleAttr = ` style="color:${tc}"`;
            }
            return `
          <a class="bk-topic" href="#/subject/${encodeURIComponent(s.id)}/bach-khoa/${i}" data-idx="${i}" data-title="${esc(t.title)}"${styleAttr}>
            ${iconHtml}
            <span class="bk-name"${nameStyleAttr}>${esc(t.title)}</span>
            <span class="chev"${nameStyleAttr} aria-hidden="true">${icon("chevron")}</span>
          </a>`;
          })
          .join("")}
      </div>`;
  }

  function renderBkTopic(id, index) {
    const s = subjectById(id);
    const topics = s ? state.docs[s.id]?.bach_khoa : null;
    const t = Array.isArray(topics) ? topics[index] : null;
    if (!s || !t) {
      renderSubject(id);
      return;
    }

    document.title = `${t.title} · ${s.name}`;

    const points = Array.isArray(t.points) ? t.points : [];
    const refs = Array.isArray(t.refs) ? t.refs : [];
    const sections = Array.isArray(t.sections) ? t.sections : [];
    const paras = (p) => (Array.isArray(p) ? p : p ? [p] : []);
    let bgHidden = false;
    try {
      bgHidden = localStorage.getItem("whindel_bk_bg_hidden") === "1";
    } catch (_) {}

    const eyeSvg = (hidden) =>
      hidden
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.3"/><path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a10.2 10.2 0 0 0 5.4-1.6"/></svg>';

    const summaryHtml = points.length
      ? `<section class="bk-sec bk-summary"><h2>Nội dung chính</h2><ul class="bk-ul">${points.map((p) => `<li>${fmtBkText(p)}</li>`).join("")}</ul></section>`
      : "";
    /* Tones 800: đủ đậm để đạt ≥4.5:1 khi làm chữ trên nền soft lẫn khi làm nền của tab đang chọn (chữ trắng) */
    const RAINBOW = [
      { solid: "#991b1b", soft: "#fdeaea" },
      { solid: "#9a3412", soft: "#fdf0e6" },
      { solid: "#854d0e", soft: "#fdf6e0" },
      { solid: "#166534", soft: "#e5f6ec" },
      { solid: "#1e40af", soft: "#e8effc" },
      { solid: "#3730a3", soft: "#ececfb" },
      { solid: "#6b21a8", soft: "#f6eafd" },
    ];
    const secHtml = (sec, idAttr = "", grp = null, idx = null) => {
      const liHtml = (x) => {
        if (!grp) return `<li>${fmtBkText(x)}</li>`;
        const ci = String(x).indexOf(":");
        if (ci > 0 && ci < 42)
          return `<li><span class="bk-vark">${esc(String(x).slice(0, ci))}: </span>${fmtBkText(String(x).slice(ci + 1).trim())}</li>`;
        return `<li>${fmtBkText(x)}</li>`;
      };
      const headHtml = grp
        ? `<div class="bk-seccard-head"><h2>${esc(sec.h)}</h2><span class="bk-sectag" style="color:${readableOn(grp.color, grp.bg)};background:${grp.bg}">${esc(grp.label)}</span></div>`
        : `<h2>${esc(sec.h)}</h2>`;
      return `
          <section class="bk-sec${grp ? " bk-seccard" : ""}"${idAttr ? ` id="${idAttr}"` : ""}${idx !== null && idx !== undefined ? ` data-idx="${idx}"` : ""}>
            ${headHtml}
            ${paras(sec.p).map((p) => (grp ? `<p class="bk-sec-lead">${fmtBkText(p)}</p>` : `<p>${fmtBkText(p)}</p>`)).join("")}
            ${Array.isArray(sec.ul) && sec.ul.length
              ? `<ul class="bk-ul${grp ? " bk-varlist" : ""}">${sec.ul.map(liHtml).join("")}</ul>`
              : ""}
            ${Array.isArray(sec.ol) && sec.ol.length
              ? `<ol class="bk-ol${grp ? " bk-varlist" : ""}">${sec.ol.map(liHtml).join("")}</ol>`
              : ""}
          </section>`;
    };
    const detailSectionsHtml = bkOrderByIndices(
      sections,
      bkStoredOrder(`whindel_bk_sec_${s.id}_${index}`)
    )
      .map(({ x: sec, i }) => secHtml(sec, "", null, i))
      .join("");
    const groups = (Array.isArray(t.groups) ? t.groups : []).filter(
      (g) => g && Array.isArray(g.sections) && g.sections.length
    );
    const subtabBarHtml = groups.length
      ? `<div class="tabs bk-subtabs" role="tablist" aria-label="Mục con" style="margin:12px 0 10px">${groups
          .map(
            (g, i) => `<button type="button" class="tab-btn bk-subtab" role="tab" data-group="${i}" aria-selected="${i === 0}" style="--subc:${RAINBOW[i % 7].solid};--subcSoft:${RAINBOW[i % 7].soft}"><span class="tl">${esc(g.label)}</span></button>`
          )
          .join("")}</div>`
      : "";
    const subPanelsHtml = groups.length
      ? groups
          .map(
            (g, i) => `<div class="bk-subpanel" data-panel="${i}"${i === 0 ? "" : " hidden"}>${bkOrderByIndices(g.sections, bkStoredOrder(`whindel_bk_sec_${s.id}_${index}_g${i}`)).map(({ x: sec, i: si }) => secHtml(sec, `bk-sec-${i}-${si}`, { label: g.label, color: RAINBOW[i % 7].solid, bg: RAINBOW[i % 7].soft }, si)).join("")}</div>`
          )
          .join("")
      : "";
    const searchBarHtml = groups.length
      ? `<div class="bk-search">
          <div class="bk-search-box">
            <span class="bk-search-ico" aria-hidden="true">${icon("search")}</span>
            <input class="bk-search-input" id="bkSearchInput" type="search" inputmode="search" autocomplete="off" placeholder="${esc(t.searchPlaceholder || "Tìm trong chuyên đề")}" aria-label="Tìm nhanh trong chuyên đề này">
            <button type="button" class="bk-search-clear" id="bkSearchClear" hidden>Xóa</button>
          </div>
          <p class="bk-search-hint">${esc(t.searchHint || "Gõ từ khóa liên quan đến thao tác cần làm — kết quả hiện ngay bên dưới; bấm vào một kết quả để mở đúng mục chứa nội dung đó.")}</p>
          <div class="bk-search-results" id="bkSearchResults" hidden></div>
        </div>`
      : "";
    const shownSummary = groups.length ? "" : summaryHtml;
    const detailsKicker = shownSummary && (detailSectionsHtml || subPanelsHtml)
      ? `<p class="bk-details-kicker">Giải thích chi tiết</p>`
      : "";
    const bodySectionsHtml =
      shownSummary + detailsKicker + (groups.length ? subPanelsHtml : detailSectionsHtml);

    view.innerHTML = `
      <article class="bk-article fade">
        <header class="bk-article-head">
          ${t.appIcon ? `<span class="app-badge">${appBadge(t.appIcon)}</span>` : `<span class="bk-ring bk-ring-lg"><span aria-hidden="true">${colorIcon(t.icon)}</span></span>`}
          <div>
            <p class="bk-kicker">Bách Khoa · ${esc(s.name)}</p>
            <h1>${esc(t.title)}</h1>
            ${t.en ? `<p class="bk-en">${esc(t.en)}</p>` : ""}
          </div>
        </header>

        ${t.definition
          ? `<div class="bk-definition"><span class="bk-def-label">Định nghĩa</span><p>${fmtBkText(t.definition)}</p></div>`
          : t.intro
            ? `<p class="bk-intro">${fmtBkText(t.intro)}</p>`
            : ""}

        ${groups.length ? `<div class="bk-toollbar">${searchBarHtml}${subtabBarHtml}</div>` : ""}
        ${bodySectionsHtml
          ? groups.length
            ? `<div class="bk-subwrap">${bodySectionsHtml}</div>`
            : `<div class="bk-body-card${bgHidden ? " is-bg-hidden" : ""}" id="bkBodyCard">
              <button type="button" class="bk-bg-toggle" id="bkBgToggle" aria-pressed="${bgHidden ? "true" : "false"}" title="${bgHidden ? "Hiện nền trắng" : "Ẩn nền để xem nền sao"}">
                ${eyeSvg(bgHidden)}
                <span>${bgHidden ? "Hiện nền" : "Ẩn nền"}</span>
              </button>
              ${bodySectionsHtml}
            </div>`
          : ""}

        ${t.note ? `<div class="bk-note"><b>Lưu ý</b><p>${fmtBkText(t.note)}</p></div>` : ""}

        ${refs.length ? `
          <section class="bk-sec">
            <h2>Tài liệu tham khảo</h2>
            <ul class="bk-refs">
              ${refs.map((r) => `
                <li>
                  <div class="bk-ref-head">
                    ${r.url
                      ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)} ↗</a>`
                      : `<strong>${esc(r.title)}</strong>`}
                    ${r.tag ? `<span class="bk-tag">${esc(r.tag)}</span>` : ""}
                  </div>
                  ${r.note ? `<p>${fmtBkText(r.note)}</p>` : ""}
                </li>`).join("")}
            </ul>
          </section>` : ""}

        <a class="bk-back" href="#/subject/${encodeURIComponent(s.id)}">← Quay lại Bách Khoa</a>
      </article>`;

    const subBtns = view.querySelectorAll(".bk-subtab");
    const subPanels = subBtns && subBtns.length ? view.querySelectorAll(".bk-subpanel") : [];
    function activateGroup(gi) {
      if (!subBtns || !subBtns.length) return;
      subBtns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.group === String(gi))));
      subPanels.forEach((p) => {
        if (p.dataset.panel === String(gi)) p.removeAttribute("hidden");
        else p.setAttribute("hidden", "");
      });
      const btn = [...subBtns].find((b) => b.dataset.group === String(gi));
      if (btn) scrollTabToNext(btn, true);
    }
    if (subBtns && subBtns.length) {
      subBtns.forEach((btn) => btn.addEventListener("click", () => activateGroup(btn.dataset.group)));
    }

    /* v242 — Giu lau roi keo de sap xep cac muc nho trong chuyen de
       (detail: trong .bk-body-card; co nhom: trong tung .bk-subpanel). */
    if (groups.length) {
      view.querySelectorAll(".bk-subpanel").forEach((panel) => {
        attachBkDragReorder(
          panel,
          ".bk-sec[data-idx]",
          `whindel_bk_sec_${s.id}_${index}_g${panel.dataset.panel}`
        );
      });
    } else {
      attachBkDragReorder(
        view.querySelector(".bk-body-card"),
        ".bk-sec[data-idx]",
        `whindel_bk_sec_${s.id}_${index}`
      );
    }

    if (groups.length) {
      const searchIndex = [];
      groups.forEach((g, gi) =>
        g.sections.forEach((sec, si) => {
          const lines = [
            ...(Array.isArray(sec.p) ? sec.p : sec.p ? [sec.p] : []),
            ...(Array.isArray(sec.ul) ? sec.ul : []),
            ...(Array.isArray(sec.ol) ? sec.ol : []),
          ];
          searchIndex.push({
            gi,
            si,
            label: g.label,
            h: sec.h || "",
            lines,
            hay: norm([g.label, sec.h, ...lines].join(" ")),
          });
        })
      );
      const inp = document.getElementById("bkSearchInput");
      const resBox = document.getElementById("bkSearchResults");
      const clrBtn = document.getElementById("bkSearchClear");
      function clearBkHighlights() {
        document.querySelectorAll(".bk-hl").forEach((el) => {
          el.parentNode && el.parentNode.replaceChild(document.createTextNode(el.textContent), el);
        });
      }
      function applyBkHighlights(root, toks) {
        try {
          if (!root || !root.ownerDocument || !toks.length) return;
          const doc = root.ownerDocument;
          const walker = doc.createTreeWalker(root, 4, {
            acceptNode(node) {
              if (!node.nodeValue || !node.nodeValue.trim()) return 2;
              const p = node.parentElement;
              if (!p || p.closest(".bk-hl")) return 2;
              return 1;
            },
          });
          const nodes = [];
          while (walker.nextNode()) nodes.push(walker.currentNode);
          nodes.forEach((node) => {
            const text = node.nodeValue;
            const rx = /[A-Za-z0-9À-ỹ]+/gu;
            let last = 0;
            let changed = false;
            let m;
            const frag = doc.createDocumentFragment();
            while ((m = rx.exec(text))) {
              const w = m[0];
              const nw = norm(w);
              if (toks.some((tk) => nw === tk || nw.startsWith(tk))) {
                if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
                const st = doc.createElement("strong");
                st.className = "bk-hl";
                st.textContent = w;
                frag.appendChild(st);
                last = m.index + w.length;
                changed = true;
              }
            }
            if (!changed) return;
            if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
            node.parentNode.replaceChild(frag, node);
          });
        } catch (_) {}
      }
      if (inp && resBox) {
        const runSearch = () => {
          clearBkHighlights();
          const raw = inp.value.trim();
          if (clrBtn) clrBtn.hidden = !raw;
          const q = norm(raw);
          if (q.length < 2) {
            resBox.hidden = true;
            resBox.innerHTML = "";
            return;
          }
          const toks = q.split(/\s+/).filter(Boolean);
          const hits = searchIndex.filter((it) => toks.every((tk) => it.hay.includes(tk))).slice(0, 8);
          resBox.hidden = false;
          if (!hits.length) {
            resBox.innerHTML = `<p class="bk-results-title">Kết quả tìm kiếm</p><p class="bk-search-empty">Không tìm thấy “${esc(raw)}”. Thử từ khóa khác như “lọc”, “in”, “nền”.</p>`;
            return;
          }
          const hl = (text) => {
            const rx = /[A-Za-z0-9À-ỹ]+/gu;
            let out = "";
            let last = 0;
            let m;
            while ((m = rx.exec(text))) {
              const w = m[0];
              const nw = norm(w);
              if (toks.some((tk) => nw === tk || nw.startsWith(tk))) {
                out += esc(text.slice(last, m.index)) + `<strong class="bk-hl">${esc(w)}</strong>`;
                last = m.index + w.length;
              }
            }
            return out + esc(text.slice(last));
          };
          resBox.innerHTML = `<p class="bk-results-title">Kết quả tìm kiếm</p>` + hits
            .map(
              (it, hi) => {
                const line = it.lines.find((l) => toks.some((tk) => norm(l).includes(tk))) || it.lines[0] || "";
                return `<button type="button" class="bk-result" data-idx="${hi}"><span class="bk-result-tag" style="color:${RAINBOW[it.gi % 7].solid};background:${RAINBOW[it.gi % 7].soft}">${esc(it.label)}</span><h4>${hl(it.h)}</h4><p>${hl(line)}</p></button>`;
              }
            )
            .join("");
          resBox.querySelectorAll(".bk-result").forEach((b, hi) =>
            b.addEventListener("click", () => {
              const it = hits[hi];
              activateGroup(it.gi);
              const el = document.getElementById(`bk-sec-${it.gi}-${it.si}`);
              if (el) applyBkHighlights(el.closest(".bk-subpanel") || el, toks);
              inp.blur();
              if (el) scrollWhenSettled(el, "start");
            })
          );
        };
        inp.addEventListener("input", runSearch);
        if (clrBtn) {
          clrBtn.addEventListener("click", () => {
            inp.value = "";
            runSearch();
            inp.focus();
          });
        }
      }
    }

    const bkCard = document.getElementById("bkBodyCard");
    const bkToggle = document.getElementById("bkBgToggle");
    if (bkCard && bkToggle) {
      bkToggle.addEventListener("click", () => {
        const nextHidden = !bkCard.classList.contains("is-bg-hidden");
        bkCard.classList.toggle("is-bg-hidden", nextHidden);
        bkToggle.setAttribute("aria-pressed", String(nextHidden));
        bkToggle.setAttribute("title", nextHidden ? "Hiện nền trắng" : "Ẩn nền để xem nền sao");
        bkToggle.innerHTML = `${eyeSvg(nextHidden)}<span>${nextHidden ? "Hiện nền" : "Ẩn nền"}</span>`;
        try {
          localStorage.setItem("whindel_bk_bg_hidden", nextHidden ? "1" : "0");
        } catch (_) {}
      });
    }
  }

  function renderTextbook(it) {
    if (Array.isArray(it.units) && it.units.length) return renderBook(it);
    return `
      <article class="doc">
        <h3>${esc(it.title)}</h3>
        ${it.summary ? `<p>${fmtBkText(it.summary)}</p>` : ""}
        ${it.source ? `<div class="source">${icon("folder")}${esc(it.source)}</div>` : ""}
      </article>`;
  }

  const BU_SPEAKERS = new Set(["Alex", "Carey", "Frank", "Susan", "Student"]);

  const fixBlankNum = (t) => t.replace(/([A-Za-z]{1,3})(\d)\s+(_{2,})/g, "$1 $2. $3");

  function renderBookLine(line) {
    let body = fmtBkText(line);
    const colon = line.match(/^([A-Z]{1,2}):\s+(.*)$/);
    const named = !colon && line.match(/^([A-Z][a-z]{1,12})\s+(.*)$/);
    if (colon) body = `<b class="bu-speaker">${esc(colon[1])}:</b> ${fmtBkText(colon[2])}`;
    else if (named && BU_SPEAKERS.has(named[1])) body = `<b class="bu-speaker">${esc(named[1])}</b> ${fmtBkText(named[2])}`;
    if (/^([-•]|\d+\.|[A-H]\.)\s/.test(line)) return `<p class="bu-line bu-item">${body}</p>`;
    return `<p class="bu-line">${body}</p>`;
  }

  // Gom các dòng bảng "|" liên tiếp (kèm mảnh ngắn thuộc bảng bị trích xuất rời) thành một khối bảng duy nhất;
  // hàng tiêu đề lặp lại liên tiếp (lỗi trích xuất) được bỏ qua.
  function renderBookLines(lines) {
    const isPipe = (l) => /\s\|\s/.test(l);
    const isFrag = (l) => l.trim().split(/\s+/).filter(Boolean).length <= 4;
    const out = [];
    let i = 0;
    while (i < lines.length) {
      if (!isPipe(lines[i])) {
        out.push(renderBookLine(lines[i]));
        i++;
        continue;
      }
      const rows = [];
      let prevKey = "";
      while (i < lines.length && (isPipe(lines[i]) || isFrag(lines[i]))) {
        const cells = isPipe(lines[i]) ? lines[i].split(/\s\|\s/) : [lines[i]];
        const key = cells.join("|");
        if (key !== prevKey) rows.push(cells);
        prevKey = key;
        i++;
      }
      out.push(
        `<div class="bu-table">${rows
          .map((cells) => `<div class="bu-trow">${cells.map((c) => `<span class="bu-cell">${fmtBkText(fixBlankNum(c))}</span>`).join("")}</div>`)
          .join("")}</div>`
      );
    }
    return out.join("");
  }

  function renderBook(it) {
    return `
      <article class="book fade">
        <header class="book-head">
          <p class="book-kicker">Giáo trình · đọc trực tuyến</p>
          <h2>${esc(it.title)}</h2>
          <div class="book-meta">
            <span>${it.units.length} ${esc(it.unit_label || "phần")}</span>
            ${it.stats && it.stats.lines ? `<span>${it.stats.lines} dòng</span>` : ""}
          </div>
        </header>
        ${it.summary || it.source || it.note ? `
          <details class="book-about">
            <summary>Về bản đọc này</summary>
            ${it.summary ? `<p>${fmtBkText(it.summary)}</p>` : ""}
            ${it.source ? `<div class="source">${icon("folder")}${esc(it.source)}</div>` : ""}
            ${it.note ? `<p class="book-about-note">${fmtBkText(it.note)}</p>` : ""}
          </details>` : ""}
        <div class="book-units">
          ${it.units
            .map(
              (u) => `
            <details class="book-unit">
              <summary>
                <span class="bu-code">${esc(u.code)}</span>
                <span class="bu-title">${esc(u.title)}</span>
                <span class="bu-count">${u.sections.length} mục</span>
              </summary>
              <div class="bu-body">
                ${u.sections
                  .map(
                    (sec) => `
                  <section class="bu-sec">
                    <h4>${esc(sec.h)}</h4>
                    ${renderBookLines(sec.lines || [])}
                  </section>`
                  )
                  .join("")}
              </div>
            </details>`
            )
            .join("")}
        </div>
      </article>`;
  }

  // Đường dẫn sang chuyên đề Bách Khoa của câu hỏi (trường `bk` = chỉ số chủ đề trong bach_khoa của môn).
  function bkTopicTitle(sid, idx) {
    const topics = sid && state.docs && state.docs[sid] && state.docs[sid].bach_khoa;
    const t = Array.isArray(topics) ? topics[idx] : null;
    return t && t.title ? t.title : "";
  }
  function bkLinkHtml(sid, idx) {
    const title = bkTopicTitle(sid, idx);
    if (!sid || !title) return "";
    return `<a class="ex-bkgo" href="#/subject/${encodeURIComponent(sid)}/bach-khoa/${idx}">📖 Học thêm ở: ${esc(title)} →</a>`;
  }

  Object.assign(APP, { attachBkDragReorder, bkLinkHtml, bkStoredOrder, bkTopicTitle, renderBkList, renderBkTopic,
    renderTextbook });
})();
