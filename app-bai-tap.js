/* Bài tập: nhóm bài, ôn câu khó, làm bài, chấm, đề kiểm tra.
   Tách từ app.js (v341). Các tệp app-*.js đưa hàm dùng chung qua window.APP; thứ tự nạp ở danh-sach-tep.mjs. */
(() => {
  "use strict";
  const APP = window.APP;
  const { bkLinkHtml, bkTopicTitle, emptyState, esc, fmtBkText, fmtExText, fmtSafetyWhy, icon, norm,
    renderTabContent, scrollWhenSettled, state, subjectById } = APP;
  /* hàm ở tệp nạp sau: gọi qua APP lúc chạy */
  const exExamRoomCard = (...a) => APP.exExamRoomCard(...a);

  function renderExercise(it, opts) {
    if (Array.isArray(it.items) && it.items.length) return renderExerciseSet(it, opts);
    const sid = (opts && opts.sid) || "";
    const qid = sid ? exHardQid(sid, "plain", it) : "";
    const hardEntry = exHardEntry(sid, qid);
    const hardPinCls = exHardIsPin(hardEntry) ? " is-pin" : "";
    const hardWrongCls = exHardIsWrong(hardEntry) ? " is-wrong" : "";
    const transBtn = it.vi ? `<button type="button" class="qa-trans-btn" aria-expanded="false">Dịch</button>` : "";
    const toolsRow = sid
      ? `<div class="ex-trans-row">${exHardBtnHtml(sid, qid, "Ghim ôn: " + (it.title || ""))}${transBtn}</div>`
      : it.vi
        ? `<div class="ex-trans-row"><button type="button" class="qa-trans-btn" aria-expanded="false">Dịch</button></div>`
        : "";
    return `
      <details class="exercise${hardPinCls}${hardWrongCls}"${qid ? ` data-qid="${esc(qid)}" data-sid="${esc(sid)}"` : ""}>
        <summary>
          ${it.level ? `<span class="level">${esc(it.level)}</span>` : ""}
          <h3>${esc(it.title)}</h3>
        </summary>
        ${toolsRow}
        ${it.prompt ? `<p class="prompt">${fmtExText(it.prompt)}</p>` : ""}
        ${exMediaHtml(it)}
        ${it.vi ? `<div class="qa-trans" hidden><p class="qa-trans-q">${fmtExText(it.vi)}</p></div>` : ""}
        ${it.answer ? `<div class="answer"><b>Lời giải</b>${fmtExText(it.answer)}${it.av ? ` <span class="exfb-av">— ${esc(it.av)}</span>` : ""}</div>` : ""}
        ${bkLinkHtml(opts && opts.sid, it.bk)}
      </details>`;
  }

  /* ---------- Nhóm Bài tập ---------- */

  function exGroupsFor(s) {
    const allSets = (((s && state.docs && state.docs[s.id] && state.docs[s.id].bai_tap) || (s && s.bai_tap)) || []);
    const examCount = allSets.filter((x) => x.group === "exam").reduce((n, x) => n + (x.items || []).length, 0);
    const testSets = allSets.filter((x) => x.group === "examtest");
    const testCount = testSets.reduce((n, x) => n + (x.items || []).length, 0);
    const testGroup = testCount
      ? { key: "examtest", label: "ĐỀ THI THỬ — 40 CÂU MỖI BỘ", desc: `${testSets.length} bộ đề thi thử (mỗi bộ 28 câu đề cương + 12 câu ngoài). Làm liền như thi thật trong 45 phút, nộp bài mới xem đáp án.` }
      : null;
    if (s && s.id === "mh6-01")
      return [
        ...(testGroup ? [testGroup] : []),
        { key: "exam", label: "ĐỀ CƯƠNG ÔN THI", desc: `${examCount} câu trắc nghiệm theo 12 unit (kèm đáp án tự giải).` },
        { key: "unit", label: "Bài tập theo unit", desc: "Các bộ bài tập gộp chung, làm theo điểm yếu của mình." },
      ];
    return [
      ...(testGroup ? [testGroup] : []),
      { key: "exam", label: "ĐỀ CƯƠNG ÔN THI", desc: "Câu hỏi trắc nghiệm kết thúc môn (kèm đáp án và giải thích)." },
      { key: "unit", label: "Bài tập theo chủ đề", desc: "Các bộ bài tập gộp chung, làm theo điểm yếu của mình." },
    ];
  }

  function exGroupOf(item) {
    if (item.group === "exam") return "exam";
    if (item.group === "examtest") return "examtest";
    if (item.group === "unit") return "unit";
    return "unit";
  }

  function exSlug(title) {
    return norm(title || "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "set";
  }

  function exChapterShort(title) {
    let t = String(title || "");
    t = t.replace(/^Chương\s*(\d+)\s*[—–-]\s*/i, "Chương $1 — ");
    t = t.replace(/^Đề cương\s*·\s*/i, "Đề cương: ");
    return t;
  }

  function renderPlainGroup(plain, mode, s) {
    if (!plain.length) return "";
    const isVanDung =
      (s && s.id === "mh5-dn-02") ||
      plain.some((it) => /vận dụng|tình huống/i.test(String(it.level || "")));
    const title = isVanDung ? "Câu hỏi vận dụng" : "Bài tập tự luyện";
    const body =
      mode === "qa"
        ? plain.map((it, i) => renderQAPlain(it, i, { sid: s && s.id })).join("")
        : plain.map((it) => renderExercise(it, { sid: s && s.id })).join("");
    return `<div class="exgroup exgroup-plain">
      <button type="button" class="exg-head" aria-expanded="false">
        <span class="exg-name">${esc(title)}</span>
        <span class="exg-count">${plain.length} câu</span>
        <span class="exg-chev" aria-hidden="true">${icon("chevron")}</span>
      </button>
      <div class="exg-body" hidden>${body}</div>
    </div>`;
  }

  function exModeOf(sid) {
    try {
      const v = localStorage.getItem("whindel_ex_mode_" + sid);
      if (v === "qa" || v === "lam") return v;
    } catch (_) {}
    return (sid && state.exMode[sid]) || "lam";
  }

  function setExMode(sid, mode) {
    state.exMode[sid] = mode;
    try {
      localStorage.setItem("whindel_ex_mode_" + sid, mode);
    } catch (_) {}
  }

  /* ---------- Ôn câu khó (v286 — specs/002-on-cau-kho) ---------- */

  function exHardHash(s) {
    let h = 5381;
    const str = String(s || "");
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function exHardQText(item) {
    return (item && (item.q || item.prompt || item.title)) || "";
  }

  function exHardQid(sid, setSlug, item) {
    return [sid || "", setSlug || "plain", exHardHash(exNorm(exHardQText(item)))].join("|");
  }

  /* v291 — Tách bạch hai nguồn: ghim tay (is-pin) và câu sai tự động (is-wrong,
     chỉ khi chưa ghim tay) để bỏ ghim là rời mục ghim ngay, khỏi lẫn lộn. */
  function exHardIsPin(e) {
    return !!(e && e.pin);
  }

  function exHardIsWrong(e) {
    return !!(e && !e.pin && (e.wrong || 0) > 0 && (e.streak || 0) < 2);
  }

  function exHardIsHard(e) {
    return exHardIsPin(e) || exHardIsWrong(e);
  }

  function exHardApplyEntry(e, good, blank) {
    const entry = e || { pin: false, wrong: 0, streak: 0 };
    if (blank) return entry;
    if (good) entry.streak = (entry.streak || 0) + 1;
    else {
      entry.wrong = (entry.wrong || 0) + 1;
      entry.streak = 0;
    }
    return entry;
  }

  const exHardCache = {};

  function exHardStore(sid) {
    if (!sid) return {};
    if (exHardCache[sid]) return exHardCache[sid];
    let obj = {};
    try {
      obj = JSON.parse(localStorage.getItem("whindel_ex_hard_" + sid) || "{}") || {};
    } catch (_) {}
    exHardCache[sid] = obj;
    return obj;
  }

  function exHardSave(sid) {
    try {
      localStorage.setItem("whindel_ex_hard_" + sid, JSON.stringify(exHardCache[sid] || {}));
    } catch (_) {}
  }

  function exHardEntry(sid, qid) {
    if (!sid || !qid) return null;
    return exHardStore(sid)[qid] || null;
  }

  function exHardCounts(sid) {
    const st = exHardStore(sid);
    let pin = 0;
    let wrong = 0;
    Object.keys(st).forEach((k) => {
      if (exHardIsPin(st[k])) pin++;
      else if (exHardIsWrong(st[k])) wrong++;
    });
    return { pin: pin, wrong: wrong };
  }

  function exHardRefreshCounts(sid) {
    const c = exHardCounts(sid);
    document.querySelectorAll("[data-exhardcount-pin]").forEach((el) => {
      el.textContent = String(c.pin);
    });
    document.querySelectorAll("[data-exhardcount-wrong]").forEach((el) => {
      el.textContent = String(c.wrong);
    });
  }

  function exHardTogglePin(sid, qid) {
    const st = exHardStore(sid);
    const e = st[qid] || { pin: false, wrong: 0, streak: 0 };
    e.pin = !e.pin;
    st[qid] = e;
    exHardSave(sid);
    return e;
  }

  function exHardRecord(sid, qid, good, blank) {
    if (!sid || !qid || blank) return null;
    const st = exHardStore(sid);
    st[qid] = exHardApplyEntry(st[qid], good, false);
    exHardSave(sid);
    return st[qid];
  }

  /* v289 — Bộ lọc Câu đã ghim KHÔNG nhớ qua tải lại trang hay rời khỏi Bài tập:
     chỉ sống trong bộ nhớ của phiên hiện tại. Tải lại trang, rời tab Bài tập
     hoặc sang môn khác rồi quay lại thì tự tắt, hiện mọi mục như cũ. */
  let exHardFilterState = {};
  let exExamShowState = {};
  let exPinPartState = {};
  let exHardLastSid = null;

  function exHardFilterMode(sid) {
    const m = sid ? exHardFilterState[sid] : null;
    return m === "pin" || m === "wrong" ? m : "off";
  }

  function exHardSetFilter(sid, mode) {
    if (sid) exHardFilterState[sid] = mode === "pin" || mode === "wrong" ? mode : "off";
  }

  function exHardResetFilters() {
    exHardFilterState = {};
    exExamShowState = {};
    exPinPartState = {};
  }
  function exHardVaoMon(sid) { if (exHardLastSid && exHardLastSid !== sid) exHardResetFilters(); exHardLastSid = sid; }
  function exHasExamTest(sid) {
    const sets = (sid && state.docs && state.docs[sid] && state.docs[sid].bai_tap) || [];
    return sets.some((x) => x.group === "examtest");
  }
  function exExamDangMo(sid) { return !!exExamShowState[sid]; }
  function exApplyExamView(sid) {
    const on = !!(sid && exExamShowState[sid]);
    document.querySelectorAll(".exgroup").forEach((g) => {
      g.classList.toggle("ex-hard-hidden", on && !g.classList.contains("exgroup-examtest"));
    });
  }

  function exApplyPinParts(box, sid) {
    if (!box) return;
    const st = exPinPartState[sid];
    if (st !== "thi" && st !== "decuong") return;
    box.querySelectorAll(".exgroup").forEach((g) => {
      const isExam = g.classList.contains("exgroup-examtest");
      g.classList.toggle("ex-hard-hidden", st === "thi" ? !isExam : isExam);
    });
  }

  function exHardBtnHtml(sid, qid, label) {
    const e = exHardEntry(sid, qid);
    const pinned = !!(e && e.pin);
    return `<button type="button" class="ex-hard-btn${pinned ? " is-pinned" : ""}" data-exhardpin data-qid="${esc(qid || "")}" data-sid="${esc(sid || "")}" aria-pressed="${pinned ? "true" : "false"}" aria-label="${esc(label || "Ghim ôn câu này")}">${pinned ? "✓ Đã ghim" : "Ghim ôn"}</button>`;
  }

  function exVisibleItems(set) {
    return exSetItems(set).filter((el) => !el.classList.contains("ex-hard-hidden"));
  }

  function exHardApplyFilter(box, sid, mode) {
    if (!box) return;
    box.querySelectorAll(".ex-hard-hidden").forEach((el) => el.classList.remove("ex-hard-hidden"));
    const marker = mode === "pin" ? "is-pin" : mode === "wrong" ? "is-wrong" : null;
    const hasIn = (rootEl) =>
      rootEl.querySelector(
        ".exitem." + marker + ":not(.ex-hard-hidden),.qa-card." + marker + ",details.exercise." + marker
      );
    if (marker) {
      box.querySelectorAll(".exitem,.qa-card,details.exercise").forEach((el) => {
        if (!el.classList.contains(marker)) el.classList.add("ex-hard-hidden");
      });
      box.querySelectorAll(".exset").forEach((set) => {
        if (!hasIn(set)) set.classList.add("ex-hard-hidden");
      });
      box.querySelectorAll(".ex-chrow").forEach((row) => {
        if (!hasIn(row)) {
          row.classList.add("ex-hard-hidden");
          return;
        }
        const b = row.querySelector(".ex-chrow-body");
        if (b) b.hidden = false;
        row.classList.add("is-open");
        const h = row.querySelector(".ex-chrow-head");
        if (h) h.setAttribute("aria-expanded", "true");
      });
      box.querySelectorAll(".exgroup").forEach((grp) => {
        if (!hasIn(grp)) {
          grp.classList.add("ex-hard-hidden");
          return;
        }
        const b = grp.querySelector(".exg-body");
        if (b) b.hidden = false;
        grp.classList.add("is-open");
        const h = grp.querySelector(".exg-head");
        if (h) h.setAttribute("aria-expanded", "true");
      });
    }
    let hint = box.querySelector(".ex-hard-empty");
    const counts = exHardCounts(sid);
    const isEmpty = mode === "pin" ? counts.pin === 0 : mode === "wrong" ? counts.wrong === 0 : false;
    if (marker && isEmpty) {
      if (!hint) {
        hint = document.createElement("p");
        hint.className = "ex-hard-empty";
        const groups = box.querySelector(".exgroups");
        if (groups && groups.parentElement) groups.parentElement.insertBefore(hint, groups);
      }
      hint.textContent =
        mode === "pin"
          ? "Chưa có câu nào được ghim. Bấm “Ghim ôn” ở từng câu bạn muốn ôn riêng."
          : "Chưa có câu sai nào. Làm bài đi — câu sai sẽ tự vào đây.";
      hint.hidden = false;
    } else if (hint) {
      hint.hidden = true;
    }
    if (mode === "pin") exApplyPinParts(box, sid);
  }

  function exModeBar(sid) {
    const mode = exModeOf(sid);
    const hardMode = exHardFilterMode(sid);
    const hardCounts = exHardCounts(sid);
    const hasExam = exHasExamTest(sid);
    const examOn = !!(sid && exExamShowState[sid]);
    const pinPartMode = exPinPartState[sid] || "";
    return `<div class="ex-modebar" role="group" aria-label="Chế độ bài tập" data-subject="${esc(sid || "")}">
      <button type="button" class="ex-modelabel${mode === "lam" ? " is-on" : ""}" data-exmode="lam" aria-pressed="${mode === "lam"}">Tự làm &amp; Kiểm tra</button>
      <button type="button" class="ex-switch${mode === "qa" ? " is-qa" : ""}" role="switch" aria-checked="${mode === "qa"}" aria-label="Chuyển chế độ Câu hỏi và Đáp án"><span class="ex-knob"></span></button>
      <button type="button" class="ex-modelabel${mode === "qa" ? " is-on" : ""}" data-exmode="qa" aria-pressed="${mode === "qa"}">Câu hỏi &amp; Đáp án</button>
    </div><div class="ex-hardbar${hasExam ? " has-exam" : ""}" role="group" aria-label="Lọc câu ôn và thi thử" data-subject="${esc(sid || "")}"><button type="button" class="ex-modelabel${hardMode === "pin" ? " is-on" : ""}" data-exhardfilter="pin" data-sid="${esc(sid || "")}" aria-pressed="${hardMode === "pin" ? "true" : "false"}">Câu đã ghim (<span data-exhardcount-pin>${hardCounts.pin}</span>)</button><button type="button" class="ex-modelabel${hardMode === "wrong" ? " is-on" : ""}" data-exhardfilter="wrong" data-sid="${esc(sid || "")}" aria-pressed="${hardMode === "wrong" ? "true" : "false"}">Câu sai (<span data-exhardcount-wrong>${hardCounts.wrong}</span>)</button>${hasExam ? `<button type="button" class="ex-modelabel${examOn ? " is-on" : ""}" data-examfilter="1" data-sid="${esc(sid || "")}" aria-pressed="${examOn ? "true" : "false"}">Thi thử</button>` : ""}</div>${hardMode === "pin" && hasExam ? `<div class="ex-pinsubbar" role="group" aria-label="Phần chứa câu đã ghim" data-subject="${esc(sid || "")}"><button type="button" class="ex-modelabel${pinPartMode === "thi" ? " is-on" : ""}" data-expinpart="thi" data-sid="${esc(sid || "")}" aria-pressed="${pinPartMode === "thi"}">Đề thi</button><button type="button" class="ex-modelabel${pinPartMode === "decuong" ? " is-on" : ""}" data-expinpart="decuong" data-sid="${esc(sid || "")}" aria-pressed="${pinPartMode === "decuong"}">Đề cương</button></div>` : ""}`;
  }

  /* v324 — câu có từ 2 chỗ trống: dữ liệu đề cương ghi phương án "stopped_bought" (gạch dưới ngăn 2 chỗ trống)
     → hiện "stopped / bought" cho dễ đọc; câu 1 chỗ trống giữ nguyên. */
  function exOptText(it, o) {
    const t = String(o == null ? "" : o);
    const nBlank = ((it && it.q) || "").match(/_{3,}/g);
    return nBlank && nBlank.length >= 2 ? t.replace(/[ \u00a0]{2,}/g, " ").replace(/\s*_+\s*/g, " / ") : t;
  }

  function qaAnswerText(it) {
    const a = it.a;
    if (Array.isArray(a)) {
      if (it.opts) return a.map((i) => it.opts[Number(i)]).filter(Boolean).map((o) => exOptText(it, o)).join(" • ");
      return a.join(", ");
    }
    if (typeof a === "number") return it.opts ? (it.opts[a] != null ? exOptText(it, it.opts[a]) : String(a)) : String(a);
    return String(a == null ? it.answer || "" : a);
  }

  function cleanWhy(it) {
    const w = String((it && it.why) || "").trim();
    if (!w || /^Câu \d+\/\d+ · Đề cương/.test(w)) return "";
    return w;
  }

  function renderQAItem(it, i, setType, opts) {
    const isOrder = setType === "order" || Array.isArray(it.words);
    const qText = it.q || (isOrder ? (it.words || []).join(" / ") : "");
    const vi = it.vi || "";
    const ansVi = isOrder ? "" : it.av || "";
    const hasTrans = vi || ansVi;
    const whyText = cleanWhy(it);
    const whyHtmlText = opts && opts.sid === "mh5-dn-02" ? fmtSafetyWhy(whyText) : esc(whyText);
    const sid = (opts && opts.sid) || "";
    const qid = sid ? exHardQid(sid, (opts && opts.setSlug) || "plain", it) : "";
    const hardEntry = exHardEntry(sid, qid);
    const hardPinCls = exHardIsPin(hardEntry) ? " is-pin" : "";
    const hardWrongCls = exHardIsWrong(hardEntry) ? " is-wrong" : "";
    return `<article class="qa-card${hardPinCls}${hardWrongCls}" data-i="${i}"${qid ? ` data-qid="${esc(qid)}" data-sid="${esc(sid)}"` : ""}>
      <div class="qa-head"><span class="qa-title">Câu hỏi ${i + 1}</span><span class="qa-head-actions">${sid ? exHardBtnHtml(sid, qid, "Ghim ôn câu " + (i + 1)) : ""}${hasTrans ? `<button type="button" class="qa-trans-btn" aria-expanded="false">Dịch</button>` : ""}</span></div>
      ${isOrder ? `<p class="qa-q-label">Sắp xếp các từ thành câu:</p>` : ""}
      <p class="qa-q">${fmtExText(qText)}</p>
      ${exMediaHtml(it)}
      <p class="qa-a"><b>Đáp án:</b> <span class="qa-a-text">${fmtExText(qaAnswerText(it))}</span></p>
      ${whyText ? `<p class="qa-why" title="Bấm để đọc toàn bộ giải thích"><b>- Giải thích:</b> ${whyHtmlText}</p>` : ""}
      ${bkLinkHtml(opts && opts.sid, it.bk)}
      ${hasTrans ? `<div class="qa-trans" hidden>${vi ? `<p class="qa-trans-q">${fmtExText(vi)}</p>` : ""}${ansVi ? `<p class="qa-trans-a"><span aria-hidden="true">→</span> ${esc(ansVi)}</p>` : ""}</div>` : ""}
    </article>`;
  }

  function renderQAPlain(it, i, opts) {
    const qText = it.prompt || it.q || it.title || "";
    const vi = it.vi || "";
    const ansVi = it.av || "";
    const hasTrans = vi || ansVi;
    const whyText = cleanWhy(it);
    const whyHtmlText = opts && opts.sid === "mh5-dn-02" ? fmtSafetyWhy(whyText) : esc(whyText);
    const sid = (opts && opts.sid) || "";
    const qid = sid ? exHardQid(sid, "plain", it) : "";
    const hardEntry = exHardEntry(sid, qid);
    const hardPinCls = exHardIsPin(hardEntry) ? " is-pin" : "";
    const hardWrongCls = exHardIsWrong(hardEntry) ? " is-wrong" : "";
    return `<article class="qa-card${hardPinCls}${hardWrongCls}" data-i="${i}"${qid ? ` data-qid="${esc(qid)}" data-sid="${esc(sid)}"` : ""}>
      <div class="qa-head"><span class="qa-title">Câu hỏi vận dụng ${i + 1}</span><span class="qa-head-actions">${sid ? exHardBtnHtml(sid, qid, "Ghim ôn câu " + (i + 1)) : ""}${hasTrans ? `<button type="button" class="qa-trans-btn" aria-expanded="false">Dịch</button>` : ""}</span></div>
      <p class="qa-q">${fmtExText(qText)}</p>
      ${exMediaHtml(it)}
      <p class="qa-a"><b>Đáp án:</b> <span class="qa-a-text">${fmtExText(it.answer || "")}</span></p>
      ${whyText ? `<p class="qa-why" title="Bấm để đọc toàn bộ giải thích"><b>- Giải thích:</b> ${whyHtmlText}</p>` : ""}
      ${bkLinkHtml(opts && opts.sid, it.bk)}
      ${hasTrans ? `<div class="qa-trans" hidden>${vi ? `<p class="qa-trans-q">${fmtExText(vi)}</p>` : ""}${ansVi ? `<p class="qa-trans-a"><span aria-hidden="true">→</span> ${esc(ansVi)}</p>` : ""}</div>` : ""}
    </article>`;
  }

  function exPickInline(total) {
    if (total < 8) return "";
    return `<span class="ex-pick-inline" data-total="${total}"><input class="ex-pick-input" type="number" inputmode="numeric" min="1" max="${total}" placeholder="0" aria-label="Nhập số câu từ 1 đến ${total} rồi nhấn Enter"><span class="ex-pick-of">/${total}</span></span>`;
  }

  function renderQASet(it, opts) {
    const type = it.type === "choice" ? "choice" : it.type === "order" ? "order" : "fill";
    return `<article class="exset exset-qa" id="exset-${exSlug(it.title)}" data-type="${type}">
      ${opts && opts.compact ? "" : `<header class="exset-head">
        ${it.level ? `<span class="level">${esc(it.level)}</span>` : ""}
        <h3><span class="ex-chrow-ic" aria-hidden="true">♦</span>${esc(it.title)}</h3>
        ${it.instructions ? `<p class="exset-ins">${fmtBkText(it.instructions)}</p>` : ""}
      </header>`}
      ${it.items.length >= 8 && !(opts && opts.compact) ? `<div class="ex-pickrow">${exPickInline(it.items.length)}</div>` : ""}
      <div class="qa-list">${it.items.map((item, i) => renderQAItem(item, i, type, { ...(opts || {}), setSlug: exSlug(it.title) })).join("")}</div>
    </article>`;
  }

  function renderExercisesTab(items, s) {
    if (!items.length) return emptyState("bai_tap");
    const sid = s ? s.id : "";
    const mode = exModeOf(sid);
    const bar = exModeBar(sid);
    const hint = `<p class="ex-modetitle">Cách làm bài</p>`;
    const plain = items.filter((it) => !(Array.isArray(it.items) && it.items.length));
    const sets = items.filter((it) => Array.isArray(it.items) && it.items.length);
    if (!sets.length) return hint + bar + renderPlainGroup(plain, mode, s);

    const groups = exGroupsFor(s).map((g) => {
      const list = sets.filter((it) => exGroupOf(it) === g.key);
      const n = list.reduce((acc, it) => acc + it.items.length, 0);
      return { ...g, list, n };
    }).filter((g) => g.list.length && (g.key === "examtest" ? mode === "lam" && (!!exExamShowState[sid] || exHardFilterMode(sid) === "pin") : true));

    return `
      ${hint}
      ${bar}
      <div class="exgroups">
        ${groups
          .map(
            (g) => `
          <div class="exgroup exgroup-${g.key}">
            <button type="button" class="exg-head" aria-expanded="false">
              <span class="exg-name">${esc(g.label)}</span>
              <span class="exg-count">${g.n} câu</span>
              <span class="exg-chev" aria-hidden="true">${icon("chevron")}</span>
            </button>
            <div class="exg-body" hidden>
            ${g.desc ? `<p class="exg-desc">${esc(g.desc)}</p>` : ""}${
              g.list.length > 1
                ? `<div class="ex-chapters-list">${g.list
                    .map((set) => {
                      const slug = exSlug(set.title);
                      return `<div class="ex-chrow">
                        <div class="ex-chrow-headrow">
                          <button type="button" class="ex-chrow-head" data-chapter-toggle="${esc(slug)}" aria-expanded="false">
                            <span class="ex-chrow-name"><span class="ex-chrow-ic" aria-hidden="true">♦</span>${esc(exChapterShort(set.title))}</span>${g.key === "examtest" ? exExamLastHtml(sid, set) : ""}
                            <span class="chev" aria-hidden="true">${icon("chevron")}</span>
                          </button>
                          ${exPickInline(set.items.length)}
                        </div>
                        <div class="ex-chrow-body" hidden>${g.key === "examtest" ? (exHardFilterMode(sid) === "pin" ? renderExamSet(set, { compact: true, sid }) : exExamRoomCard(sid, set, testSetNo(items, set))) : mode === "qa" ? renderQASet(set, { compact: true, sid }) : renderExercise(set, { compact: true, sid })}</div>
                      </div>`;
                    })
                    .join("")}</div>`
                : g.list.map((set) => (mode === "qa" ? renderQASet(set, { sid }) : renderExercise(set, { sid }))).join("")
            }</div>
          </div>`
          )
          .join("")}
        ${renderPlainGroup(plain, mode, s)}
      </div>`;
  }

  /* ---------- Bài tập tương tác ---------- */
  function exNorm(s) {
    return String(s == null ? "" : s)
      .replace(/[’‘`´]/g, "'")
      .toLowerCase()
      .replace(/[.,!?;:"“”()]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* v312 — Đảo câu theo bộ (specs/003): thứ tự đảo giữ trong bộ nhớ phiên; mã câu (qid) không đổi nên ghim/câu sai đi theo câu */
  const exShuffleOrder = {};
  function exOrderedEntries(it, sid) {
    const items = (it && it.items) || [];
    const ord = exShuffleOrder[(sid || "") + "|" + exSlug(it.title)];
    if (!ord || ord.length !== items.length) return items.map((item, oi) => ({ item, oi }));
    const seen = new Set();
    const out = [];
    ord.forEach((oi) => {
      if (items[oi] && !seen.has(oi)) {
        seen.add(oi);
        out.push({ item: items[oi], oi });
      }
    });
    items.forEach((item, oi) => {
      if (!seen.has(oi)) out.push({ item, oi });
    });
    return out;
  }
  function exDoShuffle(setEl) {
    const wrap = setEl && setEl.querySelector(".exitems");
    if (!wrap) return;
    const nodes = Array.from(wrap.querySelectorAll(".exitem"));
    if (nodes.length < 2) return;
    for (let i = nodes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = nodes[i];
      nodes[i] = nodes[j];
      nodes[j] = tmp;
    }
    nodes.forEach((el, k) => {
      wrap.appendChild(el);
      el.dataset.i = String(k);
      const num = el.querySelector(".exn");
      if (num) num.textContent = String(k + 1);
    });
    exShuffleOrder[(setEl.dataset.sid || "") + "|" + (setEl.dataset.setslug || "")] = nodes.map((el) => Number(el.dataset.oi != null ? el.dataset.oi : el.dataset.i));
    exReset(setEl);
  }

  /* v313 — Đề thi thử 45 phút (specs/003 US2): làm liền, nộp mới xem đáp án */
  const exExamTimers = {};
  function exExamLastHtml(sid, set) {
    try {
      const v = localStorage.getItem("whindel_exam_last_" + (sid || "") + "|" + exSlug(set && set.title)) || "";
      return v ? `<span class="exam-last">Đã làm: ${esc(v)}</span>` : "";
    } catch (_) {
      return "";
    }
  }
  function exExamProgress(setEl) {
    const prog = setEl && setEl.querySelector(".exam-progress");
    if (!prog) return;
    const items = exSetItems(setEl);
    prog.textContent = items.filter((it) => it.querySelector(".ex-opt.is-picked")).length + "/" + items.length;
  }
  function exExamStartTimer(setEl) {
    const key = (setEl.dataset.sid || "") + "|" + (setEl.dataset.setslug || "");
    if (!key || exExamTimers[key] != null || setEl.dataset.submitted) return;
    const span = setEl.querySelector(".exam-timer");
    if (!span) return;
    let remain = 45 * 60;
    exExamTimers[key] = setInterval(() => {
      remain--;
      span.textContent = String(Math.floor(Math.max(remain, 0) / 60)).padStart(2, "0") + ":" + String(Math.max(remain, 0) % 60).padStart(2, "0");
      span.classList.toggle("is-low", remain <= 300);
      if (remain <= 0) {
        clearInterval(exExamTimers[key]);
        delete exExamTimers[key];
        exExamSubmit(setEl);
      }
    }, 1000);
  }
  function exExamSubmit(setEl) {
    if (!setEl || setEl.dataset.submitted) return;
    setEl.dataset.submitted = "1";
    const key = (setEl.dataset.sid || "") + "|" + (setEl.dataset.setslug || "");
    if (exExamTimers[key] != null) {
      clearInterval(exExamTimers[key]);
      delete exExamTimers[key];
    }
    let ok = 0;
    const total = exSetItems(setEl).length;
    exSetItems(setEl).forEach((item) => {
      const answer = JSON.parse(item.dataset.a);
      const correct = Array.isArray(answer) ? answer.map(Number) : [Number(answer)];
      const picked = Array.from(item.querySelectorAll(".ex-opt.is-picked")).map((b) => Number(b.dataset.opt));
      const good = picked.length === correct.length && picked.every((p) => correct.includes(p));
      const blank = picked.length === 0;
      if (!blank)
        item.querySelectorAll(".ex-opt").forEach((b) => {
          const k = Number(b.dataset.opt);
          b.classList.toggle("is-correct", correct.includes(k));
          b.classList.toggle("is-wrong", picked.includes(k) && !correct.includes(k));
        });
      const right = correct
        .map((c) => {
          const el = item.querySelector(`.ex-opt[data-opt="${c}"] .ex-opt-text`);
          return el ? el.textContent : "";
        })
        .join(" · ");
      exFeedback(item, good, right, false, blank);
      item.classList.toggle("is-ok", good);
      item.classList.toggle("is-bad", !good && !blank);
      if (good) ok++;
      if (!blank) {
        const hardEntry = exHardRecord(item.dataset.sid, item.dataset.qid, good, false);
        if (hardEntry) {
          item.classList.toggle("is-pin", exHardIsPin(hardEntry));
          item.classList.toggle("is-wrong", exHardIsWrong(hardEntry));
          const pb = item.querySelector("[data-exhardpin]");
          if (pb) {
            const pinnedNow = !!hardEntry.pin;
            pb.classList.toggle("is-pinned", pinnedNow);
            pb.setAttribute("aria-pressed", String(pinnedNow));
            pb.textContent = pinnedNow ? "✓ Đã ghim" : "Ghim ôn";
          }
          exHardRefreshCounts(item.dataset.sid);
        }
      }
    });
    const prog = setEl.querySelector(".exam-progress");
    if (prog) prog.textContent = ok + "/" + total + " đúng";
    try {
      localStorage.setItem("whindel_exam_last_" + key, ok + "/" + total);
    } catch (_) {}
    const bar = setEl.querySelector(".exam-bar");
    if (bar) bar.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function testSetNo(items, set) {
    const list = (items || []).filter((x) => x.group === "examtest");
    return list.indexOf(set) + 1;
  }

  function renderExamSet(it, opts) {
    const total = (it.items || []).length;
    return `<article class="exset examset" id="exset-${exSlug(it.title)}" data-type="choice" data-mode="none" data-exam="1" data-sid="${esc((opts && opts.sid) || "")}" data-setslug="${exSlug(it.title)}">
      <div class="exset-bar exam-bar">
        <span class="exam-progress" aria-live="polite">0/${total}</span>
        <span class="exam-timer" aria-label="Thời gian còn lại của bộ đề">45:00</span>
        <button type="button" class="exbtn exbtn-check" data-act="exam-submit">✓ Nộp bài</button>
        <button type="button" class="exbtn exbtn-reset" data-act="reset">↺ Làm lại</button>
      </div>
      <div class="exitems">${exOrderedEntries(it, opts && opts.sid).map((entry, i) => renderExItem(entry.item, i, "choice", opts && opts.sid, exSlug(it.title), entry.oi)).join("")}</div>
    </article>`;
  }

  function renderExerciseSet(it, opts) {
    const type = it.type === "choice" ? "choice" : it.type === "order" ? "order" : "fill";
    const total = it.items.length;
    return `
      <article class="exset" id="exset-${exSlug(it.title)}" data-type="${type}" data-mode="none" data-sid="${esc((opts && opts.sid) || "")}" data-setslug="${exSlug(it.title)}">
        ${opts && opts.compact ? "" : `<header class="exset-head">
          ${it.level ? `<span class="level">${esc(it.level)}</span>` : ""}
          <h3><span class="ex-chrow-ic" aria-hidden="true">♦</span>${esc(it.title)}</h3>
          ${it.instructions ? `<p class="exset-ins">${fmtBkText(it.instructions)}</p>` : ""}
        </header>`}
        <div class="exset-bar">
          <span class="exscore" aria-live="polite">0/${total}</span>
          <button type="button" class="exbtn exbtn-check" data-act="check" aria-pressed="false">✓ Kiểm tra</button>
          <button type="button" class="exbtn exbtn-show" data-act="show" aria-pressed="false">◎ Đáp án</button>
          <button type="button" class="exbtn exbtn-reset" data-act="reset" aria-pressed="false">↺ Làm lại</button>
          ${total >= 2 ? `<button type="button" class="exbtn exbtn-shuffle" data-act="shuffle">⇄ Đảo câu</button>` : ""}
          ${total >= 8 && !(opts && opts.compact) ? exPickInline(total) : ""}
        </div>
        <div class="exitems">${exOrderedEntries(it, opts && opts.sid).map((entry, i) => renderExItem(entry.item, i, type, opts && opts.sid, exSlug(it.title), entry.oi)).join("")}</div>
        ${total >= 8 ? `<div class="exset-foot"><button type="button" class="exbtn exbtn-top" data-act="top">↑ Đến Kiểm Tra</button></div>` : ""}
      </article>`;
  }

  // Bảng dữ liệu trong câu hỏi (vd câu infographic Tiếng Anh): trường `table` {head, rows}.
  function exTableHtml(table) {
    if (!table || !Array.isArray(table.head) || !Array.isArray(table.rows)) return "";
    const head = table.head.map((c) => `<th scope="col">${esc(c)}</th>`).join("");
    const rows = table.rows
      .map(
        (r) =>
          `<tr>${(r || [])
            .map((c, k) => (k === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`))
            .join("")}</tr>`
      )
      .join("");
    return `<div class="ex-table-wrap"><table class="ex-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  // Ảnh/bảng minh họa của một câu hỏi — dùng chung cho Tự làm, Câu hỏi & Đáp án và bài tập lẻ.
  function exMediaHtml(item) {
    if (!item) return "";
    return (
      (item.img
        ? `<figure class="ex-fig"><img src="${esc(item.img)}" alt="${esc(item.imgAlt || "Hình minh họa của câu hỏi")}" loading="lazy"></figure>`
        : "") + (item.table ? exTableHtml(item.table) : "")
    );
  }

  function renderExItem(item, i, type, sid, setSlug, oi) {
    let body = "";
    let answer = item.a;
    const vi = item.vi || "";
    const qid = sid ? exHardQid(sid, setSlug || "plain", item) : "";
    const hardEntry = exHardEntry(sid, qid);
    const hardPinCls = exHardIsPin(hardEntry) ? " is-pin" : "";
    const hardWrongCls = exHardIsWrong(hardEntry) ? " is-wrong" : "";
    const transQ = vi ? `<div class="qa-trans" hidden><p class="qa-trans-q">${fmtExText(vi)}</p></div>` : "";
    const transBtn = vi ? `<button type="button" class="qa-trans-btn" aria-expanded="false">Dịch</button>` : "";
    const toolsRow = `<div class="ex-trans-row">${sid ? exHardBtnHtml(sid, qid, "Ghim ôn câu " + (i + 1)) : ""}${transBtn}</div>`;
    const transRow = toolsRow;
    const wrapStem = (stem) => `<div class="exq-row">${toolsRow}${stem}</div>`;
    // Ảnh/bảng minh họa đính kèm câu hỏi (trường `img` data-URI, `table` {head, rows}):
    // câu nào đề yêu cầu nhìn hình/bảng thì hiện ngay dưới thân câu, trên các phương án.
    const mediaHtml = exMediaHtml(item);
    if (type === "fill") {
      const q = fmtExText(item.q).replace(
        /_{3,}/g,
        `<input class="ex-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Điền từ cho câu ${i + 1}">`
      );
      body = `${wrapStem(`<p class="exq">${q}</p>`)}${mediaHtml}${transQ}`;
      answer = Array.isArray(item.a) ? item.a : [item.a];
    } else if (type === "choice") {
      const multi = item.multi ? " is-multi" : "";
      body = `${wrapStem(`<p class="exq">${fmtExText(item.q)}${
        item.multi ? ` <span class="exmulti">(${item.multi})</span>` : ""
      }</p>`)}${mediaHtml}${transQ}
        <div class="ex-opts${multi}">
          ${(item.opts || [])
            .map(
              (o, k) => `<button type="button" class="ex-opt" data-opt="${k}">
                <b>${"ABCD"[k] || k + 1}</b><span class="ex-opt-main"><span class="ex-opt-text">${fmtExText(exOptText(item, o))}</span>${(item.ov || [])[k] ? `<span class="ex-opt-vi qa-trans" hidden>${esc(item.ov[k])}</span>` : ""}</span>
              </button>`
            )
            .join("")}
        </div>`;
    } else {
      body = `${transRow}${transQ}<div class="ex-bank">
          ${(item.words || [])
            .map(
              (w, k) =>
                `<button type="button" class="ex-chip" data-w="${esc(w)}" data-k="${k}">${esc(w)}</button>`
            )
            .join("")}
        </div>
        <div class="ex-ans" aria-label="Câu trả lời đã xếp"></div>`;
    }
    const bkTitle = bkTopicTitle(sid, item.bk);
    const bkHref = bkTitle ? `#/subject/${encodeURIComponent(sid)}/bach-khoa/${item.bk}` : "";
    return `<div class="exitem${hardPinCls}${hardWrongCls}" data-i="${i}" data-oi="${oi != null ? oi : i}"${qid ? ` data-qid="${esc(qid)}"` : ""} data-a="${esc(JSON.stringify(answer))}" data-why="${esc(
      cleanWhy(item)
    )}" data-av="${esc(item.av || "")}" data-sid="${esc(sid || "")}"${bkHref ? ` data-bkgo="${esc(bkHref)}" data-bktitle="${esc(bkTitle)}"` : ""}>
        <span class="exn">${i + 1}</span>
        <div class="exbody">${body}<div class="exfb" hidden></div></div>
      </div>`;
  }

  function exSetItems(set) {
    return Array.from(set.querySelectorAll(".exitem"));
  }

  function exFeedback(item, good, right, reveal, blank) {
    const fb = item.querySelector(".exfb");
    if (!fb) return;
    const why = item.dataset.why || "";
    const av = item.dataset.av || "";
    const avHtml = av ? ` <span class="exfb-av">— ${esc(av)}</span>` : "";
    // Trắc nghiệm đã tô xanh phương án đúng nên không lặp lại đáp án, chỉ giải thích vì sao.
    const isChoice = Boolean(item.querySelector(".ex-opt"));
    const isBlank = Boolean(blank) && !reveal;
    let head = "";
    let headCls = "";
    if (reveal) {
      head = isChoice ? "" : "Đáp án";
    } else if (isBlank) {
      // Chưa chọn đáp án: không hiện Đúng/Chưa đúng; nhãn nằm ở dòng "- Giải thích: ..." bên dưới.
      head = "";
    } else if (good) {
      head = "Đúng";
      headCls = "ok";
    } else {
      head = "Chưa đúng";
      headCls = "bad";
    }
    const ansLine =
      isChoice || isBlank || (good && !reveal)
        ? ""
        : `<span class="exfb-a">${esc(right)}${avHtml}</span>`;
    const whyHtml = why
      ? `<span class="exfb-why" title="Bấm để đọc toàn bộ giải thích">- Giải thích: ${item.dataset.sid === "mh5-dn-02" ? fmtSafetyWhy(why) : esc(why)}</span>`
      : "";
    const bkHtml = item.dataset.bkgo
      ? `<a class="ex-bkgo" href="${esc(item.dataset.bkgo)}">📖 Học thêm ở: ${esc(item.dataset.bktitle || "")} →</a>`
      : "";
    /* v268 — Cau chua lam (blank khi kiem tra): khong hien dap an dung hay loi giai,
       chi nhac chua lam va chi ro nut "Dap an" de xem het dap an. Muon xem dap an
       cua cau chua lam phai bam Dap an (exReveal) nhu yeu cau nguoi dung. */
    if (isBlank) {
      fb.className = "exfb is-blank";
      fb.innerHTML = item.closest(".examset")
        ? `<b>Chưa làm</b><span class="exfb-why">Bạn chưa chọn phương án cho câu này.</span>`
        : `<b>Chưa làm</b><span class="exfb-why">Hãy làm câu này trước, hoặc bấm “Đáp án” ở thanh trên để xem đáp án.</span>`;
      fb.hidden = false;
      return;
    }
    fb.className = "exfb";
    fb.innerHTML = `${head ? `<b class="${headCls}">${head}</b>` : ""}${ansLine}${whyHtml}${bkHtml}`;
    // Không hiện hộp phản hồi rỗng (câu không có lời giải + không có dòng đáp án): ẩn hẳn thay vì khung trống.
    fb.hidden = !fb.innerHTML.trim();
  }

  function exCheck(set) {
    const type = set.dataset.type;
    let ok = 0;
    exSetItems(set).forEach((item) => {
      const answer = JSON.parse(item.dataset.a);
      let good = false;
      let blank = false;
      if (type === "fill") {
        const input = item.querySelector(".ex-in");
        const val = exNorm(input ? input.value : "");
        good = val !== "" && (Array.isArray(answer) ? answer : [answer]).some((x) => exNorm(x) === val);
        blank = val === "";
        exFeedback(item, good, Array.isArray(answer) ? answer[0] : answer, false, blank);
      } else if (type === "choice") {
        const correct = Array.isArray(answer) ? answer.map(Number) : [Number(answer)];
        const picked = Array.from(item.querySelectorAll(".ex-opt.is-picked")).map((b) => Number(b.dataset.opt));
        good =
          picked.length === correct.length && picked.every((p) => correct.includes(p));
        blank = picked.length === 0;
        if (!blank) {
          item.querySelectorAll(".ex-opt").forEach((b) => {
            const k = Number(b.dataset.opt);
            b.classList.toggle("is-correct", correct.includes(k));
            b.classList.toggle("is-wrong", picked.includes(k) && !correct.includes(k));
          });
        }
        const right = correct
          .map((c) => {
            const el = item.querySelector(`.ex-opt[data-opt="${c}"] .ex-opt-text`);
            return el ? el.textContent : "";
          })
          .join(" · ");
        exFeedback(item, good, right, false, blank);
      } else {
        const built = Array.from(item.querySelectorAll(".ex-ans .ex-chip"))
          .map((c) => c.dataset.w)
          .join(" ");
        good = exNorm(built) === exNorm(answer);
        blank = !built;
        exFeedback(item, good, answer, false, blank);
      }
      item.classList.toggle("is-ok", good);
      item.classList.toggle("is-bad", !good && !blank);
      if (good) ok++;
      /* v286 — Ôn câu khó: ghi thống kê đúng/sai (bỏ trống không ghi; Đáp án ở exReveal không ghi) */
      if (!blank) {
        const hardEntry = exHardRecord(item.dataset.sid, item.dataset.qid, good, false);
        if (hardEntry) {
          item.classList.toggle("is-pin", exHardIsPin(hardEntry));
          item.classList.toggle("is-wrong", exHardIsWrong(hardEntry));
          const pb = item.querySelector("[data-exhardpin]");
          if (pb) {
            const pinnedNow = !!hardEntry.pin;
            pb.classList.toggle("is-pinned", pinnedNow);
            pb.setAttribute("aria-pressed", String(pinnedNow));
            pb.textContent = pinnedNow ? "✓ Đã ghim" : "Ghim ôn";
          }
          exHardRefreshCounts(item.dataset.sid);
        }
      }
    });
    const sc = set.querySelector(".exscore");
    const total = exVisibleItems(set).length;
    if (sc) {
      sc.textContent = `${ok}/${total}`;
      sc.classList.toggle("is-good", total > 0 && ok === total);
      sc.classList.toggle("is-mid", total > 0 && ok > 0 && ok < total);
      sc.classList.toggle("is-bad", ok === 0);
    }
    exSetMode(set, "check");
  }

  function exSetMode(set, mode) {
    set.dataset.mode = mode;
    set.querySelectorAll(".exbtn").forEach((b) => {
      const on = mode !== "none" && b.dataset.act === mode;
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("is-on", on);
    });
    if (mode !== "check") {
      const sc = set.querySelector(".exscore");
      if (sc) {
        sc.classList.remove("is-good", "is-mid", "is-bad");
        if (mode === "none") sc.textContent = `0/${exVisibleItems(set).length}`;
      }
    }
  }

  function exReveal(set) {
    const type = set.dataset.type;
    exSetItems(set).forEach((item) => {
      const answer = JSON.parse(item.dataset.a);
      if (type === "fill") {
        const input = item.querySelector(".ex-in");
        if (input) {
          input.value = Array.isArray(answer) ? answer[0] : answer;
          input.classList.add("is-revealed");
        }
        exFeedback(item, true, Array.isArray(answer) ? answer[0] : answer, true);
      } else if (type === "choice") {
        const correct = Array.isArray(answer) ? answer.map(Number) : [Number(answer)];
        item.querySelectorAll(".ex-opt").forEach((b) => {
          b.classList.toggle("is-correct", correct.includes(Number(b.dataset.opt)));
        });
        const right = correct
          .map((c) => {
            const el = item.querySelector(`.ex-opt[data-opt="${c}"] .ex-opt-text`);
            return el ? el.textContent : "";
          })
          .join(" · ");
        exFeedback(item, true, right, true);
      } else {
        const ans = item.querySelector(".ex-ans");
        if (ans) {
          ans.innerHTML = String(answer)
            .split(" ")
            .map((w) => `<span class="ex-chip is-static">${esc(w)}</span>`)
            .join("");
        }
        exFeedback(item, true, answer, true);
      }
      item.classList.remove("is-ok", "is-bad");
    });
    const sc = set.querySelector(".exscore");
    if (sc) sc.textContent = "—";
    exSetMode(set, "show");
  }

  function exReset(set) {
    const type = set.dataset.type;
    exSetItems(set).forEach((item) => {
      item.classList.remove("is-ok", "is-bad");
      const fb = item.querySelector(".exfb");
      if (fb) {
        fb.hidden = true;
        fb.innerHTML = "";
      }
      if (type === "fill") {
        const input = item.querySelector(".ex-in");
        if (input) {
          input.value = "";
          input.classList.remove("is-revealed");
        }
      } else if (type === "choice") {
        item.querySelectorAll(".ex-opt").forEach((b) =>
          b.classList.remove("is-picked", "is-correct", "is-wrong")
        );
      } else {
        const bank = item.querySelector(".ex-bank");
        const ans = item.querySelector(".ex-ans");
        if (bank && ans) {
          Array.from(ans.querySelectorAll(".ex-chip")).forEach((c) => {
            if (c.dataset.k != null) bank.appendChild(c);
            else c.remove();
          });
          Array.from(bank.querySelectorAll(".ex-chip"))
            .sort((a, b) => Number(a.dataset.k) - Number(b.dataset.k))
            .forEach((c) => bank.appendChild(c));
        }
      }
    });
    const sc = set.querySelector(".exscore");
    if (sc) sc.textContent = `0/${exVisibleItems(set).length}`;
    if (set.classList.contains("examset")) {
      delete set.dataset.submitted;
      const ekey = (set.dataset.sid || "") + "|" + (set.dataset.setslug || "");
      if (exExamTimers[ekey] != null) {
        clearInterval(exExamTimers[ekey]);
        delete exExamTimers[ekey];
      }
      const et = set.querySelector(".exam-timer");
      if (et) {
        et.textContent = "45:00";
        et.classList.remove("is-low");
      }
      const ep = set.querySelector(".exam-progress");
      if (ep) ep.textContent = "0/" + exSetItems(set).length;
    }
    exSetMode(set, "reset");
  }

  function goPickFromInput(inp) {
    const wrap = inp && inp.closest ? inp.closest(".ex-pick-inline") : null;
    if (!wrap) return;
    const total = Number(wrap.dataset.total) || 0;
    let n = parseInt(inp.value, 10);
    if (!n || n < 1) {
      if (inp.focus) inp.focus();
      return;
    }
    if (n > total) n = total;
    if (inp.blur) inp.blur();
    const row = wrap.closest(".ex-chrow");
    const set = wrap.closest(".exset") || (row ? row.querySelector(".exset") : null);
    if (!set) return;
    if (row) {
      const grp = row.closest(".exgroup");
      if (grp) {
        const gbody = grp.querySelector(".exg-body");
        if (gbody) gbody.hidden = false;
        grp.classList.add("is-open");
        const ghead = grp.querySelector(".exg-head");
        if (ghead) ghead.setAttribute("aria-expanded", "true");
      }
      const body = row.querySelector(".ex-chrow-body");
      if (body) body.hidden = false;
      row.classList.add("is-open");
      const head = row.querySelector(".ex-chrow-head");
      if (head) head.setAttribute("aria-expanded", "true");
    }
    const target = set.querySelector(`.exitem[data-i="${n - 1}"],.qa-card[data-i="${n - 1}"]`);
    if (target) scrollWhenSettled(target, "center");
  }

  document.addEventListener("click", (e) => {
    const whyToggle = e.target.closest(".qa-why,.exfb-why");
    if (whyToggle) {
      whyToggle.classList.toggle("is-open");
      return;
    }
    /* v286 — Ôn câu khó: ghim từng câu + bật/tắt bộ lọc theo môn */
    const hardPin = e.target.closest("[data-exhardpin]");
    if (hardPin) {
      const sid = hardPin.dataset.sid || "";
      const qid = hardPin.dataset.qid || "";
      const entry = exHardTogglePin(sid, qid);
      const pinned = !!entry.pin;
      document.querySelectorAll(`[data-exhardpin][data-qid="${qid}"]`).forEach((b) => {
        b.classList.toggle("is-pinned", pinned);
        b.setAttribute("aria-pressed", String(pinned));
        b.textContent = pinned ? "✓ Đã ghim" : "Ghim ôn";
      });
      const host = hardPin.closest(".exitem,.qa-card,details.exercise");
      if (host) {
        host.classList.toggle("is-pin", exHardIsPin(entry));
        host.classList.toggle("is-wrong", exHardIsWrong(entry));
      }
      exHardRefreshCounts(sid);
      if (exHardFilterMode(sid) !== "off") exHardApplyFilter(document.getElementById("tabContent"), sid, exHardFilterMode(sid));
      return;
    }
    const examFilter = e.target.closest("[data-examfilter]");
    if (examFilter) {
      const sid = examFilter.dataset.sid || "";
      const s = subjectById(sid);
      if (!s) return;
      const on = !exExamShowState[sid];
      exExamShowState[sid] = on;
      if (on) {
        setExMode(sid, "lam");
        exHardSetFilter(sid, "off");
      }
      renderTabContent(s, state.docs[sid], "bai_tap", { silent: true });
      exApplyExamView(sid);
      if (on) {
        const grp = document.querySelector(".exgroup-examtest");
        if (grp) {
          const body = grp.querySelector(".exg-body");
          const head = grp.querySelector(".exg-head");
          if (body) body.hidden = false;
          grp.classList.add("is-open");
          if (head) head.setAttribute("aria-expanded", "true");
          grp.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
      return;
    }
    const pinPart = e.target.closest("[data-expinpart]");
    if (pinPart) {
      const sid = pinPart.dataset.sid || "";
      const s = subjectById(sid);
      if (!s) return;
      const part = pinPart.dataset.expinpart === "thi" ? "thi" : "decuong";
      if (exPinPartState[sid] === part) delete exPinPartState[sid];
      else exPinPartState[sid] = part;
      renderTabContent(s, state.docs[sid], "bai_tap", { silent: true });
      return;
    }
    const hardFilter = e.target.closest("[data-exhardfilter]");
    if (hardFilter) {
      const sid = hardFilter.dataset.sid || "";
      const want = hardFilter.dataset.exhardfilter === "wrong" ? "wrong" : "pin";
      const mode = exHardFilterMode(sid) === want ? "off" : want;
      exHardSetFilter(sid, mode);
      if (mode === "off") delete exPinPartState[sid];
      const s = subjectById(sid);
      if (s) renderTabContent(s, state.docs[sid], "bai_tap", { silent: true });
      else exHardApplyFilter(document.getElementById("tabContent"), sid, mode);
      return;
    }
    const gHead = e.target.closest(".exg-head");
    if (gHead) {
      const grp = gHead.closest(".exgroup");
      const body = grp ? grp.querySelector(".exg-body") : null;
      if (grp && body) {
        const opening = body.hidden;
        body.hidden = !body.hidden;
        grp.classList.toggle("is-open", opening);
        gHead.setAttribute("aria-expanded", String(opening));
      }
      return;
    }
    const chHead = e.target.closest("[data-chapter-toggle]");
    if (chHead) {
      const row = chHead.closest(".ex-chrow");
      const body = row ? row.querySelector(".ex-chrow-body") : null;
      if (body) {
        const opening = body.hidden;
        body.hidden = !body.hidden;
        row.classList.toggle("is-open", opening);
        chHead.setAttribute("aria-expanded", String(opening));
      }
      return;
    }
    const modeBtn = e.target.closest("[data-exmode]");
    if (modeBtn) {
      const bar = modeBtn.closest(".ex-modebar");
      const sid = bar ? bar.dataset.subject : "";
      const s = subjectById(sid);
      if (s) {
        setExMode(sid, modeBtn.dataset.exmode);
        exHardSetFilter(sid, "off");
        exExamShowState[sid] = false;
        renderTabContent(s, state.docs[sid], "bai_tap", { silent: true });
      }
      return;
    }
    const sw = e.target.closest(".ex-switch");
    if (sw) {
      const bar = sw.closest(".ex-modebar");
      const sid = bar ? bar.dataset.subject : "";
      const s = subjectById(sid);
      if (s) {
        setExMode(sid, exModeOf(sid) === "qa" ? "lam" : "qa");
        exHardSetFilter(sid, "off");
        exExamShowState[sid] = false;
        renderTabContent(s, state.docs[sid], "bai_tap", { silent: true });
      }
      return;
    }
    const transBtn = e.target.closest(".qa-trans-btn");
    if (transBtn) {
      const card = transBtn.closest(".qa-card,.exitem,.exercise");
      const togglables = card ? card.querySelectorAll(".qa-trans") : [];
      if (togglables.length) {
        const opening = togglables[0].hidden;
        togglables.forEach((el) => {
          el.hidden = !el.hidden;
        });
        transBtn.textContent = opening ? "Ẩn dịch" : "Dịch";
        transBtn.setAttribute("aria-expanded", String(opening));
      }
      return;
    }
    const chip = e.target.closest(".ex-chip");
    if (chip && !chip.classList.contains("is-static")) {
      const item = chip.closest(".exitem");
      const bank = item.querySelector(".ex-bank");
      const ans = item.querySelector(".ex-ans");
      if (chip.parentElement === bank) ans.appendChild(chip);
      else bank.appendChild(chip);
      item.classList.remove("is-ok", "is-bad");
      const fb = item.querySelector(".exfb");
      if (fb) fb.hidden = true;
      const setEl = item.closest(".exset");
      if (setEl && setEl.dataset.mode && setEl.dataset.mode !== "none") exSetMode(setEl, "none");
      return;
    }
    const opt = e.target.closest(".ex-opt");
    if (opt) {
      const item = opt.closest(".exitem");
      const examBox = item.closest(".examset");
      if (examBox && examBox.dataset.submitted) return;
      const multi = item.querySelector(".ex-opts")?.classList.contains("is-multi");
      item.querySelectorAll(".ex-opt").forEach((b) => {
        b.classList.remove("is-correct", "is-wrong");
        if (multi) b.classList.toggle("is-picked", b === opt ? !b.classList.contains("is-picked") : b.classList.contains("is-picked"));
        else b.classList.toggle("is-picked", b === opt);
      });
      item.classList.remove("is-ok", "is-bad");
      const fb = item.querySelector(".exfb");
      if (fb) fb.hidden = true;
      const setEl = item.closest(".exset");
      if (setEl && setEl.dataset.mode && setEl.dataset.mode !== "none") exSetMode(setEl, "none");
      if (examBox) {
        exExamProgress(examBox);
        exExamStartTimer(examBox);
      }
      return;
    }
    const act = e.target.closest(".exbtn");
    if (act) {
      const set = act.closest(".exset");
      if (!set) return;
      const mode = act.dataset.act;
      if (mode === "check") exCheck(set);
      else if (mode === "show") exReveal(set);
      else if (mode === "reset") exReset(set);
      else if (mode === "shuffle") exDoShuffle(set);
      else if (mode === "exam-submit") exExamSubmit(set);
      else if (mode === "top") {
        const bar = set.querySelector(".exset-bar");
        if (bar) bar.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("ex-pick-input")) {
      e.preventDefault();
      goPickFromInput(e.target);
    }
  });

  document.addEventListener("focusin", (e) => {
    if (e.target.classList && e.target.classList.contains("ex-pick-input")) {
      e.target.value = "";
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.classList && e.target.classList.contains("ex-in")) {
      const setEl = e.target.closest(".exset");
      if (setEl && setEl.dataset.mode && setEl.dataset.mode !== "none") exSetMode(setEl, "none");
    }
  });

  Object.assign(APP, { exApplyExamView, exExamDangMo, exHardApplyFilter, exHardCounts, exHardFilterMode, exHardQid,
    exHardRecord, exHardResetFilters, exHardVaoMon, exMediaHtml, exSlug, renderExercise, renderExercisesTab });
})();
