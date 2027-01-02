/* ===========================================================================
   thi-thu.js — PHÒNG THI THỬ (specs/006 US1, v323)
   Luyện thi (chọn môn → chọn đề) + phòng thi từng bộ đề `group: "examtest"`:
   hướng dẫn → làm bài (đồng hồ giờ thật, phiếu trả lời 40 ô, đánh dấu,
   phím tắt) → nộp (xác nhận) → kết quả thang 10 → xem lại / làm lại câu sai.
   Thuần JS, offline. API cho app.js: window.THI.render(parts, viewEl, ctx).
   ctx = { docs, esc, fmt(text), media(item), subjectName(sid),
           hardRecord(sid, setTitle, item, good), bk(sid, idx) -> {href,title}|null }
   Lưu máy: whindel_thi_v1|sid|n (bài đang làm), whindel_thi_hist_v1 (lịch sử).
   =========================================================================== */
(function () {
  "use strict";

  const MINUTES = 45;
  const PTS = 0.25;
  const KEY_RUN = "whindel_thi_v1|";
  const KEY_HIST = "whindel_thi_hist_v1";
  const HIST_MAX = 80;
  const UNIT_NAMES = {
    1: "Gia đình", 2: "Sở thích", 3: "Thành phố & chỉ đường", 4: "Đồ ăn, thức uống",
    5: "Lễ, tiệc", 6: "Du lịch", 7: "Thể thao & sức khoẻ", 8: "Thú vui sưu tầm",
    9: "Kế hoạch tương lai", 10: "Ngoại hình & tính cách", 11: "Công nghệ", 12: "Mua sắm"
  };

  let ctx = null;
  let view = null;
  let tickTimer = null;
  let keyHandler = null;
  const reviewFilter = {};

  /* ---------- tiện ích ---------- */
  const esc = (s) => (ctx && ctx.esc ? ctx.esc(s) : String(s == null ? "" : s));
  const fmt = (s) => (ctx && ctx.fmt ? ctx.fmt(s) : esc(s));
  const pad = (n) => String(n).padStart(2, "0");
  const mmss = (sec) => {
    const s = Math.max(0, Math.round(sec));
    return pad(Math.floor(s / 60)) + ":" + pad(s % 60);
  };
  const score10 = (ok) => num10(ok * PTS);
  const num10 = (x) => (Math.round(x * 100) / 100).toFixed(2).replace(/0$/, "").replace(/\.0?$/, "").replace(".", ",");
  /* Câu hai chỗ trống: phương án gốc ghi "was taking_ rang" → hiện "was taking / rang"; gộp khoảng trắng thừa. */
  const tidy = (t) => String(t == null ? "" : t).replace(/[ \u00a0]{2,}/g, " ");
  const blanks = (it) => ((it && it.q) || "").match(/_{3,}/g) || [];
  const optText = (it, o) => (blanks(it).length >= 2 ? tidy(o).replace(/\s*_+\s*/g, " / ") : tidy(o));
  const letter = (k) => "ABCDEFGH"[k] || String(k + 1);
  const reduceMotion = () =>
    document.documentElement.dataset.reduce === "on" ||
    (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function readJSON(key, def) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? def : v;
    } catch (_) {
      return def;
    }
  }
  function writeJSON(key, val) {
    try {
      if (val == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  /* ---------- dữ liệu đề ---------- */
  function examSets(sid) {
    const d = ctx.docs && ctx.docs[sid];
    return ((d && d.bai_tap) || []).filter((s) => s.group === "examtest");
  }
  function allExamSubjects() {
    return Object.keys(ctx.docs || {}).filter((sid) => examSets(sid).length);
  }
  function getSet(sid, n) {
    const sets = examSets(sid);
    const i = Number(n) - 1;
    return i >= 0 && i < sets.length ? sets[i] : null;
  }
  function setLabel(n) {
    return "Bộ đề " + pad(n);
  }
  function answerOf(it) {
    return (Array.isArray(it.a) ? it.a : [it.a]).map(Number);
  }
  function needCount(it) {
    return answerOf(it).length;
  }
  function isGood(it, picked) {
    const c = answerOf(it);
    const p = picked || [];
    return p.length === c.length && p.every((x) => c.includes(x));
  }

  /* ---------- lưu trạng thái ---------- */
  const runKey = (sid, n) => KEY_RUN + sid + "|" + n;
  /* v334 — dấu vân tay bộ đề: bài làm/lịch sử lưu đáp án theo số thứ tự câu, nên khi bộ đề được soạn lại
     thì bài cũ không được ghép với câu mới (sẽ chấm/xem lại sai). Bản ghi cũ chưa có dấu: riêng Tiếng Anh
     (mh6-01, soạn lại v332 và v334) coi là của đề cũ; các môn khác giữ nguyên như trước. */
  const fpCache = new WeakMap();
  function setFp(set) {
    if (!set) return "";
    if (fpCache.has(set)) return fpCache.get(set);
    let h = 5381;
    const str = set.items.map((it) => String(it.q) + "|" + (it.opts || []).join("|")).join("\n");
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    const fp = (h >>> 0).toString(36) + "." + set.items.length;
    fpCache.set(set, fp);
    return fp;
  }
  function isStale(sid, n, r) {
    if (!r) return false;
    return r.fp ? r.fp !== setFp(getSet(sid, n)) : sid === "mh6-01";
  }
  function getRun(sid, n) {
    const r = readJSON(runKey(sid, n), null);
    if (r && r.end && isStale(sid, n, r)) {
      writeJSON(runKey(sid, n), null);
      return null;
    }
    return r && r.end ? r : null;
  }
  function saveRun(sid, n, run) {
    writeJSON(runKey(sid, n), run);
  }
  function hist() {
    const h = readJSON(KEY_HIST, []);
    return Array.isArray(h) ? h : [];
  }
  function histFor(sid, n) {
    return hist().filter((h) => h.sid === sid && Number(h.n) === Number(n));
  }
  function bestFor(sid, n) {
    return histFor(sid, n).reduce((b, h) => (b == null || h.ok > b.ok ? h : b), null);
  }

  /* Nộp bài: chấm, ghi lịch sử + sổ câu sai, xoá bài đang làm. */
  function submitRun(sid, n, run, auto) {
    const set = getSet(sid, n);
    if (!set || !run) return null;
    const ans = run.ans || {};
    let ok = 0;
    let blank = 0;
    set.items.forEach((it, i) => {
      const p = ans[i] || [];
      if (!p.length) blank++;
      else if (isGood(it, p)) ok++;
      if (p.length && ctx.hardRecord) {
        try {
          ctx.hardRecord(sid, set.title, it, isGood(it, p));
        } catch (_) {}
      }
    });
    const now = Date.now();
    const total = set.items.length;
    const rec = {
      sid, n: Number(n), at: now, ok, blank, wrong: total - ok - blank, total,
      secs: Math.round((Math.min(now, run.end) - run.start) / 1000), mode: run.mode || "luyen",
      auto: !!auto, ans, flag: run.flag || [], fp: setFp(set)
    };
    const h = hist();
    h.push(rec);
    while (h.length > HIST_MAX) h.shift();
    writeJSON(KEY_HIST, h);
    saveRun(sid, n, null);
    return rec;
  }

  /* Bài quá hạn ở bất kỳ bộ nào → tự nộp (khi mở sảnh hoặc mở lại phòng thi). */
  function sweepExpired() {
    allExamSubjects().forEach((sid) => {
      examSets(sid).forEach((_s, i) => {
        const r = getRun(sid, i + 1);
        if (r && Date.now() >= r.end) submitRun(sid, i + 1, r, true);
      });
    });
  }

  function stop() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = null;
    if (keyHandler) document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }

  function verdict(ok, total) {
    const s = (ok / total) * 10;
    if (s >= 9) return { t: "Xuất sắc", c: "is-top" };
    if (s >= 8) return { t: "Giỏi", c: "is-good" };
    if (s >= 6.5) return { t: "Khá", c: "is-good" };
    if (s >= 5) return { t: "Trung bình — đạt", c: "is-mid" };
    return { t: "Chưa đạt", c: "is-low" };
  }

  function dateVN(ms) {
    const d = new Date(ms);
    return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  /* =================== LUYỆN THI: CHỌN MÔN → CHỌN ĐỀ (v324) =================== */
  const subjName = (sid) => (ctx.subjectName ? ctx.subjectName(sid) : sid);
  const subjHref = (sid) => "#/luyen-thi/" + encodeURIComponent(sid);
  function todayVN() {
    const days = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
    const now = new Date();
    return days[now.getDay()] + ", " + pad(now.getDate()) + "/" + pad(now.getMonth() + 1);
  }
  function crumbs(sid, tail) {
    return `<nav class="thi-crumbs" aria-label="Đường dẫn"><a href="#/luyen-thi">Luyện thi</a>${
      sid ? `<span aria-hidden="true">/</span><a href="${subjHref(sid)}">${esc(subjName(sid))}</a>` : ""
    }${tail || ""}</nav>`;
  }
  function setRows(sid) {
    return examSets(sid).map((_s, i) => {
      const n = i + 1;
      return { n, run: getRun(sid, n), best: bestFor(sid, n), tries: histFor(sid, n).length };
    });
  }
  function subjStats(sid) {
    const rows = setRows(sid);
    const hs = hist().filter((h) => h.sid === sid);
    const last5 = hs.slice(-5);
    return {
      rows,
      done: rows.filter((r) => r.best).length,
      top: hs.length ? hs.reduce((b, h) => Math.max(b, (h.ok / h.total) * 10), 0) : null,
      avg: last5.length ? last5.reduce((a, h) => a + (h.ok / h.total) * 10, 0) / last5.length : null,
      active: rows.find((r) => r.run) || null
    };
  }
  /* đếm ngược mọi [data-thi-left] đang hiện; hết giờ thì tự nộp rồi vẽ lại trang */
  function tickLefts(redraw) {
    const lefts = view.querySelectorAll("[data-thi-left]");
    if (!lefts.length) return;
    tickTimer = setInterval(() => {
      if (!document.body.contains(lefts[0])) return stop();
      lefts.forEach((el) => {
        const [sid, n] = el.dataset.thiLeft.split("|");
        const r = getRun(sid, n);
        el.textContent = r ? mmss((r.end - Date.now()) / 1000) : "00:00";
        if (r && Date.now() >= r.end) {
          submitRun(sid, n, r, true);
          stop();
          redraw();
        }
      });
    }, 1000);
  }

  function renderHub() {
    sweepExpired();
    document.title = "Luyện thi · wh indel";
    const list = ctx.subjects ? ctx.subjects() : allExamSubjects().map((id) => ({ id, name: subjName(id), code: "" }));
    const withSets = list.filter((x) => examSets(x.id).length);
    const actives = [];
    withSets.forEach((x) => setRows(x.id).forEach((r) => r.run && actives.push({ sid: x.id, n: r.n, run: r.run })));
    const resume = actives
      .map(
        (a) => `<article class="thi-resume"><div><p class="thi-eyebrow">Đang làm dở</p><h2>${esc(subjName(a.sid))} · ${esc(setLabel(a.n))}</h2><p class="thi-pick-sub">Còn <b data-thi-left="${esc(a.sid)}|${a.n}">${mmss((a.run.end - Date.now()) / 1000)}</b> · đã làm ${Object.keys(a.run.ans || {}).length}/${examSets(a.sid)[a.n - 1].items.length} câu</p></div><a class="thi-btn thi-btn-main" href="#/thi-thu/${encodeURIComponent(a.sid)}/${a.n}">Làm tiếp</a></article>`
      )
      .join("");
    const cards = list
      .slice()
      .sort((a, b) => (examSets(b.id).length ? 1 : 0) - (examSets(a.id).length ? 1 : 0))
      .map((x) => {
        const sets = examSets(x.id);
        if (!sets.length)
          return `<div class="thi-subj is-empty" aria-disabled="true"><p class="thi-subj-code">${esc(x.code || "")}</p><h2>${esc(x.name)}</h2><p class="thi-subj-meta">Chưa có đề thi thử — sẽ bổ sung.</p></div>`;
        const st = subjStats(x.id);
        const perSet = sets[0].items.length;
        return `<a class="thi-subj" href="${subjHref(x.id)}"><p class="thi-subj-code">${esc(x.code || "")}</p><h2>${esc(x.name)}</h2><p class="thi-subj-meta">${sets.length} bộ đề · ${perSet} câu/bộ · ${MINUTES} phút</p><p class="thi-subj-prog"><span class="thi-u-bar" aria-hidden="true"><span style="transform:scaleX(${(st.done / sets.length).toFixed(3)})"></span></span><span>Đã làm <b>${st.done}/${sets.length}</b>${st.top != null ? ` · cao nhất <b>${num10(st.top)}</b>` : ""}</span></p><span class="thi-subj-go" aria-hidden="true">Chọn đề →</span></a>`;
      })
      .join("");
    view.innerHTML = `
      <section class="thi thi-lobby thi-in">
        <header class="thi-lobby-head">
          <p class="thi-eyebrow">${esc(todayVN())}</p>
          <h1>Luyện thi</h1>
          <p class="thi-lead">Chọn môn rồi chọn bộ đề. Mỗi bộ làm trong thời gian giới hạn như thi thật; nộp bài để xem điểm, đáp án và lời giải từng câu.</p>
        </header>
        ${resume}
        <h2 class="thi-sub">Các môn</h2>
        <div class="thi-subjs">${cards}</div>
      </section>`;
    tickLefts(renderHub);
  }

  function renderSubjectLobby(sid) {
    sweepExpired();
    const sets = examSets(sid);
    document.title = subjName(sid) + " · Luyện thi · wh indel";
    if (!sets.length) {
      view.innerHTML = `<section class="thi thi-lobby thi-in">${crumbs(sid)}<h1>${esc(subjName(sid))}</h1><p class="thi-note">Môn này chưa có đề thi thử.</p><div class="thi-res-act"><a class="thi-btn thi-btn-ghost" href="#/luyen-thi">← Chọn môn khác</a></div></section>`;
      return;
    }
    const st = subjStats(sid);
    const rows = st.rows;
    const fresh = rows.find((r) => !r.best && !r.run);
    const weakest = rows.filter((r) => r.best).sort((a, b) => a.best.ok - b.best.ok)[0];
    const pick = st.active || fresh || weakest || rows[0];
    let pickTitle;
    let pickSub;
    let pickBtn;
    if (st.active) {
      pickTitle = setLabel(pick.n) + " — đang làm dở";
      pickSub = `Còn <b data-thi-left="${esc(sid)}|${pick.n}">${mmss((pick.run.end - Date.now()) / 1000)}</b> · đã làm ${Object.keys(pick.run.ans || {}).length}/${sets[pick.n - 1].items.length} câu. Đồng hồ vẫn chạy khi bạn rời trang.`;
      pickBtn = "Làm tiếp";
    } else if (fresh) {
      pickTitle = setLabel(pick.n) + " — chưa làm";
      pickSub = `${sets[pick.n - 1].items.length} câu · ${MINUTES} phút · thang 10 điểm. Làm lần lượt từng bộ để phủ hết đề cương.`;
      pickBtn = "Vào phòng thi";
    } else {
      pickTitle = setLabel(pick.n) + " — điểm thấp nhất của bạn";
      pickSub = `Lần tốt nhất ${score10(pick.best.ok)}/10. Làm lại để kéo điểm lên.`;
      pickBtn = "Làm lại bộ này";
    }
    const tiles = rows
      .map((r) => {
        let stt = "Chưa làm";
        let cls = "";
        if (r.run) {
          stt = "Đang làm";
          cls = " is-run";
        } else if (r.best) {
          stt = score10(r.best.ok) + "/10";
          cls = r.best.ok / sets[r.n - 1].items.length >= 0.5 ? " is-pass" : " is-fail";
        }
        return `<a class="thi-tile${cls}" href="#/thi-thu/${encodeURIComponent(sid)}/${r.n}"><span class="thi-tile-n">${pad(r.n)}</span><span class="thi-tile-st">${esc(stt)}</span>${r.tries > 1 ? `<span class="thi-tile-tries">${r.tries} lần</span>` : ""}</a>`;
      })
      .join("");
    view.innerHTML = `
      <section class="thi thi-lobby thi-in">
        ${crumbs(sid)}
        <header class="thi-lobby-head">
          <p class="thi-eyebrow">Luyện thi · ${esc(todayVN())}</p>
          <h1>${esc(subjName(sid))}</h1>
        </header>
        <section class="thi-block">
          <article class="thi-pick">
            <p class="thi-eyebrow">Gợi ý hôm nay</p>
            <h3>${esc(pickTitle)}</h3>
            <p class="thi-pick-sub">${pickSub}</p>
            <a class="thi-btn thi-btn-main" href="#/thi-thu/${encodeURIComponent(sid)}/${pick.n}">${esc(pickBtn)}</a>
          </article>
          <dl class="thi-stats">
            <div><dt>Đã làm</dt><dd>${st.done}/${rows.length} bộ</dd></div>
            <div><dt>Cao nhất</dt><dd>${st.top == null ? "—" : num10(st.top)}</dd></div>
            <div><dt>TB 5 lần cuối</dt><dd>${st.avg == null ? "—" : num10(st.avg)}</dd></div>
          </dl>
          <h2 class="thi-sub">Chọn bộ đề</h2>
          <div class="thi-tiles">${tiles}</div>
        </section>
      </section>`;
    tickLefts(() => renderSubjectLobby(sid));
  }

  /* =================== HƯỚNG DẪN TRƯỚC KHI THI =================== */
  function renderIntro(sid, n, set) {
    const total = set.items.length;
    const dc = set.items.filter((it) => it.src !== "ngoai").length;
    const ng = total - dc;
    const multi = set.items.filter((it) => needCount(it) > 1).length;
    const tries = histFor(sid, n).slice(-5).reverse();
    const staleNote = tries.length && tries.every((r) => isStale(sid, n, r))
      ? `<p class="thi-stale" role="note">Bộ đề này đã được soạn lại. Điểm các lần làm trước vẫn giữ trong lịch sử, nhưng không xem lại từng câu được vì câu hỏi đã khác.</p>`
      : "";
    const pref = readJSON("whindel_thi_mode", "luyen") === "that" ? "that" : "luyen";
    document.title = setLabel(n) + " · Thi thử · wh indel";
    view.innerHTML = `
      <section class="thi thi-intro thi-in">
        ${crumbs(sid, `<span aria-hidden="true">/</span><span>${esc(setLabel(n))}</span>`)}
        <header class="thi-intro-head">
          <p class="thi-eyebrow">${esc(subjName(sid))} · Thi thử</p>
          <h1>${esc(setLabel(n))}</h1>
        </header>
        <dl class="thi-facts">
          <div><dt>Số câu</dt><dd>${total}</dd></div>
          <div><dt>Thời gian</dt><dd>${MINUTES} phút</dd></div>
          <div><dt>Thang điểm</dt><dd>10 điểm</dd></div>
          <div><dt>Mỗi câu</dt><dd>0,25 điểm</dd></div>
        </dl>
        ${staleNote}
        <div class="thi-rules">
          <section>
            <h2>Bộ đề gồm gì</h2>
            <ul>
              <li><b>${dc} câu đề cương</b> — rút từ Đề cương ôn thi của 12 unit; mỗi unit 1–4 câu, mỗi đề rải khác nhau như ma trận đề của giáo viên, 20 đề phủ hết đề cương. Đáp án đề cương do app soạn, chưa được giáo viên xác nhận: câu nào thấy lạ hãy đối chiếu lại với thầy cô.</li>
              <li><b>${ng} câu ngoài đề cương</b> — app soạn theo nội dung 12 unit, mỗi unit 0–2 câu tuỳ đề (tính cả đề cương, unit nào cũng có 2–5 câu). Gồm 6 dạng trộn lẫn: ngữ pháp, từ vựng trong ngữ cảnh, tìm lỗi sai, chọn câu đáp lời, chọn câu đúng / gần nghĩa / sắp xếp câu, đọc hiểu đoạn ngắn.</li>
              ${multi ? `<li><b>${multi} câu chọn nhiều đáp án</b> — đề ghi rõ “chọn 2/3 đáp án”. Phải chọn đủ và đúng hết mới được điểm câu đó.</li>` : ""}
            </ul>
          </section>
          <section>
            <h2>Cách tính điểm</h2>
            <ul>
              <li>Đúng mỗi câu được 0,25 điểm; ${total} câu đúng hết = 10 điểm.</li>
              <li>Sai hoặc bỏ trống được 0 điểm, <b>không bị trừ điểm</b> — nên trả lời mọi câu.</li>
              <li>Xếp loại: từ 9 Xuất sắc · từ 8 Giỏi · từ 6,5 Khá · từ 5 Đạt · dưới 5 Chưa đạt.</li>
            </ul>
          </section>
          <section>
            <h2>Cách làm bài</h2>
            <ol>
              <li>Mỗi lần hiện một câu. Chạm phương án để chọn (bàn phím: <kbd>A</kbd>–<kbd>D</kbd> hoặc <kbd>1</kbd>–<kbd>4</kbd>), chạm lại để bỏ chọn. Đổi đáp án thoải mái trước khi nộp.</li>
              <li>Câu còn phân vân: bấm <b>Đánh dấu</b> (phím <kbd>F</kbd>) để quay lại sau.</li>
              <li><b>Phiếu trả lời</b> ${total} ô cho biết câu đã làm, đã đánh dấu, chưa làm; chạm ô để nhảy tới câu đó. Chuyển câu bằng <kbd>←</kbd> <kbd>→</kbd>.</li>
              <li>Đồng hồ chạy theo giờ thật: rời trang hay tải lại vẫn tiếp tục tính. Hết giờ, bài tự nộp.</li>
              <li>Bấm <b>Nộp bài</b> → app báo các câu còn trống để bạn xác nhận → xem điểm, đáp án và lời giải từng câu.</li>
            </ol>
          </section>
        </div>
        <fieldset class="thi-mode">
          <legend>Chế độ làm bài</legend>
          <label class="thi-radio"><input type="radio" name="thiMode" value="luyen"${pref === "luyen" ? " checked" : ""}><span><b>Luyện tập</b> — có nút Dịch câu hỏi và phương án sang tiếng Việt.</span></label>
          <label class="thi-radio"><input type="radio" name="thiMode" value="that"${pref === "that" ? " checked" : ""}><span><b>Thi thật</b> — ẩn bản dịch, chỉ xem sau khi nộp bài.</span></label>
        </fieldset>
        <div class="thi-intro-go">
          <button type="button" class="thi-btn thi-btn-main" data-thi-start>Bắt đầu làm bài · ${MINUTES}:00</button>
          <a class="thi-btn thi-btn-ghost" href="${subjHref(sid)}">Chọn bộ khác</a>
        </div>
        ${
          tries.length
            ? `<section class="thi-hist"><h2>Các lần đã làm bộ này</h2><ol>${tries
                .map(
                  (h) =>
                    `<li><span>${esc(dateVN(h.at))}</span><b>${score10(h.ok)}/10</b><span>${h.ok} đúng · ${h.wrong} sai · ${h.blank} trống · ${mmss(h.secs)}${h.auto ? " · hết giờ" : ""}</span></li>`
                )
                .join("")}</ol><a class="thi-link" href="#/thi-thu/${encodeURIComponent(sid)}/${n}/ket-qua">Xem kết quả lần gần nhất →</a></section>`
            : ""
        }
      </section>`;
    view.querySelector("[data-thi-start]").addEventListener("click", () => {
      const m = view.querySelector('input[name="thiMode"]:checked');
      const mode = m && m.value === "that" ? "that" : "luyen";
      writeJSON("whindel_thi_mode", mode);
      const start = Date.now();
      saveRun(sid, n, { v: 1, start, end: start + MINUTES * 60000, ans: {}, flag: [], cur: 0, mode, fp: setFp(set) });
      renderRoom(sid, n, set);
    });
  }

  /* =================== PHÒNG THI =================== */
  function renderRoom(sid, n, set) {
    let run = getRun(sid, n);
    if (!run) return renderIntro(sid, n, set);
    const total = set.items.length;
    const practice = run.mode !== "that";
    document.title = "Đang thi · " + setLabel(n) + " · wh indel";
    view.innerHTML = `
      <section class="thi thi-room" data-mode="${practice ? "luyen" : "that"}">
        <div class="thi-bar" role="region" aria-label="Trạng thái bài thi">
          <div class="thi-bar-row">
            <div class="thi-bar-name"><b>${esc(setLabel(n))}</b><span>${practice ? "Luyện tập" : "Thi thật"}</span></div>
            <div class="thi-clock" aria-live="off"><span class="thi-clock-ic" aria-hidden="true"></span><span class="thi-clock-t" data-thi-clock>${mmss((run.end - Date.now()) / 1000)}</span></div>
            <div class="thi-count" data-thi-count aria-live="polite"></div>
            <button type="button" class="thi-btn thi-btn-main thi-btn-submit" data-thi-submit>Nộp bài</button>
          </div>
          <div class="thi-timebar" aria-hidden="true"><span data-thi-timefill></span></div>
        </div>
        <div class="thi-room-grid">
          <div class="thi-paper" data-thi-paper></div>
          <aside class="thi-sheet" aria-label="Phiếu trả lời">
            <div class="thi-sheet-head"><h2>Phiếu trả lời</h2><p class="thi-legend"><span class="lg is-done"></span>Đã làm <span class="lg is-flag"></span>Đánh dấu <span class="lg"></span>Chưa làm</p></div>
            <div class="thi-cells" data-thi-cells>${set.items
              .map((_it, i) => `<button type="button" class="thi-cell" data-go="${i}" aria-label="Câu ${i + 1}">${i + 1}</button>`)
              .join("")}</div>
          </aside>
        </div>
        <dialog class="thi-dialog" data-thi-dialog aria-labelledby="thiDlgTitle"></dialog>
      </section>`;

    const paper = view.querySelector("[data-thi-paper]");
    const cells = Array.from(view.querySelectorAll(".thi-cell"));
    const clock = view.querySelector("[data-thi-clock]");
    const fill = view.querySelector("[data-thi-timefill]");
    const countEl = view.querySelector("[data-thi-count]");
    const bar = view.querySelector(".thi-bar");
    const tb = document.querySelector(".topbar");
    if (tb && bar) {
      const cs = getComputedStyle(tb);
      bar.style.setProperty("--thi-top", (parseFloat(cs.top) || 0) + tb.offsetHeight + 6 + "px");
    }

    const save = () => saveRun(sid, n, run);
    const answered = () => Object.keys(run.ans).filter((k) => (run.ans[k] || []).length).length;

    function refreshMeta() {
      const a = answered();
      countEl.innerHTML = `<span class="thi-count-l">Đã làm </span><b>${a}/${total}</b><span class="thi-count-sep" aria-hidden="true">·</span>còn <b>${total - a}</b>`;
      cells.forEach((c, i) => {
        c.classList.toggle("is-done", !!(run.ans[i] || []).length);
        c.classList.toggle("is-flag", run.flag.includes(i));
        c.classList.toggle("is-cur", i === run.cur);
        if (i === run.cur) c.setAttribute("aria-current", "step");
        else c.removeAttribute("aria-current");
      });
    }

    function tick() {
      if (!document.body.contains(clock)) return stop();
      const left = (run.end - Date.now()) / 1000;
      clock.textContent = mmss(left);
      const frac = Math.max(0, Math.min(1, left / (MINUTES * 60)));
      fill.style.transform = "scaleX(" + frac.toFixed(4) + ")";
      bar.classList.toggle("is-low", left <= 300);
      bar.classList.toggle("is-crit", left <= 60);
      if (left <= 0) {
        stop();
        const dlg = view.querySelector("[data-thi-dialog]");
        if (dlg && dlg.open) dlg.close();
        const rec = submitRun(sid, n, run, true);
        renderResult(sid, n, set, rec, true);
      }
    }

    function showQ(i, dir) {
      run.cur = Math.max(0, Math.min(total - 1, i));
      save();
      const it = set.items[run.cur];
      const picked = run.ans[run.cur] || [];
      const need = needCount(it);
      const flagged = run.flag.includes(run.cur);
      const src = it.src === "ngoai" ? "Ngoài đề cương" : "Đề cương";
      const unit = it.u ? ` · Unit ${it.u}` : "";
      paper.innerHTML = `
        <article class="thi-q${dir && !reduceMotion() ? (dir > 0 ? " thi-q-next" : " thi-q-prev") : ""}" aria-labelledby="thiQ">
          <header class="thi-q-head">
            <p class="thi-q-no">Câu <b>${run.cur + 1}</b><span>/ ${total}</span></p>
            <p class="thi-q-tag">${esc(src + unit)}</p>
          </header>
          <div class="thi-q-stem" id="thiQ">${fmt(tidy(it.q))}${need > 1 ? ` <span class="thi-need">(${esc(it.multi || "chọn " + need + " đáp án")})</span>` : ""}</div>
          ${ctx.media ? ctx.media(it) : ""}
          ${practice && it.vi ? `<p class="thi-q-vi" data-thi-vi hidden>${fmt(it.vi)}</p>` : ""}
          <div class="thi-opts" role="${need > 1 ? "group" : "radiogroup"}" aria-labelledby="thiQ">
            ${(it.opts || [])
              .map((o, k) => {
                const on = picked.includes(k);
                return `<button type="button" class="thi-opt${on ? " is-on" : ""}" data-opt="${k}" role="${need > 1 ? "checkbox" : "radio"}" aria-checked="${on}">
                  <span class="thi-opt-l">${letter(k)}</span>
                  <span class="thi-opt-t">${fmt(optText(it, o))}${practice && it.ov && it.ov[k] ? `<span class="thi-opt-vi" data-thi-vi hidden>${esc(it.ov[k])}</span>` : ""}</span>
                </button>`;
              })
              .join("")}
          </div>
          <div class="thi-q-tools">
            <button type="button" class="thi-chip${flagged ? " is-on" : ""}" data-thi-flag aria-pressed="${flagged}">${flagged ? "Đã đánh dấu" : "Đánh dấu xem lại"}</button>
            ${practice && it.vi ? `<button type="button" class="thi-chip" data-thi-trans aria-pressed="false">Dịch</button>` : ""}
          </div>
          <nav class="thi-q-nav" aria-label="Chuyển câu">
            <button type="button" class="thi-btn thi-btn-ghost" data-thi-prev${run.cur === 0 ? " disabled" : ""}>← Câu trước</button>
            ${
              run.cur === total - 1
                ? `<button type="button" class="thi-btn thi-btn-main" data-thi-submit>Nộp bài</button>`
                : `<button type="button" class="thi-btn thi-btn-main" data-thi-next>Câu sau →</button>`
            }
          </nav>
        </article>`;
      refreshMeta();
    }

    function pick(k) {
      const it = set.items[run.cur];
      if (!it || k < 0 || k >= (it.opts || []).length) return;
      const need = needCount(it);
      let p = (run.ans[run.cur] || []).slice();
      if (p.includes(k)) p = p.filter((x) => x !== k);
      else if (need > 1) {
        p.push(k);
        if (p.length > need) p.shift();
      } else p = [k];
      if (p.length) run.ans[run.cur] = p.sort((a, b) => a - b);
      else delete run.ans[run.cur];
      save();
      paper.querySelectorAll(".thi-opt").forEach((b) => {
        const on = p.includes(Number(b.dataset.opt));
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-checked", String(on));
      });
      refreshMeta();
    }

    function toggleFlag() {
      const i = run.cur;
      run.flag = run.flag.includes(i) ? run.flag.filter((x) => x !== i) : run.flag.concat(i);
      save();
      const b = paper.querySelector("[data-thi-flag]");
      if (b) {
        const on = run.flag.includes(i);
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
        b.textContent = on ? "Đã đánh dấu" : "Đánh dấu xem lại";
      }
      refreshMeta();
    }

    function askSubmit() {
      const dlg = view.querySelector("[data-thi-dialog]");
      const blanks = set.items.map((_x, i) => i).filter((i) => !(run.ans[i] || []).length);
      const flags = run.flag.slice().sort((a, b) => a - b);
      const list = (arr) => arr.map((i) => `<button type="button" class="thi-cell is-mini" data-go="${i}">${i + 1}</button>`).join("");
      const html = `
        <form method="dialog" class="thi-dlg">
          <h2 id="thiDlgTitle">Nộp bài?</h2>
          <p>Bạn đã làm <b>${total - blanks.length}/${total}</b> câu, còn <b>${mmss((run.end - Date.now()) / 1000)}</b>.</p>
          ${blanks.length ? `<p class="thi-dlg-warn">Còn <b>${blanks.length} câu trống</b> — câu trống được 0 điểm. Chạm số câu để quay lại làm:</p><div class="thi-dlg-cells">${list(blanks)}</div>` : `<p>Bạn đã trả lời đủ ${total} câu.</p>`}
          ${flags.length ? `<p>Câu đã đánh dấu xem lại:</p><div class="thi-dlg-cells">${list(flags)}</div>` : ""}
          <div class="thi-dlg-act">
            <button type="submit" class="thi-btn thi-btn-ghost" value="back">Làm tiếp</button>
            <button type="submit" class="thi-btn thi-btn-main" value="ok">Nộp bài</button>
          </div>
        </form>`;
      if (!dlg || typeof dlg.showModal !== "function") {
        if (window.confirm(blanks.length ? `Còn ${blanks.length} câu trống. Vẫn nộp bài?` : "Nộp bài?")) doSubmit();
        return;
      }
      dlg.innerHTML = html;
      dlg.returnValue = "";
      dlg.showModal();
      const btnOk = dlg.querySelector('button[value="ok"]');
      if (btnOk) btnOk.focus();
      dlg.onclick = (e) => {
        const go = e.target.closest("[data-go]");
        if (go) {
          e.preventDefault();
          dlg.close("back");
          showQ(Number(go.dataset.go), 0);
          const ob = paper.querySelector(".thi-opt");
          if (ob) ob.focus();
        }
      };
      dlg.onclose = () => {
        if (dlg.returnValue === "ok") doSubmit();
      };
    }

    function doSubmit() {
      stop();
      const rec = submitRun(sid, n, run, false);
      renderResult(sid, n, set, rec, false);
    }

    view.querySelector(".thi-room").addEventListener("click", (e) => {
      const t = e.target;
      const opt = t.closest(".thi-opt");
      if (opt && paper.contains(opt)) return pick(Number(opt.dataset.opt));
      const go = t.closest(".thi-cells [data-go]");
      if (go) {
        const to = Number(go.dataset.go);
        showQ(to, to > run.cur ? 1 : to < run.cur ? -1 : 0);
        if (window.matchMedia && window.matchMedia("(max-width: 899px)").matches) {
          const top = paper.getBoundingClientRect().top + window.scrollY - (parseFloat(bar.style.getPropertyValue("--thi-top")) || 0) - bar.offsetHeight - 8;
          window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion() ? "auto" : "smooth" });
        }
        return;
      }
      if (t.closest("[data-thi-prev]")) return showQ(run.cur - 1, -1);
      if (t.closest("[data-thi-next]")) return showQ(run.cur + 1, 1);
      if (t.closest("[data-thi-flag]")) return toggleFlag();
      if (t.closest("[data-thi-submit]")) return askSubmit();
      const tr = t.closest("[data-thi-trans]");
      if (tr) {
        const on = tr.getAttribute("aria-pressed") !== "true";
        tr.setAttribute("aria-pressed", String(on));
        tr.classList.toggle("is-on", on);
        paper.querySelectorAll("[data-thi-vi]").forEach((el) => (el.hidden = !on));
      }
    });

    keyHandler = (e) => {
      if (!document.body.contains(paper)) return stop();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const dlg = view.querySelector("[data-thi-dialog]");
      if (dlg && dlg.open) return;
      const tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      const k = e.key.toLowerCase();
      const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
      if (k in map) {
        e.preventDefault();
        pick(map[k]);
      } else if (k === "arrowright") {
        e.preventDefault();
        showQ(run.cur + 1, 1);
      } else if (k === "arrowleft") {
        e.preventDefault();
        showQ(run.cur - 1, -1);
      } else if (k === "f") {
        e.preventDefault();
        toggleFlag();
      }
    };
    document.addEventListener("keydown", keyHandler);

    showQ(run.cur || 0, 0);
    tick();
    tickTimer = setInterval(tick, 1000);
  }

  /* =================== KẾT QUẢ =================== */
  function lastRec(sid, n) {
    const h = histFor(sid, n).filter((r) => !isStale(sid, n, r));
    return h.length ? h[h.length - 1] : null;
  }

  function renderResult(sid, n, set, rec, auto) {
    rec = rec || lastRec(sid, n);
    if (!rec) return renderIntro(sid, n, set);
    const total = set.items.length;
    const v = verdict(rec.ok, total);
    const parts = { dc: [0, 0], ng: [0, 0] };
    const units = {};
    set.items.forEach((it, i) => {
      const good = isGood(it, rec.ans[i]);
      const p = it.src === "ngoai" ? parts.ng : parts.dc;
      p[1]++;
      if (good) p[0]++;
      if (it.u) {
        units[it.u] = units[it.u] || [0, 0];
        units[it.u][1]++;
        if (good) units[it.u][0]++;
      }
    });
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const wrongIdx = set.items.map((_x, i) => i).filter((i) => !isGood(set.items[i], rec.ans[i]));
    const tries = histFor(sid, n);
    const prev = tries.length > 1 ? tries[tries.length - 2] : null;
    const delta = prev ? (rec.ok - prev.ok) * PTS : null;
    document.title = "Kết quả · " + setLabel(n) + " · wh indel";
    const unitRows = Object.keys(units)
      .map(Number)
      .sort((a, b) => a - b)
      .map((u) => {
        const [a, b] = units[u];
        return `<li><span class="thi-u-name">Unit ${u}<small>${esc(UNIT_NAMES[u] || "")}</small></span><span class="thi-u-bar" aria-hidden="true"><span style="transform:scaleX(${(a / b).toFixed(3)})"></span></span><b>${a}/${b}</b></li>`;
      })
      .join("");
    view.innerHTML = `
      <section class="thi thi-result thi-in">
        ${crumbs(sid, `<span aria-hidden="true">/</span><a href="#/thi-thu/${encodeURIComponent(sid)}/${n}">${esc(setLabel(n))}</a><span aria-hidden="true">/</span><span>Kết quả</span>`)}
        ${auto || rec.auto ? `<p class="thi-banner" role="status">Hết giờ — bài đã được tự động nộp.</p>` : ""}
        <header class="thi-score ${v.c}">
          <p class="thi-eyebrow">${esc(setLabel(n))} · ${rec.mode === "that" ? "Thi thật" : "Luyện tập"} · ${esc(dateVN(rec.at))}</p>
          <p class="thi-score-num"><b>${score10(rec.ok)}</b><span>/10</span></p>
          <p class="thi-score-verdict">${esc(v.t)}${delta != null ? `<span class="thi-delta">${delta >= 0 ? "+" : "−"}${score10(Math.abs(delta) / PTS)} so với lần trước</span>` : ""}</p>
        </header>
        <dl class="thi-facts thi-facts-res">
          <div class="is-ok"><dt>Đúng</dt><dd>${rec.ok}</dd></div>
          <div class="is-bad"><dt>Sai</dt><dd>${rec.wrong}</dd></div>
          <div><dt>Bỏ trống</dt><dd>${rec.blank}</dd></div>
          <div><dt>Thời gian</dt><dd>${mmss(rec.secs)}</dd></div>
        </dl>
        <section class="thi-parts">
          <h2>Điểm theo phần</h2>
          <ul class="thi-part-list">
            <li><span>Đề cương</span><span class="thi-u-bar" aria-hidden="true"><span style="transform:scaleX(${(parts.dc[0] / (parts.dc[1] || 1)).toFixed(3)})"></span></span><b>${parts.dc[0]}/${parts.dc[1]} · ${score10(parts.dc[0])}đ</b></li>
            <li><span>Ngoài đề cương</span><span class="thi-u-bar" aria-hidden="true"><span style="transform:scaleX(${(parts.ng[0] / (parts.ng[1] || 1)).toFixed(3)})"></span></span><b>${parts.ng[0]}/${parts.ng[1]} · ${score10(parts.ng[0])}đ</b></li>
          </ul>
          ${unitRows ? `<h3>Theo unit</h3><ul class="thi-unit-list">${unitRows}</ul>` : ""}
          <p class="thi-note">Tỉ lệ đúng chung ${pct(rec.ok, total)}%. Unit nào dưới một nửa thì ôn lại phần đó trong tab Bách khoa của môn.</p>
        </section>
        <div class="thi-res-act">
          <a class="thi-btn thi-btn-main" href="#/thi-thu/${encodeURIComponent(sid)}/${n}/xem-lai">Xem lại bài làm</a>
          ${wrongIdx.length ? `<a class="thi-btn thi-btn-ghost" href="#/thi-thu/${encodeURIComponent(sid)}/${n}/lam-lai">Làm lại ${wrongIdx.length} câu ${rec.blank ? "sai, bỏ trống" : "sai"}</a>` : ""}
          <button type="button" class="thi-btn thi-btn-ghost" data-thi-again>Thi lại cả bộ</button>
          <a class="thi-btn thi-btn-ghost" href="${subjHref(sid)}">Về danh sách đề</a>
        </div>
      </section>`;
    view.querySelector("[data-thi-again]").addEventListener("click", () => renderIntro(sid, n, set));
    const h = view.querySelector(".thi-score-num");
    if (h && h.focus) {
      h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  }

  /* =================== XEM LẠI =================== */
  function renderReview(sid, n, set) {
    const rec = lastRec(sid, n);
    if (!rec) return renderIntro(sid, n, set);
    const key = sid + "|" + n;
    const f = reviewFilter[key] || "all";
    const st = set.items.map((it, i) => {
      const p = rec.ans[i] || [];
      return !p.length ? "blank" : isGood(it, p) ? "ok" : "bad";
    });
    const cnt = { all: st.length, bad: st.filter((x) => x === "bad").length, blank: st.filter((x) => x === "blank").length, flag: (rec.flag || []).length };
    const show = (i) => f === "all" || (f === "flag" ? (rec.flag || []).includes(i) : st[i] === f);
    document.title = "Xem lại · " + setLabel(n) + " · wh indel";
    const tabs = [["all", "Tất cả"], ["bad", "Sai"], ["blank", "Bỏ trống"], ["flag", "Đã đánh dấu"]]
      .map(([k, t]) => `<button type="button" class="thi-chip${f === k ? " is-on" : ""}" data-thi-filter="${k}" aria-pressed="${f === k}">${t} <b>${cnt[k]}</b></button>`)
      .join("");
    const items = set.items
      .map((it, i) => {
        if (!show(i)) return "";
        const p = rec.ans[i] || [];
        const c = answerOf(it);
        const label = { ok: "Đúng", bad: "Sai", blank: "Bỏ trống" }[st[i]];
        const bk = ctx.bk && it.bk != null ? ctx.bk(sid, it.bk) : null;
        return `<article class="thi-rv is-${st[i]}">
            <header class="thi-q-head"><p class="thi-q-no">Câu <b>${i + 1}</b></p><p class="thi-rv-st">${label}</p></header>
            <div class="thi-q-stem">${fmt(tidy(it.q))}</div>
            ${ctx.media ? ctx.media(it) : ""}
            ${it.vi ? `<p class="thi-q-vi">${fmt(it.vi)}</p>` : ""}
            <ul class="thi-rv-opts">${(it.opts || [])
              .map((o, k) => {
                const right = c.includes(k);
                const mine = p.includes(k);
                const cls = right ? " is-right" : mine ? " is-mine" : "";
                const tag = right && mine ? "Bạn chọn · đúng" : right ? "Đáp án đúng" : mine ? "Bạn chọn" : "";
                return `<li class="thi-rv-opt${cls}"><span class="thi-opt-l">${letter(k)}</span><span class="thi-opt-t">${fmt(optText(it, o))}${it.ov && it.ov[k] ? `<span class="thi-opt-vi">${esc(it.ov[k])}</span>` : ""}</span>${tag ? `<span class="thi-rv-tag">${tag}</span>` : ""}</li>`;
              })
              .join("")}</ul>
            ${it.why ? `<p class="thi-rv-why"><b>Giải thích:</b> ${fmt(it.why)}</p>` : ""}
            ${bk ? `<a class="thi-link" href="${esc(bk.href)}">Học thêm: ${esc(bk.title)} →</a>` : ""}
          </article>`;
      })
      .join("");
    view.innerHTML = `
      <section class="thi thi-review thi-in">
        ${crumbs(sid, `<span aria-hidden="true">/</span><a href="#/thi-thu/${encodeURIComponent(sid)}/${n}/ket-qua">${esc(setLabel(n))} · ${score10(rec.ok)}/10</a><span aria-hidden="true">/</span><span>Xem lại</span>`)}
        <h1>Xem lại bài làm</h1>
        <div class="thi-filter" role="group" aria-label="Lọc câu">${tabs}</div>
        <div class="thi-rv-list">${items || `<p class="thi-note">Không có câu nào trong mục này.</p>`}</div>
        <div class="thi-res-act"><a class="thi-btn thi-btn-ghost" href="#/thi-thu/${encodeURIComponent(sid)}/${n}/ket-qua">← Về kết quả</a></div>
      </section>`;
    view.querySelectorAll("[data-thi-filter]").forEach((b) =>
      b.addEventListener("click", () => {
        reviewFilter[key] = b.dataset.thiFilter;
        renderReview(sid, n, set);
      })
    );
  }

  /* =================== LÀM LẠI CÂU SAI (không tính giờ, chấm ngay) =================== */
  function renderRetry(sid, n, set) {
    const rec = lastRec(sid, n);
    if (!rec) return renderIntro(sid, n, set);
    const idx = set.items.map((_x, i) => i).filter((i) => !isGood(set.items[i], rec.ans[i]));
    document.title = "Làm lại câu sai · " + setLabel(n) + " · wh indel";
    if (!idx.length) return renderResult(sid, n, set, rec, false);
    const done = {};
    view.innerHTML = `
      <section class="thi thi-retry thi-in">
        ${crumbs(sid, `<span aria-hidden="true">/</span><a href="#/thi-thu/${encodeURIComponent(sid)}/${n}/ket-qua">${esc(setLabel(n))}</a><span aria-hidden="true">/</span><span>Làm lại câu sai</span>`)}
        <h1>Làm lại ${idx.length} câu sai, bỏ trống</h1>
        <p class="thi-lead">Không tính giờ, không tính vào điểm bộ đề. Chọn xong là biết đúng sai ngay; câu nhiều đáp án bấm <b>Kiểm tra</b>.</p>
        <p class="thi-retry-score" data-thi-rscore aria-live="polite">Đã làm 0/${idx.length}</p>
        <div class="thi-rv-list">${idx
          .map((i) => {
            const it = set.items[i];
            const need = needCount(it);
            return `<article class="thi-rv thi-rt" data-i="${i}">
              <header class="thi-q-head"><p class="thi-q-no">Câu <b>${i + 1}</b></p></header>
              <div class="thi-q-stem">${fmt(tidy(it.q))}${need > 1 ? ` <span class="thi-need">(${esc(it.multi || "chọn " + need + " đáp án")})</span>` : ""}</div>
              ${ctx.media ? ctx.media(it) : ""}
              ${it.vi ? `<details class="thi-rt-vi"><summary>Dịch câu hỏi</summary><p class="thi-q-vi">${fmt(it.vi)}</p></details>` : ""}
              <div class="thi-opts">${(it.opts || [])
                .map((o, k) => `<button type="button" class="thi-opt" data-opt="${k}" aria-pressed="false"><span class="thi-opt-l">${letter(k)}</span><span class="thi-opt-t">${fmt(optText(it, o))}</span></button>`)
                .join("")}</div>
              ${need > 1 ? `<button type="button" class="thi-btn thi-btn-ghost" data-thi-check>Kiểm tra</button>` : ""}
              <div class="thi-rt-fb" hidden></div>
            </article>`;
          })
          .join("")}</div>
        <div class="thi-res-act"><a class="thi-btn thi-btn-ghost" href="#/thi-thu/${encodeURIComponent(sid)}/${n}/ket-qua">← Về kết quả</a><a class="thi-btn thi-btn-ghost" href="#/thi-thu/${encodeURIComponent(sid)}/${n}">Thi lại cả bộ</a></div>
      </section>`;
    const scoreEl = view.querySelector("[data-thi-rscore]");
    function grade(card) {
      const i = Number(card.dataset.i);
      if (done[i] != null) return;
      const it = set.items[i];
      const p = Array.from(card.querySelectorAll(".thi-opt.is-on")).map((b) => Number(b.dataset.opt));
      if (!p.length) return;
      const good = isGood(it, p);
      done[i] = good;
      const c = answerOf(it);
      card.querySelectorAll(".thi-opt").forEach((b) => {
        const k = Number(b.dataset.opt);
        b.disabled = true;
        b.classList.toggle("is-right", c.includes(k));
        b.classList.toggle("is-mine", p.includes(k) && !c.includes(k));
        const vi = it.ov && it.ov[k];
        if (vi && !b.querySelector(".thi-opt-vi")) b.querySelector(".thi-opt-t").insertAdjacentHTML("beforeend", `<span class="thi-opt-vi">${esc(vi)}</span>`);
      });
      const chk = card.querySelector("[data-thi-check]");
      if (chk) chk.remove();
      card.classList.add(good ? "is-ok" : "is-bad");
      const fb = card.querySelector(".thi-rt-fb");
      fb.hidden = false;
      fb.innerHTML = `<p class="thi-rt-verdict">${good ? "Đúng rồi." : "Chưa đúng — đáp án: " + c.map(letter).join(", ") + "."}</p>${it.why ? `<p class="thi-rv-why">${fmt(it.why)}</p>` : ""}`;
      if (ctx.hardRecord) {
        try {
          ctx.hardRecord(sid, set.title, it, good);
        } catch (_) {}
      }
      const k = Object.keys(done).length;
      const ok = Object.values(done).filter(Boolean).length;
      scoreEl.textContent = `Đã làm ${k}/${idx.length} · đúng ${ok}` + (k === idx.length ? (ok === idx.length ? " — sửa hết lỗi, giỏi lắm!" : " — xem lại giải thích các câu còn sai.") : "");
    }
    view.querySelector(".thi-retry").addEventListener("click", (e) => {
      const card = e.target.closest(".thi-rt");
      if (!card) return;
      const it = set.items[Number(card.dataset.i)];
      const opt = e.target.closest(".thi-opt");
      if (opt && !opt.disabled) {
        if (needCount(it) > 1) {
          const on = !opt.classList.contains("is-on");
          opt.classList.toggle("is-on", on);
          opt.setAttribute("aria-pressed", String(on));
        } else {
          opt.classList.add("is-on");
          opt.setAttribute("aria-pressed", "true");
          grade(card);
        }
      }
      if (e.target.closest("[data-thi-check]")) grade(card);
    });
  }

  /* =================== ĐIỀU HƯỚNG =================== */
  function render(parts, viewEl, c) {
    stop();
    ctx = c || {};
    view = viewEl;
    const name = parts[0];
    if (name === "luyen-thi") return parts[1] ? renderSubjectLobby(decodeURIComponent(parts[1])) : renderHub();
    if (name !== "thi-thu") return renderHub();
    const sid = decodeURIComponent(parts[1] || "");
    const n = Number(parts[2]);
    const set = getSet(sid, n);
    if (!set) return getSet(sid, 1) ? renderSubjectLobby(sid) : renderHub();
    const sub = parts[3] || "";
    const run = getRun(sid, n);
    if (run && Date.now() >= run.end) {
      const rec = submitRun(sid, n, run, true);
      return renderResult(sid, n, set, rec, true);
    }
    if (sub === "ket-qua") return renderResult(sid, n, set, null, false);
    if (sub === "xem-lai") return renderReview(sid, n, set);
    if (sub === "lam-lai") return renderRetry(sid, n, set);
    if (run) return renderRoom(sid, n, set);
    return renderIntro(sid, n, set);
  }

  /* Cho tab Bài tập của môn: tóm tắt một bộ đề (đang làm / điểm cao nhất). */
  function summary(sid, n) {
    /* chưa nhận dữ liệu thì không xét bài đang làm: so dấu vân tay với đề rỗng sẽ xoá nhầm bài */
    if (!ctx || !ctx.docs) return { state: "new" };
    const run = getRun(sid, n);
    if (run && Date.now() < run.end) return { state: "run", left: Math.round((run.end - Date.now()) / 1000) };
    const best = bestFor(sid, n);
    return best ? { state: "done", score: score10(best.ok), tries: histFor(sid, n).length } : { state: "new" };
  }

  /* app.js gọi ngay khi có dữ liệu: trang chủ và trang môn hỏi summary() trước khi mở phòng thi */
  function init(c) {
    ctx = c || {};
  }

  window.THI = { init, render, stop, summary };
})();
