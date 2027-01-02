/* ===========================================================================
   ve-studio.js — BÀN VẼ ĐIỆN DNTEC (spec 005; lõi thao tác viết lại ở v336, spec 006 US7)
   Engine SVG dùng chung cho: sơ đồ điện / mặt bằng / mô phỏng DC / logic / ladder /
   máy tính / bài tập. Thuần JS, offline, không thư viện.
   API cho app.js: window.VE.render(route, viewEl) và window.VE.stop().

   Cách tổ chức:
   - Toạ độ "bản vẽ" (đơn vị) ↔ màn hình (px) qua view {x, y, z}; thu phóng liên tục, giấy không giới hạn.
   - #veWorld chứa bản vẽ, mỗi đối tượng một <g> giữ nguyên; chỉ sửa đúng món thay đổi (không dựng lại cả bản).
   - #veHud vẽ theo px màn hình: tâm ngắm, dấu bắt điểm, số đo, tay nắm, kính lúp khi dùng ngón tay.
   - Mọi pointermove gom về một lần mỗi khung hình (requestAnimationFrame).
   =========================================================================== */
(function () {
  "use strict";
  const K = window.VE_KHO;
  const INFO = {
    "ve-so-do": { mode: "so-do", label: "Sơ đồ điện" },
    "ve-mat-bang": { mode: "mat-bang", label: "Mặt bằng" },
    "ve-mo-phong": { mode: "mo-phong", label: "Mô phỏng DC" },
    "ve-logic": { mode: "logic", label: "Logic số" },
    "ve-ladder": { mode: "ladder", label: "Ladder PLC" },
    "ve-tinh-toan": { mode: "tinh-toan", label: "Máy tính điện" },
    "ve-bai-tap": { mode: "bai-tap", label: "Bài tập tìm lỗi" }
  };
  const SAFE = "Bản vẽ và mô phỏng để học. Khi đấu điện thật: CẮT NGUỒN, kiểm tra bằng bút thử/VOM, treo biển và khoá LOTO; có dây PE và RCCB/RCBO; đo nguội (Ω) khi đã cắt điện, đo nóng dùng thang V~ hoặc ampe kìm.";
  const CALC_DEF = {
    ohm: { v: "12", r: "100" }, color: { a: "nâu", b: "đen", c: "đỏ", d: "vàng ±5%" },
    divider: { vin: "12", r1: "100", r2: "200" }, led: { vcc: "12", vf: "2", i: "20" },
    rc: { r: "10", c: "100" }, parallel: { r1: "100", r2: "100" }
  };
  const PE = "#159947";
  const COLORS = [["#d92d20", "Pha L"], ["#2563eb", "Trung tính N"], [PE, "Tiếp địa PE"], ["#ea580c", "Điều khiển"], ["#1b1d1f", "Đen"]];
  const PENS = ["#1b1d1f", "#b26a00", "#d92d20", "#2563eb", "#159947"];
  const ZMIN = 0.12, ZMAX = 8, G = 10;
  let cur = null, timer = null, clip = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snapG = (v) => Math.round(v / G) * G;
  const r1 = (v) => Math.round(v * 10) / 10;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const noSel = () => ({ syms: [], wires: [], notes: [] });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const khongDau = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

  /* ---------------- bản vẽ: tạo, đọc, chuyển bản cũ, lưu ---------------- */
  const key = (mode) => "whindel_drawing_v2_" + mode;
  function starter(mode) {
    const st = { v: 3, mode, seq: 1, name: "Bản vẽ của tôi", syms: [], wires: [], notes: [], view: { grid: true, snap: true } };
    const add = (id, kind, label, value, x, y, rot) => st.syms.push({ id, kind, label: label || "", value: value == null ? "" : String(value), x, y, rot: rot || 0 });
    const wire = (id, a, ai, b, bi, color) => st.wires.push({ id, a: [a, ai], b: [b, bi], color: color || COLORS[0][0] });
    if (mode === "so-do") {
      add("s1", "mcb", "QF1", "", 150, 130); add("s2", "switch", "S1", "", 280, 220); add("s3", "lamp", "H1", "", 440, 220);
      wire("w1", "s1", 1, "s2", 0); wire("w2", "s2", 1, "s3", 0); st.seq = 4;
    } else if (mode === "mo-phong") {
      add("s1", "dc_source", "Nguồn", "12", 340, 320); add("s2", "dc_switch", "S1", "closed", 220, 160); add("s3", "dc_lamp", "Đèn", "240", 460, 160);
      wire("w1", "s1", 0, "s2", 0); wire("w2", "s2", 1, "s3", 0); wire("w3", "s3", 1, "s1", 1, COLORS[1][0]); st.seq = 4;
    } else if (mode === "logic") {
      add("s1", "in", "A", "1", 150, 110); add("s2", "in", "B", "0", 150, 250); add("s3", "and", "", "", 330, 180); add("s4", "out", "Y", "", 500, 180);
      wire("w1", "s1", 0, "s3", 0, COLORS[4][0]); wire("w2", "s2", 0, "s3", 1, COLORS[4][0]); wire("w3", "s3", 2, "s4", 0, COLORS[4][0]); st.seq = 5;
    } else if (mode === "ladder") {
      add("s1", "l_no", "I0.0", "", 180, 80); add("s2", "l_coil", "Q0.0", "", 560, 80);
      add("s3", "l_no", "Q0.0", "", 180, 140); add("s4", "l_coil", "Q0.0", "", 560, 140); st.seq = 5;
    } else if (mode === "mat-bang") {
      st.scale = 10;
      st.notes.push({ id: "n1", type: "wall", pts: [{ x: 100, y: 100 }, { x: 500, y: 100 }, { x: 500, y: 400 }, { x: 100, y: 400 }], closed: true, t: 11, color: PENS[0] });
      st.notes.push({ id: "n2", type: "text", x: 252, y: 252, text: "Phòng khách", color: PENS[0], size: 18 });
      add("s1", "p_door1", "", "", 200, 378); add("s2", "p_window", "", "", 380, 100); add("s3", "plan_ceiling_lamp", "", "", 300, 190);
      add("s4", "plan_socket_double", "", "", 430, 340); st.seq = 5;
    }
    return st;
  }
  /* Bản v1/v2: ký hiệu sơ đồ có 4 chân giả → đổi sang chân thật gần nhất; giữ nguyên vị trí mọi thứ. */
  function migrate(s, mode) {
    s.notes = Array.isArray(s.notes) ? s.notes : [];
    s.mode = mode; s.seq = s.seq || s.syms.length + 1;
    if ((s.v || 1) < 3) {
      const byId = {}; s.syms.forEach((x) => { byId[x.id] = x; });
      const doi = (e) => {
        const sym = byId[e[0]], t = sym && K.TERMS[sym.kind], o = K.TERMS_CU[e[1]];
        if (!t || !o || sym.kind === "motor3_6" || sym.kind === "ground") return sym && sym.kind === "ground" ? [e[0], 0] : e;
        let bi = 0, bd = 1e9;
        t.forEach((q, i) => { const d = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d < bd) { bd = d; bi = i; } });
        return [e[0], bi];
      };
      s.wires.forEach((w) => { w.a = doi(w.a); w.b = doi(w.b); });
      s.wires = s.wires.filter((w) => !(w.a[0] === w.b[0] && w.a[1] === w.b[1]));
      const v = s.view || {};
      s.view = { grid: v.grid !== false, snap: v.snap !== false };
      s.v = 3;
    }
    s.view = Object.assign({ grid: true, snap: true }, s.view || {});
    if (mode === "mat-bang" && !s.scale) s.scale = 10;
    return s;
  }
  function load(mode) {
    for (const k of mode === "so-do" ? [key(mode), "whindel_drawing_v1"] : [key(mode)]) {
      try {
        const s = JSON.parse(localStorage.getItem(k) || "null");
        if (s && Array.isArray(s.syms) && Array.isArray(s.wires)) {
          s.syms = s.syms.map((x) => Object.assign({}, x, { label: x.label || "", value: x.value == null ? "" : x.value }));
          return migrate(s, mode);
        }
      } catch (_) {}
    }
    return starter(mode);
  }
  /* Lưu trễ 350 ms (không ghi localStorage mỗi khung hình); rời trang/ẩn app thì ghi ngay. */
  let saveJob = null;
  function save() {
    if (!cur || cur.mode === "bai-tap" || cur.mode === "tinh-toan") return;
    if (saveJob) clearTimeout(saveJob.t);
    saveJob = { mode: cur.mode, st: cur.state, t: setTimeout(flush, 350) };
  }
  function flush() {
    if (!saveJob) return;
    clearTimeout(saveJob.t);
    const j = saveJob; saveJob = null;
    try { localStorage.setItem(key(j.mode), JSON.stringify(j.st)); }
    catch (_) { toast("Không lưu được: bộ nhớ trình duyệt đầy hoặc bị chặn"); }
  }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  function newId(p) { return p + (cur.state.seq++) + Date.now().toString(36).slice(-3); }

  /* ---------------- đo lường: mặt bằng tính theo mét (1 ô 10 đơn vị = 100 mm) ---------------- */
  const isPlan = () => cur.mode === "mat-bang";
  const vi = (n, d) => n.toFixed(d).replace(".", ",");
  function fmtLen(u) { return isPlan() ? vi(u * (cur.state.scale || 10) / 1000, 2) + " m" : Math.round(u) + " mm"; }
  function lenValue(u) { return isPlan() ? vi(u * (cur.state.scale || 10) / 1000, 2) : String(r1(u)).replace(".", ","); }
  /* Mặt bằng: gõ 3,6 (mét) hoặc 3600 (mm) đều hiểu. */
  function parseLen(str) {
    const n = parseFloat(String(str).replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) return null;
    if (!isPlan()) return n;
    return (n >= 50 ? n : n * 1000) / (cur.state.scale || 10);
  }
  function fmtPt(p) { return isPlan() ? `${vi(p.x * (cur.state.scale || 10) / 1000, 2)} ; ${vi(p.y * (cur.state.scale || 10) / 1000, 2)} m` : `${Math.round(p.x)} ; ${Math.round(p.y)}`; }
  function angleOf(a, b) { const d = Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / Math.PI; return (Math.round(d * 10) / 10 + 360) % 360; }

  /* ---------------- hình học ký hiệu ---------------- */
  const symById = (id) => cur.idx.get(id);
  const noteById = (id) => cur.state.notes.find((n) => n.id === id);
  const wireById = (id) => cur.state.wires.find((w) => w.id === id);
  function reindex() { cur.idx = new Map(cur.state.syms.map((s) => [s.id, s])); }
  /* Cửa, cửa sổ trên mặt bằng: bề dày lấy theo bức tường đang nằm trên, nét mép trùng nét tường. */
  function dayTuong(s) {
    const mac = (cur.wallMm || 110) / (cur.state.scale || 10); if (s.x == null) return mac;
    const c = toWorld(s, 50, 38 + OPENING[s.kind]), r = ((s.rot || 0) * Math.PI) / 180, u = { x: Math.cos(r), y: Math.sin(r) }; let b = null;
    cur.state.notes.forEach((n) => { if (n.type !== "wall") return; const t = Number(n.t) || 11; segsOf(n).forEach((q) => { const L = dist(q[0], q[1]) || 1, d = proj(c, q[0], q[1]).d; if (d < t / 2 + 3 && Math.abs((q[1].x - q[0].x) * u.y - (q[1].y - q[0].y) * u.x) / L < 0.05 && (!b || d < b.d)) b = { d, t }; }); });
    return b ? b.t : mac;
  }
  function cuaBody(s) {
    const k = K.tiLe(s), y0 = 38 + OPENING[s.kind], h = (dayTuong(s) / 2 - 0.75) / k[1], a = r1((y0 - h) * 10) / 10, b = r1((y0 + h) * 10) / 10;
    const p = (d, w) => `<path d="${d}" fill="none" stroke="#111111" stroke-width="${w}"/>`;
    if (s.kind === "p_window") return p(`M0 ${a}H100M0 ${b}H100`, 1.5) + p(`M0 ${a}V${b}M50 ${a}V${b}M100 ${a}V${b}`, Math.round(1000 / k[0]) / 1000);
    if (s.kind === "p_door1") return p(`M16 ${a}V${b}M84 ${a}V${b}M16 60V-8`, 1.5) + p("M16 -8A68 68 0 0 1 84 60", 0.75);
    return p(`M8 ${a}V${b}M92 ${a}V${b}M8 60V18M92 60V18`, 1.5) + p("M8 18A42 42 0 0 1 50 60M92 18A42 42 0 0 0 50 60", 0.75);
  }
  function bodyOf(s) {
    if (OPENING[s.kind] != null && isPlan()) return cuaBody(s);
    const p = K.ALL[s.kind];
    if (p && p.body) return p.body(s);
    if (p) return K.inner(p.svg);
    return K.inner((window.DIEN_SYMBOLS || {})[s.kind] || "");
  }
  function toWorld(s, lx, ly) {
    const r = ((s.rot || 0) * Math.PI) / 180, k = K.tiLe(s), ox = (lx - 50) * k[0], oy = (ly - 38) * k[1];
    return { x: s.x + ox * Math.cos(r) - oy * Math.sin(r), y: s.y + ox * Math.sin(r) + oy * Math.cos(r) };
  }
  /* Khung bao thật của hình (đo một lần cho mỗi loại): nhãn và đường dây không đè lên nét ký hiệu. */
  const EXT = new Map();
  function extOf(kind, s) {
    const ma = OPENING[kind] != null ? kind + "|" + dayTuong(s) + "|" + K.tiLe(s).join() : kind; let e = EXT.get(ma); if (e) return e;
    const t = K.termsOf(s), xs = t.map((q) => q.x), ys = t.map((q) => q.y); let ok = false;
    if (cur.world && cur.world.isConnected) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.innerHTML = bodyOf(s); cur.world.appendChild(g);
      const b = g.getBBox(); g.remove();
      if (b.width > 1 || b.height > 1) { ok = true; xs.push(b.x, b.x + b.width); ys.push(b.y, b.y + b.height); }
    }
    if (!ok) { xs.push(26, 74); ys.push(14, 62); }
    e = { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
    if (ok) EXT.set(ma, e);
    return e;
  }
  function boxOf(s, pad) {
    const p = pad || 0;
    if (s.kind === "jct") return { x1: s.x - 4 - p, y1: s.y - 4 - p, x2: s.x + 4 + p, y2: s.y + 4 + p };
    const e = extOf(s.kind, s), c = [[e.x1, e.y1], [e.x2, e.y1], [e.x2, e.y2], [e.x1, e.y2]].map((q) => toWorld(s, q[0], q[1]));
    return { x1: Math.min(...c.map((q) => q.x)) - p, y1: Math.min(...c.map((q) => q.y)) - p, x2: Math.max(...c.map((q) => q.x)) + p, y2: Math.max(...c.map((q) => q.y)) + p };
  }

  /* ---------------- đi dây góc vuông: chọn đường ngắn, ít gấp, tránh đè linh kiện và dây khác ---------------- */
  function clean(pts) {
    const o = [];
    pts.forEach((p) => {
      const l = o[o.length - 1];
      if (l && Math.abs(l.x - p.x) < 0.5 && Math.abs(l.y - p.y) < 0.5) return;
      const k = o[o.length - 2];
      if (k && ((Math.abs(k.x - l.x) < 0.5 && Math.abs(l.x - p.x) < 0.5) || (Math.abs(k.y - l.y) < 0.5 && Math.abs(l.y - p.y) < 0.5))) o.pop();
      o.push({ x: r1(p.x), y: r1(p.y) });
    });
    return o;
  }
  function segHitsBox(a, b, q) {
    return Math.max(a.x, b.x) > q.x1 && Math.min(a.x, b.x) < q.x2 && Math.max(a.y, b.y) > q.y1 && Math.min(a.y, b.y) < q.y2;
  }
  function autoRoute(a, b, wid) {
    const S = Math.min(12, Math.max(2, dist(a, b) / 2.4));
    const ea = { x: a.x + a.dx * S, y: a.y + a.dy * S }, eb = { x: b.x + b.dx * S, y: b.y + b.dy * S };
    const cand = [], put = (...m) => cand.push([a, ea].concat(m, [eb, b]));
    if (Math.abs(ea.x - eb.x) < 0.5 || Math.abs(ea.y - eb.y) < 0.5) put();
    put({ x: eb.x, y: ea.y }); put({ x: ea.x, y: eb.y });
    const near = cur.boxes.filter((q) => q.id === a.id || q.id === b.id);
    const xs = [Math.round((ea.x + eb.x) / 2)], ys = [Math.round((ea.y + eb.y) / 2)];
    if (near.length) {
      xs.push(Math.min(...near.map((q) => q.x1)) - 16, Math.max(...near.map((q) => q.x2)) + 16);
      ys.push(Math.min(...near.map((q) => q.y1)) - 16, Math.max(...near.map((q) => q.y2)) + 16);
    }
    xs.forEach((x) => put({ x, y: ea.y }, { x, y: eb.y }));
    ys.forEach((y) => put({ x: ea.x, y }, { x: eb.x, y }));
    const scored = cand.map((p) => {
      let c = 0, last = null;
      for (let i = 1; i < p.length; i++) {
        const dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y, L = Math.abs(dx) + Math.abs(dy);
        if (L < 0.5) continue;
        c += L;
        const d = [Math.sign(r1(dx)), Math.sign(r1(dy))];
        if (last) { if (d[0] === -last[0] && d[1] === -last[1]) c += 300; else if (d[0] !== last[0] || d[1] !== last[1]) c += 18; }
        last = d;
        for (const q of cur.boxes) if (segHitsBox(p[i - 1], p[i], q)) c += 260;
      }
      return { p: clean(p), c };
    }).sort((x, y) => x.c - y.c).slice(0, 4);
    scored.forEach((o) => { o.c += overlapCost(o.p, wid); });
    scored.sort((x, y) => x.c - y.c);
    return scored[0].p;
  }
  function overlapCost(p, wid) {
    let c = 0;
    cur.wp.forEach((q, id) => {
      if (id === wid) return;
      for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) {
        const a = p[i - 1], b = p[i], m = q[j - 1], n = q[j];
        if (Math.abs(a.x - b.x) < 0.5 && Math.abs(m.x - n.x) < 0.5 && Math.abs(a.x - m.x) < 3) {
          const o = Math.min(Math.max(a.y, b.y), Math.max(m.y, n.y)) - Math.max(Math.min(a.y, b.y), Math.min(m.y, n.y)); if (o > 14) c += 40 + o;
        } else if (Math.abs(a.y - b.y) < 0.5 && Math.abs(m.y - n.y) < 0.5 && Math.abs(a.y - m.y) < 3) {
          const o = Math.min(Math.max(a.x, b.x), Math.max(m.x, n.x)) - Math.max(Math.min(a.x, b.x), Math.min(m.x, n.x)); if (o > 14) c += 40 + o;
        }
      }
    });
    return c;
  }
  /* Dây có điểm gấp do người vẽ đặt: đi qua đúng các điểm đó, chỗ lệch thì thêm góc vuông. */
  function bentRoute(a, mid, b) {
    const out = [a];
    let hor = a.dx !== 0 ? true : a.dy !== 0 ? false : null;
    mid.concat([b]).forEach((p, i, arr) => {
      const l = out[out.length - 1], dx = Math.abs(p.x - l.x), dy = Math.abs(p.y - l.y);
      if (dx > 0.5 && dy > 0.5) {
        let h = hor == null ? dx >= dy : hor;
        if (i === arr.length - 1 && b.dx !== undefined && (b.dx || b.dy) && i > 0) h = b.dy !== 0; // vào chân theo hướng chân
        out.push(h ? { x: p.x, y: l.y } : { x: l.x, y: p.y });
        hor = !h;
      } else hor = dx > dy ? false : true;
      out.push(p);
    });
    return clean(out);
  }
  function endOf(e) { const s = symById(e[0]); if (!s) return null; const p = K.termPos(s, e[1]); p.id = e[0]; return p; }
  function wirePts(w) {
    const a = endOf(w.a), b = endOf(w.b);
    if (!a || !b) return null;
    return w.pts && w.pts.length ? bentRoute(a, w.pts, b) : autoRoute(a, b, w.id);
  }
  const pathD = (pts) => "M" + pts.map((p) => r1(p.x) + " " + r1(p.y)).join("L");
  function refreshBoxes() {
    cur.boxes = isPlan() ? [] : cur.state.syms.filter((s) => s.kind !== "jct").map((s) => Object.assign(boxOf(s, -3), { id: s.id }));
  }

  /* ---------------- khung nhìn ---------------- */
  const V = () => cur.state.view;
  const w2s = (p) => ({ x: (p.x - V().x) * V().z, y: (p.y - V().y) * V().z });
  const s2w = (x, y) => ({ x: x / V().z + V().x, y: y / V().z + V().y });
  function measure() { const r = cur.svg.getBoundingClientRect(); cur.rect = r; return r; }
  const local = (e) => ({ x: e.clientX - cur.rect.left, y: e.clientY - cur.rect.top });
  /* ---------------- nền bản vẽ: áp cho mọi chế độ vẽ, nhớ trên máy; ảnh tải về luôn nền trắng để in ---------------- */
  const NEN = [["trang", "Trắng"], ["nga", "Giấy ngà"], ["xanh", "Xanh bản vẽ"], ["den", "Đen"]], LUOI = [["vuong", "Ô vuông"], ["cham", "Chấm"], ["tat", "Tắt"]], KEY_NEN = "whindel_ve_nen";
  function docNen() { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY_NEN)) || {}; } catch (_) {} return { n: NEN.some((x) => x[0] === o.n) ? o.n : "trang", l: o.l === "cham" ? "cham" : "vuong" }; }
  function apNen() {
    const o = docNen(), a = cur && cur.app; if (!a) return; a.setAttribute("data-nen", o.n); a.setAttribute("data-luoi", o.l);
    const l = V().grid ? o.l : "tat"; a.querySelectorAll("#veNen button").forEach((b) => { const g = b.getAttribute("data-luoi-c"); b.setAttribute("aria-pressed", g ? g === l : b.getAttribute("data-nen-c") === o.n); });
  }
  function doiNen(m) { try { localStorage.setItem(KEY_NEN, JSON.stringify(Object.assign(docNen(), m))); } catch (_) {} apNen(); }
  const nenHtml = () => `<div class="ve-menu ve-nen" id="veNen" role="group" aria-label="Nền bản vẽ" hidden><p class="ve-ph">Nền bản vẽ</p><div class="ve-nen-g">${NEN.map(([k, t]) => `<button type="button" data-nen-c="${k}" aria-pressed="false"><span class="ve-nen-m" data-m="${k}" aria-hidden="true"><i></i></span>${t}</button>`).join("")}</div><p class="ve-ph">Lưới</p><div class="ve-nen-l">${LUOI.map(([k, t]) => `<button type="button" data-luoi-c="${k}" aria-pressed="false">${t}</button>`).join("")}</div><p class="ve-mini">Ảnh PNG, SVG tải về luôn nền trắng để dễ in.</p></div>`;
  function applyView() {
    const v = V(), z = v.z;
    cur.world.setAttribute("transform", `matrix(${z} 0 0 ${z} ${-v.x * z} ${-v.y * z})`);
    if (cur.lz !== z) { cur.lz = z; cur.svg.style.setProperty("--vz", r1(z * 10) / 10); }
    if (v.grid) {
      const step = z >= 1.7 ? 10 : z >= 0.75 ? 20 : z >= 0.3 ? 100 : 500, s = step * z, S = (step >= 100 ? step * 5 : 100) * z;
      const set = (id, size) => { const g = cur.svg.querySelector(id); g.setAttribute("width", size); g.setAttribute("height", size); g.setAttribute("patternTransform", `translate(${(-v.x * z) % size} ${(-v.y * z) % size})`); g.firstChild.setAttribute("d", `M${size} 0H0V${size}`); };
      set("#veGridMinor", s); set("#veGridMajor", S);
    }
    cur.svg.classList.toggle("no-grid", !v.grid);
    if (cur.zoomLb) cur.zoomLb.textContent = Math.round(z * 100) + "%";
    placeCtx();
  }
  function zoomAt(f, sx, sy) {
    const v = V(), z2 = clamp(v.z * f, ZMIN, ZMAX), w = s2w(sx, sy);
    v.z = z2; v.x = w.x - sx / z2; v.y = w.y - sy / z2;
    applyView(); hud(); save();
  }
  function contentBox() {
    const b = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 };
    const g = (x, y) => { b.x1 = Math.min(b.x1, x); b.y1 = Math.min(b.y1, y); b.x2 = Math.max(b.x2, x); b.y2 = Math.max(b.y2, y); };
    cur.state.syms.forEach((s) => { const q = boxOf(s, 14); g(q.x1, q.y1); g(q.x2, q.y2); });
    cur.wp.forEach((p) => p.forEach((q) => g(q.x, q.y)));
    cur.state.notes.forEach((n) => { const q = noteBox(n); g(q.x1, q.y1); g(q.x2, q.y2); });
    if (cur.simMode === "ladder") { g(60, 40); g(740, 160); }
    return b.x1 > b.x2 ? { x1: 0, y1: 0, x2: 600, y2: 400, empty: true } : b;
  }
  function fit(quiet) {
    const r = measure(), b = contentBox(), pad = Math.min(48, r.width * 0.07);
    const z = clamp(Math.min((r.width - pad * 2) / Math.max(60, b.x2 - b.x1), (r.height - pad * 2) / Math.max(60, b.y2 - b.y1)), ZMIN, 1.4);
    V().z = z; V().x = (b.x1 + b.x2) / 2 - r.width / 2 / z; V().y = (b.y1 + b.y2) / 2 - r.height / 2 / z;
    applyView(); hud(); if (!quiet) save();
  }

  /* ---------------- hình học nét vẽ (chọn, bắt điểm, khung bao) ---------------- */
  const ptsOf = (n) => n.type === "rect" || n.type === "ellipse" ? [{ x: n.x, y: n.y }, { x: n.x2, y: n.y }, { x: n.x2, y: n.y2 }, { x: n.x, y: n.y2 }]
    : n.pts ? n.pts : n.type === "angle" ? [{ x: n.x2, y: n.y2 }, { x: n.x, y: n.y }, { x: n.x3, y: n.y3 }] : n.type === "text" ? [{ x: n.x, y: n.y }] : [{ x: n.x, y: n.y }, { x: n.x2, y: n.y2 }];
  function segsOf(n) {
    if (n.type === "ellipse" || n.type === "text" || n.type === "dim" || n.type === "pen") return [];
    const p = ptsOf(n), o = [];
    for (let i = 1; i < p.length; i++) o.push([p[i - 1], p[i]]);
    if ((n.type === "rect" || n.closed) && p.length > 2) o.push([p[p.length - 1], p[0]]);
    return o;
  }
  function noteBox(n) {
    let p = ptsOf(n);
    if (n.type === "text") { const s = n.size || 16; p = [{ x: n.x, y: n.y - s }, { x: n.x + Math.max(10, String(n.text || "").length * s * 0.56), y: n.y + s * 0.3 }]; }
    if (n.type === "dim") { const q = dimGeo(n); p = p.concat([q.a, q.b]); }
    const t = n.type === "wall" ? (n.t || 11) / 2 : 1;
    return { x1: Math.min(...p.map((q) => q.x)) - t, y1: Math.min(...p.map((q) => q.y)) - t, x2: Math.max(...p.map((q) => q.x)) + t, y2: Math.max(...p.map((q) => q.y)) + t };
  }
  function dimGeo(n) {
    const L = Math.hypot(n.x2 - n.x, n.y2 - n.y) || 1, u = { x: (n.x2 - n.x) / L, y: (n.y2 - n.y) / L }, o = n.off || 0;
    const k = { x: u.y * o, y: -u.x * o };
    return { L, u, a: { x: n.x + k.x, y: n.y + k.y }, b: { x: n.x2 + k.x, y: n.y2 + k.y }, s: Math.sign(o) };
  }
  function areaOf(p) { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; }); return Math.abs(s) / 2; }
  const fmtArea = (u2) => vi(u2 * Math.pow((cur.state.scale || 10) / 1000, 2), 2) + " m²";
  function proj(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / L, 0, 1);
    const q = { x: a.x + dx * t, y: a.y + dy * t }; return { x: q.x, y: q.y, t, d: dist(p, q) };
  }
  function cross(a, b, c, d) {
    const x1 = b.x - a.x, y1 = b.y - a.y, x2 = d.x - c.x, y2 = d.y - c.y, D = x1 * y2 - y1 * x2;
    if (Math.abs(D) < 1e-6) return null;
    const t = ((c.x - a.x) * y2 - (c.y - a.y) * x2) / D, u = ((c.x - a.x) * y1 - (c.y - a.y) * x1) / D;
    return t < -0.001 || t > 1.001 || u < -0.001 || u > 1.001 ? null : { x: a.x + t * x1, y: a.y + t * y1 };
  }

  /* ---------------- BẮT ĐIỂM: chân linh kiện → đầu mút/trung điểm/tâm/giao điểm → trên nét → lưới ---------------- */
  const SNAP_TEN = { pin: "Chân", end: "Đầu mút", mid: "Trung điểm", cen: "Tâm", int: "Giao điểm", near: "Trên nét", wire: "Trên dây", grid: "Lưới", free: "" };
  function nearPin(p, tol, skip) {
    let best = null;
    if (cur.simMode === "ladder") return null;
    cur.state.syms.forEach((s) => {
      if (Math.abs(s.x - p.x) > 60 + tol || Math.abs(s.y - p.y) > 60 + tol) return;
      K.termsOf(s).forEach((t, i) => {
        if (skip && skip.id === s.id && skip.idx === i) return;
        const q = K.termPos(s, i), d = dist(p, q);
        if (d <= tol && (!best || d < best.d)) best = { x: q.x, y: q.y, k: "pin", d, id: s.id, idx: i, name: (s.label || "") + (q.name && s.kind !== "jct" ? (s.label ? ":" : "") + q.name : "") };
      });
    });
    return best;
  }
  function nearWire(p, tol) {
    let best = null;
    cur.wp.forEach((q, id) => { for (let i = 1; i < q.length; i++) { const r = proj(p, q[i - 1], q[i]); if (r.d <= tol && (!best || r.d < best.d)) best = { x: r1(r.x), y: r1(r.y), k: "wire", d: r.d, id, seg: i }; } });
    return best;
  }
  function snap(p, o) {
    o = o || {};
    const z = V().z, tol = (o.touch ? 16 : 11) / z, on = V().snap && !o.off;
    const from = o.from, vuong = from && (cur.ortho || o.ortho);
    if (o.pins !== false && on) {
      const q = nearPin(p, tol, o.skip); if (q) return q;
      if (o.wire) {
        const w = nearWire(p, tol * 0.8);
        if (w) { // bám theo lưới dọc dây cho điểm rẽ nằm ngay ngắn
          const s = cur.wp.get(w.id), a = s[w.seg - 1], b = s[w.seg];
          if (Math.abs(a.y - b.y) < 0.5) w.x = clamp(snapG(w.x), Math.min(a.x, b.x), Math.max(a.x, b.x)); else if (Math.abs(a.x - b.x) < 0.5) w.y = clamp(snapG(w.y), Math.min(a.y, b.y), Math.max(a.y, b.y));
          return w;
        }
      }
    }
    if (on && !o.wire && o.objects !== false) {
      let best = null; const near = [];
      const thu = (x, y, k, f) => { const d = Math.hypot(x - p.x, y - p.y); if (d <= tol && (!best || d * f < best.w)) best = { x, y, k, w: d * f }; };
      (o.extra || []).forEach((q) => thu(q.x, q.y, "end", 0.8));
      cur.state.notes.forEach((n) => {
        if (n.id === o.skipNote) return;
        const b = noteBox(n); if (p.x < b.x1 - tol || p.x > b.x2 + tol || p.y < b.y1 - tol || p.y > b.y2 + tol) return;
        if (n.type === "ellipse") { const cx = (n.x + n.x2) / 2, cy = (n.y + n.y2) / 2; thu(cx, cy, "cen", 1); thu(n.x, cy, "end", 1); thu(n.x2, cy, "end", 1); thu(cx, n.y, "end", 1); thu(cx, n.y2, "end", 1); return; }
        if (n.type === "text" || n.type === "angle") return;
        const q = ptsOf(n); (n.type === "pen" ? [q[0], q[q.length - 1]] : q).forEach((t) => thu(t.x, t.y, "end", 1));
        segsOf(n).forEach((s) => { thu((s[0].x + s[1].x) / 2, (s[0].y + s[1].y) / 2, "mid", 1.25); if (proj(p, s[0], s[1]).d <= tol) near.push(s); });
        if (n.type === "rect") thu((n.x + n.x2) / 2, (n.y + n.y2) / 2, "cen", 1.25);
      });
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) { const c = cross(near[i][0], near[i][1], near[j][0], near[j][1]); if (c) thu(c.x, c.y, "int", 1.05); }
      if (best && !vuong) return best;
      if (best && vuong && (Math.abs(best.x - from.x) < 0.5 || Math.abs(best.y - from.y) < 0.5)) return best;
      if (!vuong && near.length) { const s = near[0], q = proj(p, s[0], s[1]); if (q.d < tol * 0.45) return { x: r1(q.x), y: r1(q.y), k: "near" }; }
    }
    let x = p.x, y = p.y;
    if (vuong) { if (Math.abs(x - from.x) >= Math.abs(y - from.y)) y = from.y; else x = from.x; }
    if (!on) return { x: r1(x), y: r1(y), k: "free" };
    return { x: vuong && x === from.x ? x : snapG(x), y: vuong && y === from.y ? y : snapG(y), k: "grid" };
  }

  /* Cửa, cửa sổ tự áp vào tường: xoay theo tường, cánh mở về phía con trỏ. */
  const OPENING = { p_door1: 22, p_door2: 22, p_window: 0 };
  /* Khoảng tường trống quanh vị trí t trên đoạn a→b: trừ góc tường, vách ngang chạm vào và cửa khác. */
  function khoangTrong(b, t, bo, toiThieu) {
    const [a, e] = b.s, L = dist(a, e), u = { x: (e.x - a.x) / L, y: (e.y - a.y) / L }, chan = [];
    const doc = (q) => ({ t: (q.x - a.x) * u.x + (q.y - a.y) * u.y, d: (q.x - a.x) * -u.y + (q.y - a.y) * u.x }), day = (Number(b.n.t) || 2) / 2;
    cur.state.notes.forEach((n) => { if (n.type !== "wall" && n !== b.n) return; const w = (Number(n.t) || 2) / 2; segsOf(n).forEach((s) => {
      if (n === b.n && dist(s[0], a) < 0.1 && dist(s[1], e) < 0.1) return;
      const c = doc(s[0]), f = doc(s[1]), M = dist(s[0], s[1]) || 1, sin = Math.abs(f.d - c.d) / M; if (sin < 0.3) return; // song song thì không chắn
      if (Math.min(c.d, f.d) > day + 1 || Math.max(c.d, f.d) < -day - 1) return;
      const m = c.t + (f.t - c.t) * clamp(-c.d / (f.d - c.d), 0, 1); if (m > -w - 1 && m < L + w + 1) chan.push([m - w / sin, m + w / sin]);
    }); });
    cur.state.syms.forEach((s) => { if (s.id === bo || OPENING[s.kind] == null) return; const c = doc(toWorld(s, 50, 38 + OPENING[s.kind])), r = (s.rot || 0) * Math.PI / 180; if (Math.abs(c.d) > day + 1 || Math.abs(Math.cos(r) * u.y - Math.sin(r) * u.x) > 0.05) return; const h = OPEN_RECT[s.kind][2] * (s.k || 1) / 2; chan.push([c.t - h, c.t + h]); });
    chan.sort((x, y) => x[0] - y[0]); const ho = []; let lo = 0; chan.forEach(([x, y]) => { if (x > lo) ho.push([lo, Math.min(x, L)]); lo = Math.max(lo, y); }); if (lo < L) ho.push([lo, L]);
    const du = ho.filter((h) => h[1] - h[0] >= toiThieu), xa = (h) => (t < h[0] ? h[0] - t : t > h[1] ? t - h[1] : 0);
    return du.sort((x, y) => xa(x) - xa(y))[0] || [0, L];
  }
  function wallSnap(kind, p, k, bo, giu) {
    if (OPENING[kind] == null) return null;
    let best = null;
    cur.state.notes.forEach((n) => { if (/^(wall|rect|line|poly)$/.test(n.type)) segsOf(n).forEach((s) => { if (dist(s[0], s[1]) < 1) return; const q = proj(p, s[0], s[1]); if (q.d < 46 && (!best || q.d < best.q.d)) best = { q, s, n }; }); });
    if (!best) return null;
    const a = best.s[0], b = best.s[1], L = dist(a, b), u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
    let t = best.q.t * L; const h = khoangTrong(best, t, bo, OPEN_RECT[kind][2] * CO_MIN), rong = OPEN_RECT[kind][2], co = Math.max(CO_MIN, Math.min(k || 1, Math.floor((h[1] - h[0]) / rong * 100) / 100)), nua = rong * co / 2;
    if (V().snap && !giu) t = snapG(t); t = h[1] - h[0] < nua * 2 ? (h[0] + h[1]) / 2 : clamp(t, h[0] + nua, h[1] - nua);
    const c = { x: a.x + u.x * t, y: a.y + u.y * t };
    let rot = Math.atan2(u.y, u.x) * 180 / Math.PI;
    const up = { x: u.y, y: -u.x }; // hướng "lên" của ký hiệu khi xoay theo tường
    let dir = up;
    if ((p.x - c.x) * up.x + (p.y - c.y) * up.y < 0) { rot += 180; dir = { x: -up.x, y: -up.y }; }
    return { x: r1(c.x + dir.x * OPENING[kind] * co), y: r1(c.y + dir.y * OPENING[kind] * co), rot: (Math.round(rot * 10) / 10 + 360) % 360, k: "wall", co };
  }
  /* Vị trí, cỡ vừa khít của một cửa đang nằm trên tường (null nếu không nằm trên tường) */
  function khitTuong(s, k) {
    if (!isPlan() || OPENING[s.kind] == null) return null;
    const c = toWorld(s, 50, 38 + OPENING[s.kind]); if (!cur.state.notes.some((n) => n.type === "wall" && segsOf(n).some((q) => proj(c, q[0], q[1]).d < (Number(n.t) || 11) / 2 + 3))) return null;
    const o = toWorld(s, 50, 37 + OPENING[s.kind]), l = dist(o, c) || 1; // nhích 1 đơn vị về phía cánh để giữ chiều mở
    return wallSnap(s.kind, { x: c.x + (o.x - c.x) / l, y: c.y + (o.y - c.y) / l }, k, s.id, true);
  }

  /* ---------------- tường: vẽ chung một lớp để các bức chạm nhau nối liền ---------------- */
  /* Mỗi đầu tường hở: chạm bức khác thì ăn vào tới tim bức đó, trùng đầu thì vuông góc, tự do thì có nét bịt. */
  function dTuong(n, ds) {
    const t = Number(n.t) || 11, P = ptsOf(n); if (n.closed && P.length > 2) { const d = pathD(P) + "Z"; return [d, d]; }
    const O = P.map((q) => ({ x: q.x, y: q.y })), I = P.map((q) => ({ x: q.x, y: q.y }));
    [[0, 1], [P.length - 1, P.length - 2]].forEach(([i, j]) => {
      const e = P[i], L = dist(P[j], e) || 1, u = { x: (e.x - P[j].x) / L, y: (e.y - P[j].y) / L }; let o = 0, v = -1.5, b = null;
      ds.forEach((m) => { const h = (Number(m.t) || 11) / 2; segsOf(m).forEach((s, si) => {
        if (m === n && (i === 0 ? si === 0 : si === P.length - 2)) return;
        const q = proj(e, s[0], s[1]); if (q.d > h + 0.6 || (b && b.d <= q.d)) return;
        const M = dist(s[0], s[1]) || 1, sin = Math.abs(((s[1].x - s[0].x) * u.y - (s[1].y - s[0].y) * u.x) / M), dau = !m.closed && (dist(e, ptsOf(m)[0]) < 1.5 || dist(e, ptsOf(m)[ptsOf(m).length - 1]) < 1.5);
        b = { d: q.d, h, sin, dau, toi: (q.x - e.x) * u.x + (q.y - e.y) * u.y };
      }); });
      if (b) { if (b.sin < 0.3) v = 0; else if (b.dau) { o = b.h; v = b.h - 1.5; } else v = b.toi; }
      O[i] = { x: r1(e.x + u.x * o), y: r1(e.y + u.y * o) }; I[i] = { x: r1((e.x + u.x * v) * 10) / 10, y: r1((e.y + u.y * v) * 10) / 10 };
    });
    return [pathD(O), pathD(I)];
  }
  /* Số diện tích: tìm chỗ trống trong phòng, không đè tường, cửa, phòng con hay số khác. Phòng quá nhỏ thì thôi, vẫn xem được ở Thuộc tính. */
  function chuPhong(ds) {
    const f = clamp(11 / (V().z || 1), 12, 30) / 12, kin = ds.filter((n) => n.closed && n.pts.length > 2).map((n) => ({ n, S: areaOf(n.pts) })).sort((a, b) => a.S - b.S), tuong = ds.flatMap((n) => segsOf(n).map((s) => ({ s, t: (Number(n.t) || 11) / 2 }))), da = [];
    const trong = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > q.y) !== (P[j].y > q.y) && q.x < (P[j].x - P[i].x) * (q.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; };
    const cham = (q, a, b) => { let lo = 0, hi = 1; const d = [b.x - a.x, b.y - a.y], g = [[q.x1 - a.x, q.x2 - a.x], [q.y1 - a.y, q.y2 - a.y]]; for (let i = 0; i < 2; i++) { if (Math.abs(d[i]) < 1e-6) { if (g[i][0] > 0 || g[i][1] < 0) return false; continue; } let m = g[i][0] / d[i], M = g[i][1] / d[i]; if (m > M) [m, M] = [M, m]; lo = Math.max(lo, m); hi = Math.min(hi, M); if (lo > hi) return false; } return true; };
    const mon = cur.state.syms.filter((s) => s.kind !== "jct").map((s) => boxOf(s));
    return kin.map(({ n, S }, stt) => {
      const chu = fmtArea(S), w = (chu.length * 3.3 + 3) * f, h = 7 * f, P = n.pts, xs = P.map((q) => q.x), ys = P.map((q) => q.y), x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
      const g = { x: xs.reduce((a, b) => a + b, 0) / P.length, y: ys.reduce((a, b) => a + b, 0) / P.length }, con = kin.slice(0, stt).filter((m) => m.n.pts.every((q) => trong(q, P) || segsOf(n).some((s) => proj(q, s[0], s[1]).d < 1))), ung = [g];
      for (let i = 1; i < 20; i++) for (let j = 1; j < 14; j++) ung.push({ x: x1 + (x2 - x1) * i / 20, y: y1 + (y2 - y1) * j / 14 });
      let b = null;
      for (const tranh of [mon, []]) {
        ung.forEach((q) => {
          const d = dist(q, g); if ((b && d >= b.d) || !trong(q, P) || con.some((m) => trong(q, m.n.pts))) return;
          const o = { x1: q.x - w, x2: q.x + w, y1: q.y - h, y2: q.y + h }, de = (m) => m.x1 < o.x2 && m.x2 > o.x1 && m.y1 < o.y2 && m.y2 > o.y1; if (tranh.some(de) || da.some(de)) return;
          if (tuong.some((k) => cham({ x1: o.x1 - k.t, x2: o.x2 + k.t, y1: o.y1 - k.t, y2: o.y2 + k.t }, k.s[0], k.s[1]))) return; b = { q, d, o };
        });
        if (b) break;
      }
      if (!b) return ""; da.push(b.o);
      return `<text class="ve-area" x="${r1(b.q.x)}" y="${r1(b.q.y + 4 * f)}" text-anchor="middle">${chu}</text>`;
    }).join("");
  }
  function veTuong() {
    if (!cur.gTuong) return; const ds = cur.state.notes.filter((n) => n.type === "wall"), d = ds.map((n) => dTuong(n, ds));
    fill(cur.gTuong, ds.map((n, i) => `<path class="ve-wall-o" d="${d[i][0]}" stroke="${esc(n.color || PENS[1])}" stroke-width="${Number(n.t) || 11}"/>`).join("") + ds.map((n, i) => `<path class="ve-wall-i" d="${d[i][1]}" stroke-width="${Math.max(1, (Number(n.t) || 11) - 3)}"/>`).join(""));
    fill(cur.gChu, isPlan() ? chuPhong(ds) : "");
  }
  /* Thả linh kiện 2 chân lên dây: tự xoay theo dây, chèn vào giữa (cắt dây thành hai). */
  function spliceAt(kind, p, co) {
    const t = K.termsOf({ kind });
    if (t.length !== 2 || t[0].dx !== -t[1].dx || t[0].dy !== -t[1].dy || cur.simMode === "logic" || cur.simMode === "ladder") return null;
    const w = nearWire(p, 14 / V().z); if (!w) return null;
    const q = cur.wp.get(w.id), a = q[w.seg - 1], b = q[w.seg], hor = Math.abs(a.y - b.y) < 0.5;
    const need = Math.abs(t[0].x - t[1].x) + Math.abs(t[0].y - t[1].y), L = dist(a, b);
    co = vuaDoan(need, L, co); if (!co) return null;
    const rot = hor === (t[0].dx !== 0) ? 0 : 90;
    const s = { kind, k: co, x: hor ? snapG(p.x) : a.x, y: hor ? a.y : snapG(p.y), rot };
    const e0 = K.termPos(s, 0);
    if (hor) s.y += a.y - e0.y; else s.x += a.x - e0.x;
    const ax = hor ? "x" : "y", lo = Math.min(a[ax], b[ax]) + 2, hi = Math.max(a[ax], b[ax]) - 2;
    const e = [K.termPos(s, 0)[ax], K.termPos(s, 1)[ax]], mn = Math.min(...e), mx = Math.max(...e);
    if (mn < lo) s[ax] += lo - mn; else if (mx > hi) s[ax] -= mx - hi;
    const dau = Math.sign(b[ax] - a[ax]), first = (K.termPos(s, 1)[ax] - K.termPos(s, 0)[ax]) * dau > 0 ? 0 : 1;
    return { x: r1(s.x), y: r1(s.y), rot, k: "splice", co, wire: w.id, seg: w.seg, first };
  }
  /* Đoạn dây hay nét ngắn hơn ký hiệu thì thu ký hiệu lại, chừa mỗi bên một đoạn dây ngắn. */
  function vuaDoan(need, L, co) {
    if (L >= need * co + 6) return co;
    const k = Math.floor(Math.min(L * 0.7, L - 8) / need * 20 + 0.01) / 20; return k >= CO_MIN ? k : 0;
  }
  /* Thả lên nét kẻ tay (nét thẳng, gấp khúc, hộp) nằm ngang hoặc dọc: nằm khít trên nét, nét được cắt ở hai chân. */
  function netAt(kind, p, co) {
    const t = K.termsOf({ kind });
    if (cur.mode !== "so-do" || t.length !== 2 || t[0].dx !== -t[1].dx || t[0].dy !== -t[1].dy) return null;
    const tol = 14 / V().z; let g = null;
    cur.state.notes.forEach((n) => { if (/^(line|poly|rect)$/.test(n.type)) segsOf(n).forEach((q, i) => {
      const hor = Math.abs(q[0].y - q[1].y) < 0.5; if (!hor && Math.abs(q[0].x - q[1].x) >= 0.5) return;
      const r = proj(p, q[0], q[1]); if (r.d <= tol && (!g || r.d < g.d)) g = { d: r.d, n, i, a: q[0], b: q[1], hor }; }); });
    if (!g) return null;
    const need = Math.abs(t[0].x - t[1].x) + Math.abs(t[0].y - t[1].y), L = dist(g.a, g.b); co = vuaDoan(need, L, co); if (!co) return null;
    const ax = g.hor ? "x" : "y", ng = g.hor ? "y" : "x", rot = g.hor === (t[0].dx !== 0) ? 0 : 90, s = { kind, k: co, rot, x: snapG(p.x), y: snapG(p.y) };
    s[ng] += g.a[ng] - K.termPos(s, 0)[ng];
    const e = [K.termPos(s, 0)[ax], K.termPos(s, 1)[ax]], lo = Math.min(g.a[ax], g.b[ax]) + 2, hi = Math.max(g.a[ax], g.b[ax]) - 2;
    if (Math.min(...e) < lo) s[ax] += lo - Math.min(...e); else if (Math.max(...e) > hi) s[ax] -= Math.max(...e) - hi;
    return { x: r1(s.x), y: r1(s.y), rot, k: "net", co, note: g.n.id, seg: g.i };
  }
  function catNet(id, seg, s) {
    const n = noteById(id); if (!n) return;
    const P = ptsOf(n).map((q) => ({ x: q.x, y: q.y })), kin = n.type === "rect" || n.closed, a = P[seg], b = P[(seg + 1) % P.length];
    const c = [K.termPos(s, 0), K.termPos(s, 1)].map((q) => ({ x: r1(q.x), y: r1(q.y) })); if (dist(a, c[0]) > dist(a, c[1])) c.reverse();
    const phan = kin ? [[c[1]].concat(P.slice(seg + 1), P.slice(0, seg + 1), [c[0]])] : [P.slice(0, seg + 1).concat([c[0]]), [c[1], b].concat(P.slice(seg + 2))];
    const moi = phan.map(clean).filter((q) => q.length > 1).map((q) => {
      const o = { id: newId("n"), color: n.color, width: n.width };
      return q.length === 2 ? Object.assign(o, { type: "line", x: q[0].x, y: q[0].y, x2: q[1].x, y2: q[1].y }) : Object.assign(o, { type: "poly", x: 0, y: 0, pts: q, closed: false });
    });
    cur.state.notes = cur.state.notes.flatMap((x) => (x.id === id ? moi : [x]));
  }

  /* ---------------- VẼ: mỗi đối tượng một <g>, chỉ sửa món thay đổi ---------------- */
  const NS = "http://www.w3.org/2000/svg";
  const OPEN_RECT = { p_door1: [16, 54, 68, 12], p_door2: [8, 54, 84, 12], p_window: [0, 31, 100, 14] };
  const isLed = (s) => s.kind === "dc_led";
  const num = (v) => String(v).replace(".", ",");
  const fV = (v) => (Math.abs(v) < 1e-3 ? "0 V" : num(K.fmt(v, "V", 2)));
  const fA = (v) => (Math.abs(v) < 1e-5 ? "0 A" : Math.abs(v) < 1 ? num(r1(v * 1000)) + " mA" : num(K.fmt(v, "A", 2)));
  /* Ô trống che nét tường; đồng thời là vùng bấm, vì lỗ cửa thuộc về cửa chứ không thuộc bức tường bên dưới. */
  function lo(s, o) {
    const ky = K.tiLe(s)[1], h = (dayTuong(s) / 2 + 0.8) / ky, q = `x="${o[0]}" y="${r1((38 + OPENING[s.kind] - h) * 10) / 10}" width="${o[2]}" height="${r1(h * 20) / 10}"`;
    return `<rect class="ve-opening" ${q}/><rect class="ve-cua-hit" ${q}/>`;
  }
  function localBox(s) { const e = extOf(s.kind, s); return { x: e.x1 - 3, y: e.y1 - 3, w: e.x2 - e.x1 + 6, h: e.y2 - e.y1 + 6 }; }
  /* Nhãn đặt ngoài đường dây: linh kiện dọc → bên phải, linh kiện ngang → phía trên; luôn đứng thẳng khi xoay. */
  function labelPos(s) {
    const b = boxOf(s), doc = K.termsOf(s).some((_, i) => Math.abs(K.termPos(s, i).dy) > 0.5);
    if (cur.simMode === "ladder") return { x: 0, y: -23, a: "middle" };
    const cuaDoc = isPlan() && OPENING[s.kind] != null && Math.abs(Math.sin((s.rot || 0) * Math.PI / 180)) > 0.7;
    return (doc && !isPlan()) || cuaDoc ? { x: b.x2 - s.x + 5, y: 4, a: "start" } : { x: 0, y: b.y1 - s.y - 5, a: "middle" };
  }
  function symHtml(s) {
    if (s.kind === "jct") {
      const n = cur.state.wires.filter((w) => w.a[0] === s.id || w.b[0] === s.id).length;
      return `<circle class="ve-jct-hit" r="9"/><circle class="ve-jct" r="${n >= 3 ? 3.6 : 2.4}"/>`;
    }
    /* Đổi cỡ thì hình to nhỏ theo, còn bề dày nét giữ như cỡ gốc (nhỏ quá thì mảnh bớt cho khỏi bết) */
    const k = K.tiLe(s)[1], dam = Number(s.net) || 1, net = (k > 1 ? k : Math.sqrt(k)) / dam, r = r1(26 / k) / 10, b = localBox(s), o = OPEN_RECT[s.kind];
    const body = net === 1 ? bodyOf(s) : bodyOf(s).replace(/stroke-width=(["'])([\d.]+)\1/g, (_, q, v) => `stroke-width=${q}${Math.round(v / net * 1000) / 1000}${q}`);
    const pins = cur.simMode === "ladder" ? "" : K.termsOf(s).map((t) => `<circle class="ve-term-dot" cx="${t.x}" cy="${t.y}" r="${r}"${k === 1 ? "" : ` style="stroke-width:${Math.round(1000 / k) / 1000}"`}/>`).join("");
    const l = labelPos(s), dc = cur.simMode === "dc" && s.kind.indexOf("dc_") === 0 && s.kind !== "dc_ground";
    const lb = s.label ? `<text class="ve-sym-label" x="${r1(l.x)}" y="${r1(l.y)}" text-anchor="${l.a}">${esc(s.label)}</text>` : "";
    /* v325 — chỉ bắt khi chạm vào NÉT: bản sao thân ký hiệu nét trong suốt, bề rộng tính theo pixel màn hình. */
    return `<g class="ve-body" transform="rotate(${s.rot || 0})${s.k && s.k !== 1 ? ` scale(${K.tiLe(s).join(" ")})` : ""} translate(-50 -38)"><rect class="ve-hit" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="3"/>${o ? lo(s, o) : ""}<g class="ve-sym-hit" aria-hidden="true">${body.replace(/<text[\s\S]*?<\/text>/g, "")}</g><g class="ve-sym-body">${body}</g>${pins}</g>${lb}${dc ? `<text class="ve-val" x="0" y="${r1(boxOf(s).y2 - s.y + 13)}" text-anchor="middle"></text>` : ""}`;
  }
  function wireHtml(w) {
    const p = cur.wp.get(w.id); if (!p) return "";
    const d = pathD(p), c = esc(w.color || COLORS[0][0]);
    return `<path class="ve-wire-hit" d="${d}"/><path class="ve-wire" d="${d}" stroke="${c}"/>${w.color === PE ? `<path class="ve-wire-pe" d="${d}"/>` : ""}`;
  }
  function penPath(p) {
    if (p.length < 3) return pathD(p);
    let d = `M${r1(p[0].x)} ${r1(p[0].y)}`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${r1(p[i].x)} ${r1(p[i].y)} ${r1((p[i].x + p[i + 1].x) / 2)} ${r1((p[i].y + p[i + 1].y) / 2)}`;
    return d + `L${r1(p[p.length - 1].x)} ${r1(p[p.length - 1].y)}`;
  }
  function angleGeo(n) {
    const a1 = Math.atan2(n.y2 - n.y, n.x2 - n.x), a2 = Math.atan2(n.y3 - n.y, n.x3 - n.x);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const r = Math.max(12, Math.min(34, Math.hypot(n.x2 - n.x, n.y2 - n.y) * 0.6, Math.hypot(n.x3 - n.x, n.y3 - n.y) * 0.6)), m = a1 + d / 2;
    return { deg: Math.abs(d * 180 / Math.PI), d: `M${n.x2} ${n.y2}L${n.x} ${n.y}L${n.x3} ${n.y3}M${r1(n.x + r * Math.cos(a1))} ${r1(n.y + r * Math.sin(a1))}A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${r1(n.x + r * Math.cos(a1 + d))} ${r1(n.y + r * Math.sin(a1 + d))}`, tx: n.x + (r + 16) * Math.cos(m), ty: n.y + (r + 16) * Math.sin(m) };
  }
  function shapeD(n) {
    if (n.type === "rect") return `M${n.x} ${n.y}H${n.x2}V${n.y2}H${n.x}Z`;
    if (n.type === "ellipse") { const rx = Math.abs(n.x2 - n.x) / 2, ry = Math.abs(n.y2 - n.y) / 2, cy = (n.y + n.y2) / 2, x = Math.min(n.x, n.x2); return `M${x} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`; }
    if (n.type === "pen") return penPath(n.pts);
    if (n.pts) return pathD(n.pts) + (n.closed ? "Z" : "");
    return `M${n.x} ${n.y}L${n.x2} ${n.y2}`;
  }
  function noteHtml(n) {
    const c = esc(n.color || PENS[1]), sw = Number(n.width) || 2, hit = (d) => `<path class="ve-edge-hit" d="${d}"/>`;
    if (n.type === "text") {
      const s = Number(n.size) || 16, b = noteBox(n);
      return `<rect class="ve-text-hit" x="${b.x1 - 4}" y="${b.y1 - 2}" width="${b.x2 - b.x1 + 8}" height="${b.y2 - b.y1 + 4}"/><text class="ve-note-text" x="${n.x}" y="${n.y}" font-size="${s}" fill="${c}">${esc(n.text)}</text>`;
    }
    if (n.type === "dim") {
      const g = dimGeo(n), u = g.u, a = 7, k = { x: -u.y * 2.6, y: u.x * 2.6 };
      const mui = (p, s) => `M${r1(p.x + u.x * a * s + k.x)} ${r1(p.y + u.y * a * s + k.y)}L${r1(p.x)} ${r1(p.y)}L${r1(p.x + u.x * a * s - k.x)} ${r1(p.y + u.y * a * s - k.y)}`;
      const ext = g.s ? `M${n.x} ${n.y}L${r1(g.a.x + (g.a.x - n.x) * 0.15)} ${r1(g.a.y + (g.a.y - n.y) * 0.15)}M${n.x2} ${n.y2}L${r1(g.b.x + (g.b.x - n.x2) * 0.15)} ${r1(g.b.y + (g.b.y - n.y2) * 0.15)}` : "";
      const d = `M${r1(g.a.x)} ${r1(g.a.y)}L${r1(g.b.x)} ${r1(g.b.y)}`;
      let rot = Math.atan2(u.y, u.x) * 180 / Math.PI; if (rot > 90.5) rot -= 180; if (rot <= -89.5) rot += 180;
      return `${hit(d)}<path class="ve-dim-ext" d="${ext}" stroke="${c}"/><path class="ve-stroke" d="${d}${mui(g.a, 1)}${mui(g.b, -1)}" stroke="${c}" stroke-width="1.2"/><text class="ve-note-text" transform="translate(${r1((g.a.x + g.b.x) / 2)} ${r1((g.a.y + g.b.y) / 2)}) rotate(${r1(rot)})" y="-4" text-anchor="middle" font-size="12" fill="${c}">${esc(fmtLen(g.L))}</text>`;
    }
    if (n.type === "angle") { const g = angleGeo(n); return `${hit(g.d)}<path class="ve-stroke" d="${g.d}" stroke="${c}" stroke-width="1.3"/><text class="ve-note-text" x="${r1(g.tx)}" y="${r1(g.ty + 4)}" text-anchor="middle" font-size="12" fill="${c}">${num(r1(g.deg))}°</text>`; }
    const d = shapeD(n);
    if (n.type === "wall") return `${hit(d)}<path class="ve-wall-hit" d="${d}" stroke-width="${Number(n.t) || 11}"/>`; // nét tường nằm ở lớp chung, xem veTuong()
    return `${hit(d)}<path class="ve-stroke" d="${d}" stroke="${c}" stroke-width="${sw}"/>`;
  }
  function node(layer, attr, id, cls) {
    let g = cur.nodes.get(id);
    if (!g) { g = document.createElementNS(NS, "g"); g.setAttribute(attr, id); g.setAttribute("class", cls); layer.appendChild(g); cur.nodes.set(id, g); }
    return g;
  }
  function upSym(s) { const g = node(cur.gSym, "data-sym", s.id, /^(in|dc_switch|l_no|l_nc)$/.test(s.kind) ? "ve-sym is-tap" : "ve-sym"); const t = `translate(${s.x} ${s.y})`; if (g.getAttribute("transform") !== t) g.setAttribute("transform", t); fill(g, symHtml(s)); }
  /* Chỉ dựng lại phần tử khi nội dung thật sự đổi: thả một món không phải vẽ lại cả bản. */
  function fill(g, h) { if (g.__h !== h) { g.__h = h; g.innerHTML = h; } }
  function upWire(w) { fill(node(cur.gWire, "data-wire", w.id, "ve-wire-g"), wireHtml(w)); }
  function upNote(n) { fill(node(cur.gNote, "data-note", n.id, "ve-note"), noteHtml(n)); }
  /* Đường đi của dây được nhớ theo toạ độ hai đầu: sửa món này không làm dây khác tự nhảy. */
  function wireKey(w) { const a = endOf(w.a), b = endOf(w.b); return a && b ? [a.x, a.y, a.dx, a.dy, b.x, b.y, b.dx, b.dy].map(r1).join() + "|" + (w.pts ? JSON.stringify(w.pts) : "") : ""; }
  function routeWire(w) {
    const k = wireKey(w);
    if (k && cur.wk.get(w.id) === k && cur.wp.has(w.id)) return;
    const p = wirePts(w);
    if (p) { cur.wp.set(w.id, p); cur.wk.set(w.id, k); } else { cur.wp.delete(w.id); cur.wk.delete(w.id); }
  }
  function renderAll() {
    if (!cur.svg) return;
    const st = cur.state;
    reindex(); refreshBoxes();
    const live = new Set(st.wires.map((w) => w.id));
    [...cur.wp.keys()].forEach((id) => { if (!live.has(id)) { cur.wp.delete(id); cur.wk.delete(id); } });
    st.wires.forEach(routeWire);
    const keep = new Set(); [[st.notes, cur.gNote, upNote], [st.wires, cur.gWire, upWire], [st.syms, cur.gSym, upSym]].forEach(([list, layer, up]) => {
      list.forEach((o, i) => { keep.add(o.id); const g = cur.nodes.get(o.id); if (g && g.parentNode !== layer) { g.remove(); cur.nodes.delete(o.id); } up(o); const n = cur.nodes.get(o.id); if (layer.children[i] !== n) layer.insertBefore(n, layer.children[i] || null); });
    });
    [...cur.nodes].forEach(([id, g]) => { if (!keep.has(id)) { g.remove(); cur.nodes.delete(id); } });
    cur.svg.classList.toggle("is-empty", !st.syms.length && !st.notes.length && !st.wires.length);
    veTuong(); paint(); hud(); placeCtx();
  }
  /* Sửa lớp hiển thị (đang chọn, có điện, số đo) mà không dựng lại hình. */
  function paint() {
    const sel = cur.sel, sim = cur.sim, tg = (id, m) => { const g = cur.nodes.get(id); if (g) Object.keys(m).forEach((k) => g.classList.toggle(k, !!m[k])); return g; };
    cur.state.syms.forEach((s) => {
      const part = sim && sim.parts && sim.parts.find((p) => p.id === s.id);
      const g = tg(s.id, { "is-sel": sel.syms.includes(s.id), "ve-on": symOn(s, part), "ve-over": isLed(s) && part && part.i > 0.03 });
      const v = g && g.querySelector(".ve-val");
      if (v) v.textContent = part ? (part.kind === "voltmeter" ? fV(part.v) : part.kind === "ammeter" ? fA(part.i) : part.kind === "switch" ? "" : fV(part.v) + " · " + fA(part.i)) : "";
    });
    cur.state.wires.forEach((w) => {
      const bit = sim && sim.bits ? sim.bits[w.id] : null;
      tg(w.id, { "is-sel": sel.wires.includes(w.id), "ve-flow": sim && sim.flows && sim.flows.has(w.id), "ve-bit1": bit === 1, "ve-bit0": bit === 0 });
    });
    cur.state.notes.forEach((n) => tg(n.id, { "is-sel": sel.notes.includes(n.id) }));
    if (cur.simMode === "ladder") paintRails();
  }
  function symOn(s, part) {
    const sim = cur.sim; if (!sim) return false;
    if (cur.simMode === "dc") return part && part.i > 1e-3 && (part.kind === "lamp" || part.kind === "led");
    if (cur.simMode === "logic") { const p = K.ALL[s.kind]; return p && (p.kind === "output" ? sim.outputs[s.id] : p.kind === "input" ? sim.gates[s.id] : false); }
    if (cur.simMode === "ladder" && cur.running) return ladderOn(s);
    return false;
  }

  /* ---------------- ladder: thanh nguồn, rung và dòng tín hiệu ---------------- */
  const rungY = (y) => Math.max(80, Math.round((y - 20) / 60) * 60 + 20);
  const lname = (s) => s.label || String((K.ALL[s.kind] || {}).def || "").split(":")[0];
  function lstate(name) {
    const r = cur.rt;
    if (r.inputs && name in r.inputs) return !!r.inputs[name];
    if (r.coils && name in r.coils) return !!r.coils[name];
    if (r.timers && r.timers[name]) return !!r.timers[name].done;
    if (r.counters && r.counters[name]) return !!r.counters[name].done;
    return false;
  }
  function ladderOn(s) { return /l_no|l_nc/.test(s.kind) ? lstate(lname(s)) !== (s.kind === "l_nc") : lstate(lname(s)); }
  /* Tiếp điểm của cuộn/timer/bộ đếm thì chương trình tự lái; chỉ ngõ vào mới bấm tay được. */
  function isInput(name) { return !cur.state.syms.some((x) => !/l_no|l_nc/.test(x.kind) && lname(x) === name); }
  function paintRails() {
    const rows = {}; cur.state.syms.forEach((s) => { const y = rungY(s.y); (rows[y] = rows[y] || []).push(s); });
    const ys = Object.keys(rows).map(Number), last = Math.max(260, ...ys) + 60;
    let h = `<path class="ve-rail" d="M60 40V${last}M740 40V${last}"/>`;
    for (let y = 80; y < last; y += 60) {
      const row = (rows[y] || []).slice().sort((a, b) => a.x - b.x); let x = 60, on = cur.running;
      if (!row.length) { h += `<path class="ve-rung is-empty" d="M60 ${y}H740"/>`; continue; }
      row.forEach((s) => { h += `<path class="ve-rung${on ? " is-on" : ""}" d="M${x} ${y}H${s.x - 50}"/>`; if (/l_no|l_nc/.test(s.kind)) on = on && ladderOn(s); x = s.x + 50; });
      h += `<path class="ve-rung${on ? " is-on" : ""}" d="M${x} ${y}H740"/>`;
    }
    if (h !== cur.railHtml) { cur.railHtml = h; cur.gRail.innerHTML = h; }
  }

  /* ---------------- mô phỏng ---------------- */
  function simState() {
    const st = cur.state, ex = cur.ex;
    if (ex && !ex.done && ex.def.fault.type === "wire") return { syms: st.syms, wires: st.wires.filter((w) => w.id !== ex.def.fault.id) };
    return st;
  }
  const newRt = () => ({ inputs: {}, coils: {}, timers: {}, counters: {}, logic: {} });
  function runSim(dt) {
    if (!cur.svg) return;
    if (cur.simMode === "dc") cur.sim = K.solveDC(simState());
    else if (cur.simMode === "logic") cur.sim = K.evalLogic(cur.state, cur.rt);
    else if (cur.simMode === "ladder") { cur.rt.dt = dt || 0; cur.sim = cur.running ? K.evalLadder(cur.state, cur.rt) : cur.rt; }
    else cur.sim = null;
    paint(); status();
  }
  function startSim() {
    if (timer || cur.simMode !== "ladder") return;
    cur.running = true; runSim(0);
    timer = setInterval(() => {
      if (!cur || !cur.svg || !cur.svg.isConnected) { stopSim(); return; }
      runSim(0.12); livePanel();
    }, 120);
    panel(); refreshUi(); toast("Đang chạy. Chạm tiếp điểm ngõ vào để đóng hoặc mở");
  }
  function stopSim() {
    if (timer) { clearInterval(timer); timer = null; }
    if (cur && cur.running) { cur.running = false; cur.rt = newRt(); if (cur.svg && cur.svg.isConnected) { runSim(); panel(); refreshUi(); } }
  }
  function toggleInput(name) { cur.rt.inputs[name] = cur.rt.inputs[name] ? 0 : 1; runSim(0); panel(); }

  /* ---------------- sửa đổi, hoàn tác ---------------- */
  function snapshot() { const s = cur.state; return JSON.stringify({ syms: s.syms, wires: s.wires, notes: s.notes, seq: s.seq, scale: s.scale, name: s.name }); }
  function restore(str) { Object.assign(cur.state, JSON.parse(str)); reindex(); }
  function pushUndo(pre) { cur.undo.push(pre); if (cur.undo.length > 80) cur.undo.shift(); cur.redo.length = 0; }
  function after() { cleanJct(); reindex(); renderAll(); runSim(); panel(); refreshUi(); save(); }
  function mutate(fn) { const pre = snapshot(); fn(); reindex(); if (snapshot() !== pre) pushUndo(pre); after(); }
  function cleanJct() {
    const used = new Set(); cur.state.wires.forEach((w) => { used.add(w.a[0]); used.add(w.b[0]); });
    cur.state.syms = cur.state.syms.filter((s) => s.kind !== "jct" || used.has(s.id));
    const co = (arr, list) => arr.filter((id) => list.some((o) => o.id === id));
    cur.sel = { syms: co(cur.sel.syms, cur.state.syms), wires: co(cur.sel.wires, cur.state.wires), notes: co(cur.sel.notes, cur.state.notes), seg: cur.sel.seg };
  }
  function step(from, to, het, ok) {
    if (!from.length) { toast(het); return; }
    cancelDraft(); to.push(snapshot()); restore(from.pop()); cur.sel = noSel(); after(); toast(ok);
  }
  const undo = () => step(cur.undo, cur.redo, "Không còn gì để hoàn tác", "Đã hoàn tác");
  const redo = () => step(cur.redo, cur.undo, "Không còn gì để làm lại", "Đã làm lại");
  function toast(msg) {
    if (!cur || !cur.toast) return;
    cur.toast.textContent = msg; cur.toast.classList.add("is-on");
    clearTimeout(cur.toastT); const t = cur.toast; cur.toastT = setTimeout(() => t.classList.remove("is-on"), 2200);
  }
  const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {} };

  /* ---------------- chọn ---------------- */
  const selCount = () => cur.sel.syms.length + cur.sel.wires.length + cur.sel.notes.length;
  function setSel(s) { cur.sel = Object.assign(noSel(), s); paint(); hud(); panel(); refreshUi(); placeCtx(); }
  function hitOf(e) {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return null;
    let g = t.closest("[data-sym]"); if (g) return { t: "syms", id: g.getAttribute("data-sym") };
    g = t.closest("[data-wire]"); if (g) return { t: "wires", id: g.getAttribute("data-wire") };
    g = t.closest("[data-note]"); if (g) return { t: "notes", id: g.getAttribute("data-note") };
    return null;
  }
  function toggleSel(h) { const s = clone(cur.sel), i = s[h.t].indexOf(h.id); if (i >= 0) s[h.t].splice(i, 1); else s[h.t].push(h.id); setSel(s); }
  function delSel() {
    if (cur.ex) return;
    if (!selCount()) { toast("Chưa chọn gì để xoá"); return; }
    const S = cur.sel, ids = new Set(S.syms);
    mutate(() => {
      const st = cur.state;
      st.syms = st.syms.filter((s) => !ids.has(s.id));
      st.wires = st.wires.filter((w) => !ids.has(w.a[0]) && !ids.has(w.b[0]) && !S.wires.includes(w.id));
      st.notes = st.notes.filter((n) => !S.notes.includes(n.id));
    });
    toast("Đã xoá. Bấm Hoàn tác nếu xoá nhầm");
  }
  function grab() {
    const st = cur.state, S = cur.sel, ids = new Set(S.syms);
    return clone({ syms: st.syms.filter((s) => ids.has(s.id)), wires: st.wires.filter((w) => ids.has(w.a[0]) && ids.has(w.b[0])), notes: st.notes.filter((n) => S.notes.includes(n.id)), mode: cur.mode });
  }
  function shiftNote(n, dx, dy) {
    n.x += dx; n.y += dy;
    if (n.x2 != null) { n.x2 += dx; n.y2 += dy; }
    if (n.x3 != null) { n.x3 += dx; n.y3 += dy; }
    if (n.pts) n.pts = n.pts.map((p) => ({ x: r1(p.x + dx), y: r1(p.y + dy) }));
    return n;
  }
  function paste(c, d) {
    if (!c || c.syms.length + c.notes.length === 0) { toast("Chọn linh kiện hoặc nét vẽ trước"); return; }
    if (c.mode !== cur.mode) { toast("Không dán được sang chế độ vẽ khác"); return; }
    const m = {}, s = noSel(), dx = cur.simMode === "ladder" ? 0 : d, dy = cur.simMode === "ladder" ? 60 : d;
    mutate(() => {
      c.syms.forEach((o) => { const n = clone(o); m[o.id] = n.id = newId("s"); n.x += dx; n.y += dy; cur.state.syms.push(n); s.syms.push(n.id); });
      c.wires.forEach((o) => { const n = clone(o); n.id = newId("w"); n.a[0] = m[n.a[0]]; n.b[0] = m[n.b[0]]; if (n.pts) n.pts = n.pts.map((p) => ({ x: p.x + dx, y: p.y + dy })); cur.state.wires.push(n); });
      c.notes.forEach((o) => { const n = shiftNote(clone(o), dx, dy); n.id = newId("n"); cur.state.notes.push(n); s.notes.push(n.id); });
      cur.sel = s;
    });
  }
  function rotateSel() {
    if (cur.place) { cur.place.rot = (cur.place.rot + 90) % 360; cur.place.manual = true; aim(); hud(); return; }
    if (cur.simMode === "ladder" || cur.ex) return;
    if (!cur.sel.syms.length) { toast("Chọn linh kiện trước rồi xoay"); return; }
    mutate(() => cur.sel.syms.forEach((id) => { const s = symById(id); if (s) s.rot = ((s.rot || 0) + 90) % 360; }));
  }
  /* ---------------- đổi cỡ ký hiệu ---------------- */
  const CO_MIN = 0.4, CO_MAX = 4, NAC = [0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
  const nhieuNhat = (ds) => { const m = new Map(); ds.forEach((v) => m.set(v, (m.get(v) || 0) + 1)); let b = null; m.forEach((n, v) => { if (!b || n >= b.n) b = { v, n }; }); return b && b.v; };
  /* Ký hiệu mới lấy cỡ theo bản vẽ đang có: cỡ vừa chỉnh của cùng loại → cỡ đang dùng nhiều nhất → suy từ chiều dài nét kẻ tay.
     Mặt bằng: cửa và đồ đạc giữ kích thước thật theo tỉ lệ bản vẽ. */
  function tuCo(kind) {
    if (cur.simMode === "ladder") return 1;
    if (cur.coNho[kind]) return cur.coNho[kind];
    const that = (k) => /^p_/.test(k), ds = cur.state.syms.filter((s) => s.kind !== "jct" && s.kind !== kind && !that(s.kind)), cung = cur.state.syms.filter((s) => s.kind === kind);
    if (cung.length) return cung[cung.length - 1].k || 1;
    const goc = isPlan() ? clamp(10 / (cur.state.scale || 10), CO_MIN, CO_MAX) : 1;
    if (isPlan() && that(kind)) return goc;
    if (ds.length) return nhieuNhat(ds.map((s) => s.k || 1));
    if (isPlan()) return goc;
    const L = []; cur.state.notes.forEach((n) => { if (/^(line|poly|rect)$/.test(n.type)) segsOf(n).forEach((q) => { const d = dist(q[0], q[1]); if (d >= 8) L.push(d); }); });
    if (!L.length) return 1;
    L.sort((a, b) => a - b); const k = clamp(L[L.length >> 1] / 200, 0.5, 2); // nét thường gặp dài 200 ứng với cỡ gốc (ký hiệu dài 80)
    return NAC.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a));
  }
  /* Độ đậm nét ký hiệu theo độ dày nét đang vẽ (1–4); nét chính của ký hiệu gốc dày 1,5 nên hệ số = độ dày / 1,5 */
  const DAM = { 1: 0.67, 2: 1.33, 3: 2, 4: 2.67 };
  function tuDam() {
    if (isPlan() || cur.simMode) return 1;
    const w = nhieuNhat(cur.state.notes.filter((n) => /^(line|rect|ellipse|poly|pen)$/.test(n.type)).map((n) => clamp(Math.round(n.width || 2), 1, 4)));
    if (w) return DAM[w];
    const l = cur.state.syms.filter((s) => s.kind !== "jct"); return (l.length && l[l.length - 1].net) || 1;
  }
  const doiCoDuoc = () => !cur.ex && cur.simMode !== "ladder"; // ladder: khoảng cách rung cố định
  const coSyms = () => cur.sel.syms.map(symById).filter((s) => s && s.kind !== "jct");
  const coChu = () => cur.sel.notes.map(noteById).filter((n) => n && n.type === "text");
  /* Giữ yên tâm ký hiệu; riêng cửa giữ yên điểm nằm trên tim tường để không tuột khỏi tường. */
  function datCo(s, k) {
    const kh = khitTuong(s, clamp(k, CO_MIN, CO_MAX)); if (kh) { Object.assign(s, { x: kh.x, y: kh.y, rot: kh.rot, k: Math.round(kh.co * 100) / 100 }); if (s.k === 1) delete s.k; return; }
    const dy = 38 + (OPENING[s.kind] || 0), a = toWorld(s, 50, dy);
    k = Math.round(clamp(k, CO_MIN, CO_MAX) * 100) / 100;
    if (k === 1) delete s.k; else s.k = k;
    const b = toWorld(s, 50, dy); s.x = r1(s.x + a.x - b.x); s.y = r1(s.y + a.y - b.y);
  }
  const ke = (k, len) => (len ? NAC.find((v) => v > k + 0.01) || CO_MAX : [...NAC].reverse().find((v) => v < k - 0.01) || CO_MIN);
  const nhoCo = (ds) => ds.forEach((s) => { cur.coNho[s.kind] = s.k || 1; });
  const hetCho = (s) => (khitTuong(s, 1) ? "Đoạn tường này chỉ đủ rộng " + coTen(s) : "Đã tới cỡ lớn nhất");
  function nacCo(len) {
    if (cur.sel.notes.length === 1 && !cur.sel.syms.length) { const n = noteById(cur.sel.notes[0]); if (n && n.type === "dim") { nacCao(len ? 5 : -5); return; } }
    if (cur.place && doiCoDuoc()) { cur.place.co = cur.coNho[cur.place.kind] = ke(cur.place.co, len); aim(); hud(); opt(); return; }
    if (!doiCoDuoc()) { toast("Sơ đồ ladder dùng cỡ cố định để thẳng hàng với rung"); return; }
    const a = coSyms(), t = coChu(); if (!a.length && !t.length) { toast("Chọn ký hiệu trước rồi đổi cỡ"); return; }
    const k0 = a.length ? a[0].k || 1 : 1;
    mutate(() => { a.forEach((s) => datCo(s, ke(s.k || 1, len))); t.forEach((n) => { n.size = clamp((n.size || 16) + (len ? 2 : -2), 8, 72); }); });
    nhoCo(a); if (a.length === 1 && !t.length) { const s = symById(a[0].id); toast(len && (s.k || 1) <= k0 + 0.001 ? hetCho(s) : isPlan() && OPEN_RECT[s.kind] ? "Rộng " + coTen(s) : "Cỡ " + coTen(s)); }
  }
  function alignSel() {
    const a = cur.sel.syms.map(symById).filter(Boolean); if (a.length < 2) { toast("Chọn từ 2 linh kiện để dàn hàng"); return; }
    const dx = Math.max(...a.map((s) => s.x)) - Math.min(...a.map((s) => s.x)), dy = Math.max(...a.map((s) => s.y)) - Math.min(...a.map((s) => s.y));
    const k = dx >= dy ? "y" : "x", mid = a.map((s) => s[k]).sort((p, q) => p - q)[a.length >> 1];
    mutate(() => a.forEach((s) => { s[k] = mid; }));
  }
  function nudge(k, st) {
    if (cur.ex) return;
    const L = cur.simMode === "ladder", dx = k === "arrowleft" ? -st : k === "arrowright" ? st : 0, dy = (k === "arrowup" ? -1 : k === "arrowdown" ? 1 : 0) * (L ? 60 : st);
    mutate(() => {
      cur.sel.syms.forEach((id) => { const s = symById(id); if (s) { s.x += dx; s.y = L ? rungY(s.y + dy) : s.y + dy; } });
      cur.sel.notes.forEach((id) => { const n = noteById(id); if (n) shiftNote(n, dx, dy); });
    });
  }

  /* ---------------- đặt linh kiện ---------------- */
  const PREFIX = { mcb: "QF", mccb: "QF", rcd: "QF", contactor: "KM", thermal: "FR", relay: "KA", timer_coil: "KT", fuse: "FU", switch: "S", two_way_switch: "S", intermediate_switch: "S", button_no: "SB", button_nc: "SB", limit_switch: "SQ", disconnector: "QS", disconnector_3p: "QS", lamp: "H", fluorescent: "H", led: "H", motor1: "M", motor3: "M", motor3_6: "M", transformer: "T", heater: "EH", dc_r: "R", dc_led: "LED", dc_lamp: "Đ", dc_switch: "S", dc_source: "E", dc_ammeter: "A", dc_voltmeter: "V", out: "Y" };
  function autoLabel(kind) {
    const has = new Set(cur.state.syms.map((s) => s.label));
    if (kind === "in") { for (const c of "ABCDEFGHKLMN") if (!has.has(c)) return c; return ""; }
    if (/^l_(no|nc)$/.test(kind)) { for (let i = 0; i < 8; i++) if (!has.has("I0." + i)) return "I0." + i; return "I1.0"; }
    if (kind === "l_coil") { for (let i = 0; i < 8; i++) if (!has.has("Q0." + i)) return "Q0." + i; return "Q1.0"; }
    if (/^l_/.test(kind)) { const p = /ton|tof/.test(kind) ? "T" : "C"; for (let i = 0; ; i++) if (!has.has(p + i)) return p + i; }
    const p = PREFIX[kind]; if (!p) return "";
    for (let i = 1; ; i++) if (!has.has(p + i)) return p + i;
  }
  function startPlace(kind, viaDrag) {
    if (cur.ex) return;
    cancelDraft(); setTool("select", true);
    cur.place = { kind, rot: 0, viaDrag: !!viaDrag, co: tuCo(kind) };
    if (!viaDrag) closeSheet();
    const r = measure();
    if (!cur.ptr || !cur.ptr.in) cur.ptr = { x: r.width / 2, y: r.height / 2, w: s2w(r.width / 2, r.height / 2), in: true, touch: cur.coarse, ghostOnly: true };
    setSel({}); aim(); hud(); opt(); refreshUi();
  }
  /* Gióng thẳng chân với chân linh kiện khác để dây ra thẳng, không gãy khúc 1–2 ô. */
  function alignPins(s, skip) {
    const tol = 7 / V().z; let bx = null, by = null;
    K.termsOf(s).forEach((_, i) => {
      const p = K.termPos(s, i);
      cur.state.syms.forEach((o) => {
        if (skip.has(o.id) || Math.abs(o.x - s.x) > 600 || Math.abs(o.y - s.y) > 600) return;
        K.termsOf(o).forEach((__, j) => {
          const q = K.termPos(o, j), fr = !q.dx && !q.dy;
          if (Math.abs(p.dy) > 0.5 && (fr || Math.abs(q.dy) > 0.5)) { const d = q.x - p.x; if (Math.abs(d) <= tol && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, q, i }; }
          if (Math.abs(p.dx) > 0.5 && (fr || Math.abs(q.dx) > 0.5)) { const d = q.y - p.y; if (Math.abs(d) <= tol && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, q, i }; }
        });
      });
    });
    if (bx) s.x = r1(s.x + bx.d); if (by) s.y = r1(s.y + by.d);
    return [bx, by].filter(Boolean).map((g) => ({ a: K.termPos(s, g.i), b: g.q }));
  }
  function placeSnap(kind, rot, p, off, manual, co) {
    co = co || 1;
    if (cur.simMode === "ladder") return { x: clamp(snapG(p.x), 110, 690), y: rungY(p.y), rot: 0, k: "grid" };
    const on = V().snap && !off;
    if (on) { const q = wallSnap(kind, p, co) || (manual ? null : spliceAt(kind, p, co) || netAt(kind, p, co)); if (q) return Object.assign({ co }, q); }
    const s = { kind, rot, k: co, x: on ? snapG(p.x) : r1(p.x), y: on ? snapG(p.y) : r1(p.y) };
    const g = on && !isPlan() ? alignPins(s, new Set()) : [];
    return { x: s.x, y: s.y, rot, co, k: on ? "grid" : "free", g };
  }
  function placeSym(kind, at) {
    const keep = cur.keys.shift || (cur.ptr && cur.ptr.shift);
    mutate(() => {
      const st = cur.state, id = newId("s"), p = K.ALL[kind], def = p ? p.def : "";
      const s = { id, kind, label: autoLabel(kind), value: String(def == null ? "" : def), x: at.x, y: at.y, rot: at.rot || 0 };
      if (/^l_(no|nc|coil)$/.test(kind)) s.value = "";
      if (at.co && at.co !== 1) s.k = at.co;
      const dam = tuDam(); if (dam !== 1) s.net = dam;
      st.syms.push(s);
      if (at.k === "net") catNet(at.note, at.seg, s);
      if (at.k === "splice") {
        const w = wireById(at.wire), path = cur.wp.get(at.wire); st.wires = st.wires.filter((x) => x.id !== at.wire);
        const add = (a, b, pts) => st.wires.push(Object.assign({ id: newId("w"), a, b, color: w.color }, pts.length ? { pts } : {}));
        add(w.a, [id, at.first], path.slice(1, at.seg)); add([id, 1 - at.first], w.b, path.slice(at.seg, -1));
      }
      cur.sel = Object.assign(noSel(), { syms: [id] });
    });
    buzz(); unfocus();
    if (!keep) { cur.place = null; if (cur.ptr && cur.ptr.touch) cur.ptr.in = false; }
    aim(); hud(); opt(); placeCtx(); refreshUi();
  }

  /* ---------------- nối dây ---------------- */
  const isOut = (e) => { const s = symById(e[0]), t = s && K.termsOf(s)[e[1]]; return !!t && t.dx > 0; };
  function resolveEnd(e) {
    const st = cur.state;
    if (e.k === "pin") return [e.id, e.idx];
    const j = { id: newId("s"), kind: "jct", label: "", value: "", x: e.x, y: e.y, rot: 0 }; st.syms.push(j); reindex();
    if (e.k === "wire") {
      const w = wireById(e.id), p = w && cur.wp.get(w.id);
      if (w && p) {
        st.wires = st.wires.filter((x) => x.id !== w.id);
        const add = (a, b, pts) => { const n = Object.assign({ id: newId("w"), a, b, color: w.color }, pts.length ? { pts: clone(pts) } : {}); st.wires.push(n); return n; };
        add(w.a, [j.id, 0], p.slice(1, e.seg)); add([j.id, 0], w.b, p.slice(e.seg, -1));
      }
    }
    return [j.id, 0];
  }
  function connect(from, to, mid) {
    if (cur.simMode === "logic") {
      if (from.k === "wire") { const w = wireById(from.id); from = { k: "pin", id: w.a[0], idx: w.a[1] }; }
      if (from.k !== "pin" || to.k !== "pin") { toast("Mạch logic: nối từ chân ra tới chân vào"); return false; }
      const a = [from.id, from.idx], b = [to.id, to.idx];
      if (isOut(a) === isOut(b)) { toast(isOut(a) ? "Không nối hai ngõ ra với nhau" : "Cần một đầu là ngõ ra"); return false; }
      const s = isOut(a) ? a : b, d = isOut(a) ? b : a;
      mutate(() => { const st = cur.state; st.wires = st.wires.filter((w) => !(w.b[0] === d[0] && w.b[1] === d[1])); st.wires.push(Object.assign({ id: newId("w"), a: s, b: d, color: cur.wireColor }, mid && mid.length ? { pts: isOut(a) ? mid : mid.slice().reverse() } : {})); });
      return true;
    }
    if (from.k === "pin" && to.k === "pin") {
      if (from.id === to.id && from.idx === to.idx) return false;
      const same = (e, q) => e[0] === q.id && e[1] === q.idx;
      if (cur.state.wires.some((w) => (same(w.a, from) && same(w.b, to)) || (same(w.a, to) && same(w.b, from)))) { toast("Hai chân này đã nối với nhau"); return false; }
    }
    mutate(() => {
      /* cùng một dây bị cắt hai lần: cắt đầu trước rồi tìm lại đoạn dây cho đầu sau */
      const a = resolveEnd(from);
      cur.state.wires.forEach(routeWire);
      if (to.k === "wire" && !wireById(to.id)) { const n = nearWire(to, 3); if (n) to = n; }
      const b = resolveEnd(to), gnd = [a, b].some((e) => { const s = symById(e[0]); return s && (s.kind === "ground"); });
      cur.state.wires.push(Object.assign({ id: newId("w"), a, b, color: gnd ? PE : cur.wireColor }, mid && mid.length ? { pts: mid.map((p) => ({ x: p.x, y: p.y })) } : {}));
    });
    buzz();
    return true;
  }

  /* ---------------- nét vẽ ---------------- */
  const TWO = { line: 1, rect: 1, ellipse: 1, dim: 1 }, MULTI = { wall: 1, poly: 1 };
  const DRAFT = Object.assign({ wire: 1, angle: 1, pen: 1, text: 1 }, TWO, MULTI);
  function cancelDraft() {
    if (!cur) return;
    if (cur.drag && cur.drag.pre && cur.drag.changed) { restore(cur.drag.pre); renderAll(); }
    cur.pts = []; cur.from = null; cur.mid = []; cur.place = null; cur.drag = null; cur.guides = [];
    hud(); opt(); if (cur.app) refreshUi();
  }
  function addNote(n) { n.id = newId("n"); mutate(() => { cur.state.notes.push(n); cur.sel = Object.assign(noSel(), { notes: [n.id] }); }); }
  function addPoint(p) {
    const t = cur.tool, P = cur.pts, l = P[P.length - 1];
    if (l && dist(l, p) < 1) return;
    if (MULTI[t] && P.length >= 3 && dist(P[0], p) < 1) { finish(true); return; }
    P.push({ x: p.x, y: p.y });
    if ((TWO[t] && P.length === 2) || (t === "angle" && P.length === 3)) finish();
    else { hud(); opt(); }
  }
  function finish(closed) {
    const t = cur.tool, P = cur.pts, c = cur.penColor, w = cur.penWidth; cur.pts = [];
    if (t === "wire") { if (cur.from && cur.mid.length) { const m = cur.mid, f = cur.from; cur.from = null; cur.mid = []; connect(f, Object.assign({ k: "free" }, m[m.length - 1]), m.slice(0, -1)); } else cancelDraft(); opt(); hud(); return; }
    if (closed && areaOf(P) < 200) closed = false; // khép một vệt gần như thẳng thì không thành phòng
    if (MULTI[t] && P.length >= 2) addNote(Object.assign({ type: t, x: 0, y: 0, pts: P, closed: !!closed, color: c }, t === "wall" ? { t: cur.wallMm / (cur.state.scale || 10) } : { width: w }));
    else if (TWO[t] && P.length === 2) addNote(Object.assign({ type: t, x: P[0].x, y: P[0].y, x2: P[1].x, y2: P[1].y, color: c }, t === "dim" ? { off: cur.cao == null ? 24 : cur.cao } : { width: w }));
    else if (t === "angle" && P.length === 3) addNote({ type: "angle", x: P[0].x, y: P[0].y, x2: P[1].x, y2: P[1].y, x3: P[2].x, y3: P[2].y, color: c });
    hud(); opt();
  }
  function rdp(p, tol) {
    if (p.length < 3) return p;
    const a = p[0], b = p[p.length - 1]; let m = 0, k = 0;
    for (let i = 1; i < p.length - 1; i++) { const d = dist(a, b) < 1e-6 ? dist(a, p[i]) : proj(p[i], a, b).d; if (d > m) { m = d; k = i; } }
    return m <= tol ? [a, b] : rdp(p.slice(0, k + 1), tol).slice(0, -1).concat(rdp(p.slice(k), tol));
  }
  /* "Phác nhanh rồi nắn thẳng": nét tay → các đoạn thẳng, gần ngang/dọc thì kéo cho vuông, gần khép thì khép kín. */
  function straighten(n) {
    const b = noteBox(n), size = Math.hypot(b.x2 - b.x1, b.y2 - b.y1), kin = dist(n.pts[0], n.pts[n.pts.length - 1]) < Math.max(20, size * 0.14) && size > 40;
    let p = n.pts.slice();
    if (kin) { let far = 0, k = 0; p.forEach((q, i) => { const d = dist(q, p[0]); if (d > far) { far = d; k = i; } }); const tol = size * 0.07; p = rdp(p.slice(0, k + 1), tol).slice(0, -1).concat(rdp(p.slice(k), tol)); p.pop(); } else p = rdp(p, size * 0.07);
    p = p.map((q) => ({ x: snapG(q.x), y: snapG(q.y) }));
    for (let i = 1; i < p.length + (kin ? 1 : 0); i++) { const a = p[i - 1], q = p[i % p.length], dx = Math.abs(q.x - a.x), dy = Math.abs(q.y - a.y); if (dy && dy < dx * 0.27) { if (i === p.length) a.y = q.y; else q.y = a.y; } else if (dx && dx < dy * 0.27) { if (i === p.length) a.x = q.x; else q.x = a.x; } }
    const o = []; p.forEach((q) => { const l = o[o.length - 1]; if (!l || dist(l, q) > 1) o.push(q); });
    mutate(() => { delete n.width; Object.assign(n, { type: isPlan() ? "wall" : "poly", pts: o, closed: kin && o.length > 2 }, isPlan() ? { t: cur.wallMm / cur.state.scale } : { width: cur.penWidth }); });
    toast(isPlan() ? "Đã nắn thành tường. Chọn một đoạn rồi gõ chiều dài thật" : "Đã nắn thẳng");
  }
  /* Đặt đúng chiều dài cho một đoạn: phần nối phía sau dời theo nên góc vuông giữ nguyên. */
  function setLen(n, i, L) {
    const p = n.pts || [{ x: n.x, y: n.y }, { x: n.x2, y: n.y2 }], m = p.length, a = p[i], b = p[(i + 1) % m], l = dist(a, b); if (!l) return;
    const dx = (b.x - a.x) / l * (L - l), dy = (b.y - a.y) / l * (L - l), mv = (q) => { q.x = r1(q.x + dx); q.y = r1(q.y + dy); };
    if (!n.pts) { n.x2 = r1(n.x2 + dx); n.y2 = r1(n.y2 + dy); return; }
    if (n.closed) { mv(p[(i + 1) % m]); if (m > 3) mv(p[(i + 2) % m]); } else for (let k = i + 1; k < m; k++) mv(p[k]);
  }
  /* Gõ số khi đang vẽ: "3,6" = dài theo hướng con trỏ; "4x3" = hộp rộng × cao. */
  function commitLen(str) {
    const t = cur.tool, a = cur.pts[cur.pts.length - 1], q = cur.sn || a; if (!a) return false;
    const m = String(str).split(/[x×*;]/).map(parseLen);
    if (!m.length || m[0] == null) { toast(isPlan() ? "Gõ số mét, ví dụ 3,6" : "Gõ một số lớn hơn 0"); return false; }
    if (t === "rect" || t === "ellipse") { addPoint({ x: a.x + m[0] * (q.x < a.x ? -1 : 1), y: a.y + (m[1] || m[0]) * (q.y < a.y ? -1 : 1) }); return true; }
    const L = dist(a, q) || 1, u = dist(a, q) < 1 ? { x: 1, y: 0 } : { x: (q.x - a.x) / L, y: (q.y - a.y) / L };
    addPoint({ x: r1(a.x + u.x * m[0]), y: r1(a.y + u.y * m[0]) }); return true;
  }
  function askText(p, n) {
    const i = cur.textIn, q = w2s(n || p), z = V().z; let xong = false;
    i.hidden = false; i.value = n ? n.text : ""; i.style.left = clamp(q.x, 6, cur.rect.width - 170) + "px"; i.style.top = clamp(q.y - 30, 6, cur.rect.height - 50) + "px"; i.style.fontSize = clamp((n ? n.size || 16 : 16) * z, 16, 40) + "px";
    const done = (ok) => {
      if (xong) return; xong = true; i.hidden = true; i.onkeydown = i.onblur = null;
      const v = i.value.trim(); if (!ok || !v || !cur) return;
      if (n) mutate(() => { n.text = v; }); else { addNote({ type: "text", x: p.x, y: p.y, text: v, color: PENS[0], size: 16 }); setTool("select"); }
    };
    i.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") done(true); else if (e.key === "Escape") done(false); };
    i.onblur = () => done(true);
    setTimeout(() => i.focus(), 0);
  }

  /* ---------------- tay nắm ---------------- */
  function grips() {
    if (cur.ex || cur.place || selCount() !== 1) return [];
    const dm = cur.sel.notes.length ? noteById(cur.sel.notes[0]) : null, giua = () => { const q = dimGeo(dm); return { x: (q.a.x + q.b.x) / 2, y: (q.a.y + q.b.y) / 2, i: 2, n: dm, h: true, hor: Math.abs(q.u.x) >= Math.abs(q.u.y) }; };
    if (cur.tool !== "select") return cur.tool === "dim" && dm && dm.type === "dim" && !cur.pts.length ? [giua()] : [];
    if (dm && dm.type === "dim") return ptsOf(dm).map((p, i) => ({ x: p.x, y: p.y, i, n: dm })).concat([giua()]);
    if (cur.sel.notes.length) {
      const n = dm; if (!n || n.type === "text" || n.type === "pen") return [];
      return ptsOf(n).map((p, i) => ({ x: p.x, y: p.y, i, n }));
    }
    if (cur.sel.wires.length) {
      const w = wireById(cur.sel.wires[0]), p = w && cur.wp.get(w.id); if (!p) return [];
      const o = []; for (let i = 1; i < p.length; i++) if (dist(p[i - 1], p[i]) * V().z > 26) o.push({ x: (p[i - 1].x + p[i].x) / 2, y: (p[i - 1].y + p[i].y) / 2, i, w, hor: Math.abs(p[i].y - p[i - 1].y) < 0.5 });
      return o;
    }
    if (cur.sel.syms.length && doiCoDuoc()) { // 4 góc ngoài khung: kéo để đổi cỡ
      const s = symById(cur.sel.syms[0]); if (!s || s.kind === "jct") return [];
      const b = boxOf(s, 9 / V().z);
      return [[b.x1, b.y1], [b.x2, b.y1], [b.x2, b.y2], [b.x1, b.y2]].map((q, i) => ({ x: q[0], y: q[1], i, s }));
    }
    return [];
  }
  /* Hút nhẹ về 50, 100, 150, 200…% cho dễ đặt cùng cỡ; giữ Alt thì tự do. */
  function keoCo(d, P) {
    const g = d.g, c = d.tam, u = { x: g.x - c.x, y: g.y - c.y }, L = u.x * u.x + u.y * u.y || 1;
    let k = d.k0 * ((P.w.x - c.x) * u.x + (P.w.y - c.y) * u.y) / L;
    if (V().snap && !P.alt) { const h = Math.round(k * 2) / 2; k = Math.abs(k - h) < 0.07 ? h : Math.round(k * 20) / 20; }
    const s = symById(g.s.id); Object.assign(s, { x: d.x0, y: d.y0 }); if (d.k0 === 1) delete s.k; else s.k = d.k0;
    datCo(s, k); upSym(s); cur.nodes.get(s.id).classList.add("is-sel"); redrawTouched(d);
  }
  /* Độ cao thanh đo: khoảng cách từ thanh tới hai điểm đo, dấu âm là nằm phía bên kia. */
  function datCao(f) {
    const n = noteById(cur.sel.notes[0]); if (!n || n.type !== "dim") return;
    mutate(() => { n.off = r1(clamp(f(n), -2000, 2000)); }); cur.cao = noteById(n.id).off;
  }
  const nacCao = (d) => datCao((n) => { const o = n.off || 0, m = o < 0 ? -1 : 1; return m * Math.max(0, (d > 0 ? Math.floor(Math.abs(o) / 5 + 0.01) : Math.ceil(Math.abs(o) / 5 - 0.01)) * 5 + d); });
  function moveGrip(g, q) {
    const n = g.n;
    if (n.pts) n.pts[g.i] = { x: q.x, y: q.y };
    else if (n.type === "rect" || n.type === "ellipse") { if (g.i === 0 || g.i === 3) n.x = q.x; else n.x2 = q.x; if (g.i < 2) n.y = q.y; else n.y2 = q.y; }
    else if (n.type === "angle") { if (g.i === 1) { n.x = q.x; n.y = q.y; } else if (g.i === 0) { n.x2 = q.x; n.y2 = q.y; } else { n.x3 = q.x; n.y3 = q.y; } }
    else if (g.i === 0) { n.x = q.x; n.y = q.y; } else { n.x2 = q.x; n.y2 = q.y; }
  }
  function moveSeg(g, p0, q) {
    const p = clone(p0), a = p[g.i - 1], b = p[g.i], k = g.hor ? "y" : "x", v = V().snap ? snapG(q[k]) : r1(q[k]), len = 12;
    const nhich = (e, o) => { const L = dist(e, o) || 1, d = Math.min(len, L / 3); return { x: r1(e.x + (o.x - e.x) / L * d), y: r1(e.y + (o.y - e.y) / L * d) }; };
    const a2 = Object.assign({}, a), b2 = Object.assign({}, b), out = p.slice(0, g.i - 1);
    if (g.i === 1) { const m = nhich(a, b); out.push(a, m, Object.assign({}, m, { [k]: v })); } else { a2[k] = v; out.push(a2); }
    if (g.i === p.length - 1) { const m = nhich(b, a); out.push(Object.assign({}, m, { [k]: v }), m, b); } else { b2[k] = v; out.push(b2); }
    const full = clean(out.concat(p.slice(g.i + 1)));
    g.w.pts = full.slice(1, -1); if (!g.w.pts.length) delete g.w.pts;
  }

  /* ---------------- NGẮM: tính điểm bắt cho con trỏ hiện tại ---------------- */
  function aim() {
    const P = cur.ptr, d = cur.drag; cur.guides = []; cur.sn = null;
    if (!P || !P.in) return;
    P.w = s2w(P.x, P.y);
    const o = { touch: P.touch, off: P.alt, ortho: P.shift };
    if (cur.place) { cur.sn = placeSnap(cur.place.kind, cur.place.rot, P.w, P.alt, cur.place.manual, cur.place.co); cur.guides = cur.sn.g || []; return; }
    if (cur.tool === "wire" || (d && d.type === "wire")) {
      const l = cur.mid.length ? cur.mid[cur.mid.length - 1] : null;
      cur.sn = snap(P.w, Object.assign(o, { wire: cur.simMode !== "logic" || !cur.from, skip: cur.from && cur.from.k === "pin" ? cur.from : null, from: l, ortho: !!l }));
      return;
    }
    if (DRAFT[cur.tool]) {
      const l = cur.pts[cur.pts.length - 1];
      cur.sn = cur.tool === "pen" ? { x: r1(P.w.x), y: r1(P.w.y), k: "free" } : snap(P.w, Object.assign(o, { pins: !isPlan(), from: l && cur.tool !== "rect" && cur.tool !== "ellipse" ? l : null, extra: cur.pts.slice(0, -1) }));
      return;
    }
    if (d && d.type === "grip" && d.moved) {
      const g = d.g; if (g.w || g.s || g.h) { cur.sn = { x: P.w.x, y: P.w.y, k: "free" }; return; }
      const q = ptsOf(g.n), nb = q[g.i - 1] || (g.n.closed ? q[q.length - 1] : q[g.i + 1]);
      cur.sn = snap(P.w, Object.assign(o, { pins: !isPlan(), skipNote: g.n.id, from: g.n.type === "rect" || g.n.type === "ellipse" || g.n.type === "angle" ? null : nb })); return;
    }
    const pin = !d && !P.touch && canWire() ? nearPin(P.w, 8 / V().z) : null;
    cur.sn = pin || { x: r1(P.w.x), y: r1(P.w.y), k: "hover" };
  }
  const canWire = () => !cur.ex && cur.simMode !== "ladder" && !isPlan();

  /* ---------------- HUD: tâm ngắm, dấu bắt điểm, số đo, kính lúp ---------------- */
  function mark(q, k) {
    const x = q.x, y = q.y;
    if (k === "pin") return `<circle class="ve-mk is-pin" cx="${x}" cy="${y}" r="8"/>`;
    if (k === "wire") return `<circle class="ve-mk is-pin" cx="${x}" cy="${y}" r="5.5"/>`;
    if (k === "end") return `<rect class="ve-mk" x="${x - 6}" y="${y - 6}" width="12" height="12"/>`;
    if (k === "mid") return `<path class="ve-mk" d="M${x - 7} ${y + 6}H${x + 7}L${x} ${y - 7}Z"/>`;
    if (k === "cen") return `<circle class="ve-mk" cx="${x}" cy="${y}" r="7"/>`;
    if (k === "int") return `<path class="ve-mk" d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12"/>`;
    if (k === "near") return `<path class="ve-mk" d="M${x - 6} ${y - 6}H${x + 6}L${x - 6} ${y + 6}H${x + 6}Z"/>`;
    return `<circle class="ve-mk is-grid" cx="${x}" cy="${y}" r="2.6"/>`;
  }
  function tag(x, y, t, cls) { const w = t.length * 6.9 + 12, R = cur.rect; x = clamp(x, w / 2 + 2, Math.max(w / 2 + 2, R.width - w / 2 - 2)); y = clamp(y, 12, R.height - 12); return `<g class="ve-tag${cls ? " " + cls : ""}"><rect x="${r1(x - w / 2)}" y="${r1(y - 10)}" width="${r1(w)}" height="20" rx="4"/><text x="${r1(x)}" y="${r1(y + 4)}" text-anchor="middle">${esc(t)}</text></g>`; }
  function lenTags(n) {
    if (n.type === "dim" || n.type === "pen" || n.type === "ellipse") return "";
    return segsOf(n).map((s, i) => { const a = w2s(s[0]), b = w2s(s[1]); if (dist(a, b) < 54) return ""; const L = dist(a, b), t = n.type === "wall" ? (n.t || 11) / 2 * V().z : 0; return tag((a.x + b.x) / 2 - (b.y - a.y) / L * -(t + 17), (a.y + b.y) / 2 + (b.x - a.x) / L * -(t + 17), fmtLen(dist(s[0], s[1])), i === cur.sel.seg && n.pts ? "is-seg" : ""); }).join("");
  }
  function draftSvg(sn) {
    const t = cur.tool, P = cur.pts, d = cur.drag; let h = "";
    const p2 = (p) => w2s(p), D = (a) => "M" + a.map((p) => { const q = p2(p); return r1(q.x) + " " + r1(q.y); }).join("L");
    if (cur.from) {
      const f = cur.from, a = f.k === "pin" ? endOf([f.id, f.idx]) : { x: f.x, y: f.y, dx: 0, dy: 0 }, b = sn ? (sn.k === "pin" ? endOf([sn.id, sn.idx]) : { x: sn.x, y: sn.y, dx: 0, dy: 0 }) : null;
      if (a && b) { a.id = f.id; const path = cur.mid.length ? bentRoute(a, cur.mid, b) : autoRoute(a, b, null); h += `<path class="ve-draft" d="${D(path)}" style="stroke:${esc(cur.wireColor)}"/>`; }
      if (a) h += mark(p2(a), "pin");
      return h;
    }
    if (t === "pen" && d && d.pen) return `<path class="ve-draft is-pen" d="${D(d.pen)}" style="stroke:${esc(cur.penColor)}"/>`;
    if (!P.length || !DRAFT[t]) return "";
    const a = P[P.length - 1], b = sn || a, A = p2(a), B = p2(b);
    if (t === "rect") h += `<path class="ve-draft" d="${D([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }])}Z"/>` + tag((A.x + B.x) / 2, Math.min(A.y, B.y) - 16, `${fmtLen(Math.abs(b.x - a.x))} × ${fmtLen(Math.abs(b.y - a.y))}`);
    else if (t === "ellipse") h += `<ellipse class="ve-draft" cx="${(A.x + B.x) / 2}" cy="${(A.y + B.y) / 2}" rx="${Math.abs(B.x - A.x) / 2}" ry="${Math.abs(B.y - A.y) / 2}"/>` + tag((A.x + B.x) / 2, Math.min(A.y, B.y) - 16, `${fmtLen(Math.abs(b.x - a.x))} × ${fmtLen(Math.abs(b.y - a.y))}`);
    else {
      if (t === "wall") h += `<path class="ve-draft-wall" d="${D(P.concat([b]))}" stroke-width="${cur.wallMm / (cur.state.scale || 10) * V().z}"/>`;
      h += `<path class="ve-draft" d="${D(t === "angle" ? [P[1] || b, P[0]].concat(P[1] ? [b] : []) : P.concat([b]))}"/>`;
      if (t === "angle") { if (P[1]) h += tag(p2(P[0]).x, p2(P[0]).y + 22, num(r1(angleGeo({ x: P[0].x, y: P[0].y, x2: P[1].x, y2: P[1].y, x3: b.x, y3: b.y }).deg)) + "°"); }
      else if (dist(a, b) > 1) h += tag((A.x + B.x) / 2, (A.y + B.y) / 2 - 18, `${fmtLen(dist(a, b))} · ${num(angleOf(a, b))}°`);
      if (MULTI[t] && P.length >= 3) h += `<rect class="ve-mk" x="${p2(P[0]).x - 6}" y="${p2(P[0]).y - 6}" width="12" height="12"/>`;
    }
    return h;
  }
  const coTen = (s) => { const o = isPlan() && OPEN_RECT[s.kind], x = symById(s.id) || s; return o ? fmtLen(o[2] * (x.k || 1)) : Math.round((x.k || 1) * 100) + "%"; };
  function hud() {
    if (!cur || !cur.hud) return;
    const P = cur.ptr, d = cur.drag, sn = cur.sn, R = cur.rect || measure(), z = V().z; let h = "";
    const act = !!(cur.place || DRAFT[cur.tool] || (d && d.moved && (d.type === "wire" || d.type === "grip")));
    const q = sn && P && P.in ? w2s(sn) : null;
    if ((cur.tool === "select" || cur.tool === "dim") && !cur.place) {
      if (cur.tool === "select" && selCount() === 1 && cur.sel.notes.length && !(d && d.type === "box")) { const n = noteById(cur.sel.notes[0]); if (n) h += lenTags(n); }
      if (!(d && d.moved && d.type === "move")) grips().forEach((g) => { const p = w2s(g); if (g.s && g.i === 2 && d && d.moved && d.g && d.g.s) h += tag(p.x + 26, p.y + 20, coTen(g.s), "is-snap"); if (g.h && d && d.moved && d.g && d.g.h) h += tag(p.x, p.y + 26, "Cách vật " + fmtLen(Math.abs(g.n.off || 0)), "is-snap"); h += g.w || g.h ? `<rect class="ve-grip" x="${p.x - (g.hor ? 9 : 4)}" y="${p.y - (g.hor ? 4 : 9)}" width="${g.hor ? 18 : 8}" height="${g.hor ? 8 : 18}" rx="4"/>` : `<rect class="ve-grip" x="${p.x - 5}" y="${p.y - 5}" width="10" height="10" rx="2"/>`; });
    }
    if (act && q && !P.ghostOnly) h += `<path class="ve-cross" d="M0 ${r1(q.y)}H${R.width}M${r1(q.x)} 0V${R.height}"/>`;
    cur.guides.forEach((g) => { const a = w2s(g.a), b = w2s(g.b); h += `<path class="ve-guide" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`; });
    if (cur.place && q) {
      const s = { kind: cur.place.kind, k: sn.co, rot: sn.rot, x: sn.x, y: sn.y, value: (K.ALL[cur.place.kind] || {}).def };
      h += `<g class="ve-ghost" transform="translate(${q.x} ${q.y}) scale(${z}) rotate(${sn.rot || 0}) scale(${K.tiLe(s).join(" ")}) translate(-50 -38)">${bodyOf(s)}</g>`;
      if (sn.k === "splice") h += tag(q.x, q.y - 48 * z - 8, "Chèn vào dây" + (sn.co !== 1 ? `, cỡ ${Math.round(sn.co * 100)}%` : "")); else if (sn.k === "net") h += tag(q.x, q.y - 48 * z - 8, "Đặt lên nét" + (sn.co !== 1 ? `, cỡ ${Math.round(sn.co * 100)}%` : "")); else if (sn.k === "wall") h += tag(q.x, q.y - 48 * z - 8, "Áp vào tường, rộng " + fmtLen(OPEN_RECT[cur.place.kind][2] * sn.co));
    }
    h += draftSvg(sn);
    if (d && d.type === "box" && d.moved && P) { const x = Math.min(d.sx, P.x), y = Math.min(d.sy, P.y); h += `<rect class="ve-box${P.x < d.sx ? " is-cross" : ""}" id="veDragPreview" x="${x}" y="${y}" width="${Math.abs(P.x - d.sx)}" height="${Math.abs(P.y - d.sy)}"/>`; }
    if (q && !P.ghostOnly && (act || sn.k === "pin") && !cur.place) {
      h += mark(q, sn.k);
      const ten = sn.k === "pin" ? (sn.name || "Chân") : SNAP_TEN[sn.k];
      if (ten && sn.k !== "grid") h += tag(q.x + (q.x > R.width - 90 ? -46 : 46), q.y + (q.y > R.height - 40 ? -24 : 24), ten, "is-snap");
    }
    /* Kính lúp: ngón tay che mất điểm đang ngắm nên hiện vùng đó phóng 2 lần ở phía trên. */
    if (act && q && P.touch && P.down && !P.ghostOnly) {
      const S = 116, cx = clamp(P.x, S / 2 + 6, R.width - S / 2 - 6), up = P.y - S / 2 - 58, cy = up - S / 2 < 4 ? P.y + S / 2 + 64 : up;
      const gh = cur.place ? `<g class="ve-ghost" transform="translate(${q.x} ${q.y}) scale(${z}) rotate(${sn.rot || 0}) scale(${K.tiLe({ kind: cur.place.kind, k: sn.co }).join(" ")}) translate(-50 -38)">${bodyOf({ kind: cur.place.kind })}</g>` : draftSvg(sn);
      h += `<svg class="ve-loupe" x="${cx - S / 2}" y="${cy - S / 2}" width="${S}" height="${S}" viewBox="${q.x - S / 4} ${q.y - S / 4} ${S / 2} ${S / 2}"><rect class="ve-paper-bg" x="${q.x - S}" y="${q.y - S}" width="${S * 2}" height="${S * 2}"/><use href="#veWorld"/>${gh}<path class="ve-cross" d="M${q.x - S} ${q.y}h${S * 2}M${q.x} ${q.y - S}v${S * 2}"/>${mark(q, sn.k)}</svg><rect class="ve-loupe-o" x="${cx - S / 2}" y="${cy - S / 2}" width="${S}" height="${S}" rx="10"/>`;
    }
    cur.hud.innerHTML = h;
    if (cur.xy) cur.xy.textContent = sn && P && P.in ? fmtPt(sn) : isPlan() ? "– ; – m" : "– ; –";
  }

  /* ---------------- KHUNG HÌNH: gom mọi pointermove về một lần mỗi khung ---------------- */
  function req() { if (cur && !cur.raf) cur.raf = requestAnimationFrame(() => { if (cur) { cur.raf = 0; frame(); } }); }
  function flushFrame() { if (cur && cur.raf) { cancelAnimationFrame(cur.raf); cur.raf = 0; frame(); } }
  function frame() {
    if (!cur || !cur.svg || !cur.svg.isConnected) return;
    if (cur.pinch) { pinchFrame(); return; }
    const d = cur.drag, P = cur.ptr;
    aim();
    if (d && d.moved && P) dragFrame(d, P);
    hud();
  }
  function pinchFrame() {
    const a = [...cur.ptrs.values()]; if (a.length < 2) return;
    const v = V(), p = cur.pinch, m = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 };
    v.z = clamp(p.z * (dist(a[0], a[1]) || 1) / p.d, ZMIN, ZMAX);
    v.x = p.w.x - m.x / v.z; v.y = p.w.y - m.y / v.z;
    applyView(); hud();
  }
  function panTo(d, P) { V().x = d.vx - (P.x - d.sx) / V().z; V().y = d.vy - (P.y - d.sy) / V().z; applyView(); }
  function redrawTouched(d) {
    refreshBoxes();
    d.wires.forEach((id) => { const w = wireById(id); if (w) { routeWire(w); upWire(w); const g = cur.nodes.get(id); g.classList.toggle("is-sel", cur.sel.wires.includes(id)); } });
  }
  function dragFrame(d, P) {
    if (d.type === "pan") { panTo(d, P); return; }
    if (d.type === "pen") return;
    if (d.type === "grip") {
      d.changed = true;
      if (d.g.s) keoCo(d, P);
      else if (d.g.h) { const n = d.g.n, u = dimGeo(n).u, o = (P.w.x - n.x) * u.y - (P.w.y - n.y) * u.x; n.off = V().snap && !P.alt ? Math.round(o / 5) * 5 : r1(o); cur.cao = n.off; upNote(n); cur.nodes.get(n.id).classList.add("is-sel"); }
      else if (d.g.w) { moveSeg(d.g, d.path, P.w); routeWire(d.g.w); upWire(d.g.w); cur.nodes.get(d.g.w.id).classList.add("is-sel"); }
      else if (cur.sn) { moveGrip(d.g, cur.sn); upNote(d.g.n); if (d.g.n.type === "wall") veTuong(); cur.nodes.get(d.g.n.id).classList.add("is-sel"); }
      return;
    }
    if (d.type !== "move") return;
    d.changed = true;
    let dx = P.w.x - d.w0.x, dy = P.w.y - d.w0.y; const on = V().snap && !P.alt, one = cur.sel.syms.length === 1 && !cur.sel.notes.length;
    cur.guides = [];
    if (d.dimOff) { const n = noteById(d.dimOff), g = dimGeo(n), o = (P.w.x - n.x) * g.u.y - (P.w.y - n.y) * g.u.x; n.off = on ? snapG(o) : r1(o); upNote(n); cur.nodes.get(n.id).classList.add("is-sel"); return; }
    if (d.main) {
      const o = d.o[d.main], s = symById(d.main);
      if (cur.simMode === "ladder") { dx = clamp(snapG(o.x + dx), 110, 690) - o.x; dy = rungY(o.y + dy) - o.y; }
      else {
        const ws = one && on ? wallSnap(s.kind, { x: o.x + dx, y: o.y + dy }, o.k, s.id) : null;
        if (ws) { if (ws.rot !== s.rot || ws.co !== (s.k || 1)) { if (ws.co === 1) delete s.k; else s.k = ws.co; s.rot = ws.rot; s.x = ws.x; s.y = ws.y; upSym(s); cur.nodes.get(s.id).classList.add("is-sel"); } dx = ws.x - o.x; dy = ws.y - o.y; }
        else if (on) {
          s.x = snapG(o.x + dx); s.y = snapG(o.y + dy);
          if (!isPlan()) cur.guides = alignPins(s, new Set(cur.sel.syms));
          dx = s.x - o.x; dy = s.y - o.y;
        }
      }
    } else if (on) { dx = snapG(dx); dy = snapG(dy); }
    Object.keys(d.o).forEach((id) => { const s = symById(id); s.x = r1(d.o[id].x + dx); s.y = r1(d.o[id].y + dy); cur.nodes.get(id).setAttribute("transform", `translate(${s.x} ${s.y})`); });
    d.notes.forEach((o) => { const n = noteById(o.id); Object.assign(n, shiftNote(clone(o), dx, dy)); upNote(n); cur.nodes.get(n.id).classList.add("is-sel"); });
    if (d.notes.some((o) => o.type === "wall")) veTuong();
    d.inner.forEach((o) => { const w = wireById(o.id); w.pts = o.pts.map((p) => ({ x: r1(p.x + dx), y: r1(p.y + dy) })); });
    redrawTouched(d);
  }

  /* ---------------- chuột, ngón tay, bút ---------------- */
  function setPtr(e, down) {
    const p = local(e);
    cur.ptr = { x: p.x, y: p.y, w: s2w(p.x, p.y), in: true, touch: e.pointerType !== "mouse", alt: e.altKey, shift: e.shiftKey, down: down != null ? down : !!(cur.ptr && cur.ptr.down) };
  }
  function gripAt(p, tol) { let b = null; grips().forEach((g) => { const q = w2s(g), d = dist(p, q); if (d <= tol && (!b || d < b.d)) b = Object.assign({ d }, g); }); return b; }
  function beginMove(d) {
    const S = cur.sel, ids = new Set(S.syms);
    d.type = "move"; d.o = {}; S.syms.forEach((id) => { const s = symById(id); if (s) d.o[id] = { x: s.x, y: s.y, k: s.k }; });
    d.notes = S.notes.map((id) => clone(noteById(id)));
    const w = cur.state.wires.filter((x) => ids.has(x.a[0]) || ids.has(x.b[0]));
    d.wires = w.map((x) => x.id); d.inner = clone(w.filter((x) => x.pts && ids.has(x.a[0]) && ids.has(x.b[0])).map((x) => ({ id: x.id, pts: x.pts })));
    d.main = d.hit && d.hit.t === "syms" ? d.hit.id : null;
    const n = d.hit && d.hit.t === "notes" && S.notes.length === 1 && !S.syms.length ? noteById(d.hit.id) : null;
    d.dimOff = n && n.type === "dim" ? n.id : null;
  }
  function longPress(d, fn) { clearTimeout(cur.lpT); const c = cur; cur.lpT = setTimeout(() => { if (cur === c && cur.drag === d && !d.moved) { fn(); buzz(); } }, 430); }
  /* Trả bàn phím về cho bản vẽ: nút vừa bấm không giữ phím cách, ô nhập được chốt giá trị. */
  function unfocus() { const a = document.activeElement; if (a && a !== document.body && cur.app.contains(a)) a.blur(); }
  function onDown(e) {
    if (!cur || !cur.svg) return;
    unfocus();
    closeMenu(); measure(); flushFrame();
    const p = local(e), touch = e.pointerType !== "mouse";
    cur.ptrs.set(e.pointerId, p); cur.coarse = touch;
    try { cur.svg.setPointerCapture(e.pointerId); } catch (_) {}
    if (cur.ptrs.size === 2) { // hai ngón: thu phóng + dời khung; món đang vẽ dở vẫn giữ
      const a = [...cur.ptrs.values()], m = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }, d = cur.drag; clearTimeout(cur.lpT);
      if (d) { if (d.changed) { restore(d.pre); renderAll(); } if (d.start) cur.pts.pop(); if (d.type === "wire" && d.fresh) cur.from = null; }
      cur.drag = null; cur.ptr = null; cur.sn = null;
      cur.pinch = { d: dist(a[0], a[1]) || 1, z: V().z, w: s2w(m.x, m.y) }; hud(); return;
    }
    if (cur.ptrs.size > 2) return;
    setPtr(e, true);
    const d = cur.drag = { sx: p.x, sy: p.y, w0: s2w(p.x, p.y), vx: V().x, vy: V().y, touch, moved: false, pre: null, btn: e.button };
    if (e.button === 1 || cur.keys.space || cur.tool === "pan") { e.preventDefault(); d.type = "pan"; return; }
    if (e.button === 2) { d.type = "right"; return; }
    if (cur.ex) { d.type = "pan"; d.hit = hitOf(e); return; }
    aim();
    if (cur.place) { d.type = "place"; hud(); return; }
    if (cur.tool === "wire") {
      d.type = "wire"; if (!cur.from) { cur.from = Object.assign({}, cur.sn); d.fresh = true; cur.mid = []; aim(); } hud(); opt(); return;
    }
    if (cur.tool === "pen") { d.type = "pen"; d.pen = [cur.sn]; return; }
    if (cur.tool === "text") { d.type = "text"; return; }
    if (cur.tool === "dim" && !cur.pts.length) { const g = gripAt(p, touch ? 20 : 9); if (g) { d.type = "grip"; d.g = g; d.pre = snapshot(); return; } }
    if (DRAFT[cur.tool]) { d.type = "draw"; if (!cur.pts.length) { d.start = true; cur.pts.push({ x: cur.sn.x, y: cur.sn.y }); } hud(); opt(); return; }
    /* công cụ Chọn */
    let g = gripAt(p, touch ? 20 : 9);
    if (g && g.s && canWire()) { const c = nearPin(d.w0, (touch ? 13 : 8) / V().z); if (c && dist(p, w2s(c)) < g.d) g = null; } // sát chân nối thì ưu tiên kéo dây
    if (g && g.s) {
      const s = g.s; Object.assign(d, { type: "grip", g, pre: snapshot(), k0: s.k || 1, x0: s.x, y0: s.y, tam: toWorld(s, 50, 38 + (OPENING[s.kind] || 0)) });
      d.wires = cur.state.wires.filter((w) => w.a[0] === s.id || w.b[0] === s.id).map((w) => w.id); return;
    }
    if (g) { d.type = "grip"; d.g = g; d.pre = snapshot(); d.path = g.w ? clone(cur.wp.get(g.w.id)) : null; return; }
    d.hit = hitOf(e);
    const pin = canWire() ? nearPin(d.w0, (touch ? 13 : 8) / V().z) : null;
    if (pin) { d.pin = pin; if (!d.hit) d.hit = { t: "syms", id: pin.id }; }
    const h = d.hit;
    if (h) {
      d.type = "hit"; d.was = cur.sel[h.t].includes(h.id); d.pre = snapshot();
      if (e.shiftKey || e.ctrlKey) { d.type = "none"; toggleSel(h); return; }
      if (h.t === "notes") pickSeg(h.id, d.w0);
      d.prevSel = clone(cur.sel); if (!d.was) setSel({ [h.t]: [h.id], seg: cur.sel.seg }); else { paint(); hud(); }
      if (touch) longPress(d, () => { d.lp = true; if (!d.was) { cur.sel = d.prevSel; toggleSel(h); } else if (selCount() > 1) toggleSel(h); if (!cur.sel[h.t].includes(h.id)) d.type = "none"; toast(`Đang chọn ${selCount()} món. Kéo để dời cả nhóm`); });
      return;
    }
    if (touch) { d.type = "pan"; longPress(d, () => { d.type = "box"; d.lp = true; toast("Kéo để khoanh vùng chọn"); }); } else d.type = "box";
  }
  function pickSeg(id, w) {
    const n = noteById(id); cur.sel.seg = -1; if (!n) return; let b = 1e9;
    segsOf(n).forEach((s, i) => { const q = proj(w, s[0], s[1]); if (q.d < b) { b = q.d; cur.sel.seg = i; } });
  }
  function onMove(e) {
    if (!cur || !cur.svg) return;
    if (cur.ptrs.has(e.pointerId)) cur.ptrs.set(e.pointerId, local(e));
    if (cur.pinch) { req(); return; }
    if (cur.ptrs.size && !cur.ptrs.has(e.pointerId)) return;
    if (!cur.rect) measure();
    const d = cur.drag;
    if (d && d.type === "pen" && e.getCoalescedEvents) { const ev = e.getCoalescedEvents(); (ev.length ? ev : [e]).forEach((c) => { const q = local(c), w = s2w(q.x, q.y), l = d.pen[d.pen.length - 1]; if (dist(w, l) * V().z > 2) d.pen.push({ x: r1(w.x), y: r1(w.y) }); }); }
    setPtr(e);
    if (d && !d.moved && Math.hypot(cur.ptr.x - d.sx, cur.ptr.y - d.sy) > (d.touch ? 9 : 3)) {
      d.moved = true; if (!d.lp) clearTimeout(cur.lpT);
      if (d.type === "hit") {
        if (d.pin && !d.lp && !(d.was && selCount() > 1)) { d.type = "wire"; d.fresh = true; cur.from = d.pin; cur.mid = []; }
        else if (d.hit.t === "wires" && cur.sel.wires.length === 1 && !cur.sel.syms.length) { // kéo thẳng vào thân dây = dời đoạn dây đó
          const w = wireById(d.hit.id), p = cur.wp.get(w.id); let b = null; for (let i = 1; i < p.length; i++) { const q = proj(d.w0, p[i - 1], p[i]); if (!b || q.d < b.d) b = { d: q.d, i }; }
          d.type = "grip"; d.path = clone(p); d.g = { w, i: b.i, hor: Math.abs(p[b.i].y - p[b.i - 1].y) < 0.5 };
        } else beginMove(d);
        placeCtx();
      }
    }
    req();
  }
  function onUp(e) {
    if (!cur || !cur.svg) return;
    const had = cur.ptrs.delete(e.pointerId);
    clearTimeout(cur.lpT);
    if (cur.pinch) { if (cur.ptrs.size < 2) { flushFrame(); cur.pinch = null; cur.ptrs.clear(); save(); } return; }
    const d = cur.drag;
    if (!had || !d) { if (cur.place && cur.place.viaDrag && !d) { measure(); setPtr(e, false); aim(); cur.place.viaDrag = false; if (cur.sn) placeSym(cur.place.kind, cur.sn); } return; }
    setPtr(e); if (cur.raf) cancelAnimationFrame(cur.raf); cur.raf = 0; frame();
    cur.drag = null;
    if (e.type === "pointercancel") { if (d.changed) { restore(d.pre); renderAll(); } if (d.start) cur.pts = []; if (d.type === "wire" && d.fresh) cur.from = null; if (cur.ptr) cur.ptr.in = false; hud(); return; }
    act(d, e);
    if (cur && cur.ptr) { cur.ptr.down = false; if (d.touch) { cur.ptr.in = false; cur.sn = null; } hud(); placeCtx(); }
  }
  function act(d, e) {
    const sn = cur.sn, P = cur.ptr;
    switch (d.type) {
      case "right": if (cur.pts.length || cur.from || cur.place) { if (MULTI[cur.tool] && cur.pts.length > 1) finish(); else cancelDraft(); } else if (cur.tool !== "select") setTool("select"); else setSel({}); return;
      case "place": if (sn) placeSym(cur.place.kind, sn); return;
      case "text": if (sn) askText(sn); return;
      case "pen": if (d.pen.length > 2) { const p = rdp(d.pen, 0.8 / V().z); addNote({ type: "pen", x: 0, y: 0, pts: p, color: cur.penColor, width: cur.penWidth }); } return;
      case "draw": if (!sn) return; if (d.start) { if (d.moved) addPoint(sn); } else if (dbl(d) && MULTI[cur.tool]) finish(); else addPoint(sn); return;
      case "wire": wireUp(d, sn); return;
      case "grip": if (d.changed && snapshot() !== d.pre) { if (d.g.s) nhoCo([symById(d.g.s.id)]); pushUndo(d.pre); after(); } return;
      case "move": if (d.changed && snapshot() !== d.pre) { pushUndo(d.pre); after(); } return;
      case "box": boxUp(d, P); return;
      case "pan": if (d.moved) { save(); return; } if (cur.ex) { exPick(d.hit); return; } if (d.btn === 1 || cur.tool === "pan") return;
        if (dbl(d)) { zoomAt(1.6, d.sx, d.sy); return; } if (selCount()) setSel({}); return;
      case "hit": tapHit(d, e); return;
      default:
    }
  }
  function dbl(d) { const n = Date.now(), l = cur.lastTap; cur.lastTap = { t: n, x: d.sx, y: d.sy }; if (l && n - l.t < 340 && Math.hypot(l.x - d.sx, l.y - d.sy) < 26) { cur.lastTap = null; return true; } return false; }
  function boxUp(d, P) {
    if (!d.moved) { if (selCount()) setSel({}); return; }
    const a = d.w0, b = P.w, q = { x1: Math.min(a.x, b.x), y1: Math.min(a.y, b.y), x2: Math.max(a.x, b.x), y2: Math.max(a.y, b.y) }, cat = P.x < d.sx;
    const ok = (o) => cat ? o.x1 < q.x2 && o.x2 > q.x1 && o.y1 < q.y2 && o.y2 > q.y1 : o.x1 >= q.x1 && o.x2 <= q.x2 && o.y1 >= q.y1 && o.y2 <= q.y2;
    const syms = cur.state.syms.filter((s) => s.kind === "jct" ? s.x > q.x1 && s.x < q.x2 && s.y > q.y1 && s.y < q.y2 : cat ? ok(boxOf(s)) : s.x > q.x1 && s.x < q.x2 && s.y > q.y1 && s.y < q.y2).map((s) => s.id), S = new Set(syms);
    setSel({ syms, notes: cur.state.notes.filter((n) => ok(noteBox(n))).map((n) => n.id), wires: cur.state.wires.filter((w) => S.has(w.a[0]) && S.has(w.b[0])).map((w) => w.id) });
    if (!selCount()) toast("Không có gì trong khung vừa khoanh");
  }
  function wireUp(d, sn) {
    const f = cur.from; if (!f || !sn) return;
    const tool = cur.tool === "wire", self = f.k === "pin" ? sn.k === "pin" && sn.id === f.id && sn.idx === f.idx : dist(f, sn) < 2;
    if (d.fresh && !d.moved) { if (!tool) cur.from = null; opt(); return; } // chạm chọn điểm đầu, chờ điểm sau
    if (sn.k === "pin" || sn.k === "wire") {
      if (self) return;
      if (connect(f, sn, cur.mid)) { cur.from = null; cur.mid = []; } opt(); return;
    }
    if (!tool) { cur.from = null; cur.mid = []; opt(); hud(); toast("Thả vào chấm tròn ở đầu linh kiện hoặc lên một dây khác để nối"); return; }
    if (dbl(d) && cur.mid.length) { finish(); return; }
    const l = cur.mid[cur.mid.length - 1] || f;
    if (dist(l, sn) > 3) cur.mid.push({ x: sn.x, y: sn.y }); opt();
  }
  function tapHit(d, e) {
    const h = d.hit; if (d.lp) return;
    const twice = dbl(d);
    if (!d.was || selCount() > 1) setSel({ [h.t]: [h.id], seg: cur.sel.seg });
    if (h.t === "notes") { const n = noteById(h.id); if (twice && n.type === "text") { askText(n, n); return; } panel(); hud(); return; }
    if (h.t !== "syms") return;
    const s = symById(h.id); if (!s) return;
    if (cur.simMode === "logic" && s.kind === "in") { mutate(() => { s.value = s.value === "1" ? "0" : "1"; }); return; }
    if (cur.simMode === "dc" && s.kind === "dc_switch") { mutate(() => { s.value = s.value === "open" ? "closed" : "open"; }); return; }
    if (cur.simMode === "ladder" && cur.running && /l_no|l_nc/.test(s.kind)) { if (isInput(lname(s))) toggleInput(lname(s)); else toast(`${lname(s)} do chương trình điều khiển, không bấm tay được`); return; }
    if (twice) { openSheet("props"); const i = cur.panel.querySelector('[data-prop="label"]'); if (i) { i.focus(); i.select(); } }
  }
  function onWheel(e) {
    e.preventDefault(); measure(); const p = local(e);
    if (e.shiftKey && !e.ctrlKey) { V().x += (e.deltaY || e.deltaX) / V().z; applyView(); hud(); save(); return; }
    const u = e.deltaMode === 1 ? 16 : 1; zoomAt(Math.exp(-clamp(e.deltaY * u, -240, 240) * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
    if (cur.ptr) { cur.ptr.x = p.x; cur.ptr.y = p.y; req(); }
  }

  /* ---------------- phím tắt ---------------- */
  const HOTKEY = { v: "select", h: "pan", w: "wire", a: "wall", l: "line", p: "pen", b: "rect", e: "ellipse", g: "poly", t: "text", d: "dim", n: "angle" };
  function onKey(e) {
    if (!cur || !cur.svg || !cur.svg.isConnected) return;
    cur.keys.shift = e.shiftKey;
    const t = e.target, tag = (t && t.tagName) || "", len = t && t.id === "veLen";
    if (len) { if (e.key === "Enter") { e.preventDefault(); if (commitLen(t.value)) { t.value = ""; if (!cur.pts.length) t.blur(); } } else if (e.key === "Escape") { t.value = ""; t.blur(); } return; }
    if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
    const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, go = (f) => { e.preventDefault(); f(); };
    if (c) {
      if (k === "z") go(e.shiftKey ? redo : undo); else if (k === "y") go(redo); else if (k === "d") go(() => paste(grab(), 20));
      else if (k === "c" && selCount()) go(() => { clip = grab(); toast("Đã chép"); }); else if (k === "x" && selCount()) go(() => { clip = grab(); delSel(); }); else if (k === "v" && clip) go(() => paste(clip, 20));
      else if (k === "a" && !cur.ex) go(() => { setSel({ syms: cur.state.syms.map((s) => s.id), wires: cur.state.wires.map((w) => w.id), notes: cur.state.notes.map((n) => n.id) }); });
      else if (k === "s") go(() => { save(); flush(); toast("Đã lưu trên máy này"); });
      return;
    }
    if (k === " " && tag !== "BUTTON" && tag !== "A" && tag !== "SUMMARY") { e.preventDefault(); cur.keys.space = true; cur.app.classList.add("is-space"); return; }
    if (k === "escape") { if (cur.sheet || cur.menu || cur.app.querySelector("#veNen:not([hidden])")) { closeMenu(); closeSheet(); } else if (cur.pts.length || cur.from || cur.place || (cur.drag && cur.drag.moved)) cancelDraft(); else if (cur.tool !== "select") setTool("select"); else if (selCount()) setSel({}); else if (cur.full) toggleFull(); return; }
    if (k === "f8") { go(() => doAct("ortho")); return; } if (k === "f9") { go(() => doAct("snap")); return; } if (k === "f7") { go(() => doAct("grid")); return; }
    if (e.altKey || cur.ex) return;
    if (k === "enter") { if (cur.pts.length || cur.from) go(() => finish()); return; }
    if (k.indexOf("arrow") === 0) { if (selCount()) go(() => nudge(k, e.shiftKey ? 1 : G)); return; }
    if (k === "delete" || k === "backspace") { if (k === "backspace" && cur.pts.length > 1) go(backPoint); else if (selCount()) go(delSel); return; }
    if (cur.pts.length && /^[0-9]$/.test(k)) { const i = cur.app.querySelector("#veLen"); if (i) { i.focus(); i.value = ""; } return; }
    if (k === "[") go(() => nacCo(false)); else if (k === "]") go(() => nacCo(true)); else if (k === "r") go(rotateSel); else if (k === "f") go(() => fit()); else if (k === "+" || k === "=") go(() => zoomC(1.25)); else if (k === "-") go(() => zoomC(0.8));
    else if (k === "s" && !cur.ex) go(() => { openSheet("lib"); const q = cur.app.querySelector("#veFind"); if (q) q.focus(); });
    else if (HOTKEY[k] && toolsOf().includes(HOTKEY[k])) go(() => setTool(HOTKEY[k]));
  }
  function backPoint() { if (cur.mid && cur.from && cur.mid.length) cur.mid.pop(); else if (cur.pts.length > 1) cur.pts.pop(); else cancelDraft(); hud(); opt(); }
  const zoomC = (f) => { const r = measure(); zoomAt(f, r.width / 2, r.height / 2); };
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", (e) => { if (!cur || !cur.keys) return; cur.keys.shift = e.shiftKey; if (e.key === " ") { cur.keys.space = false; if (cur.app) cur.app.classList.remove("is-space"); } });
  window.addEventListener("blur", () => { if (cur && cur.keys) { cur.keys = {}; if (cur.app) cur.app.classList.remove("is-space"); } });

  /* ---------------- GIAO DIỆN ---------------- */
  const ICON = {
    select: "<path d='M6 3l12 9-5.5 1L10 19z'/>", pan: "<path d='M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3'/>",
    wire: "<path d='M4 18h7V6h9'/><circle cx='4' cy='18' r='1.6'/><circle cx='20' cy='6' r='1.6'/>", wall: "<path d='M3 5h18v14h-4V9H7v10H3z'/>", line: "<path d='M5 19 19 5'/><circle cx='5' cy='19' r='1.4'/><circle cx='19' cy='5' r='1.4'/>",
    pen: "<path d='m4 20 1-4L16 5l3 3L8 19z'/>", rect: "<rect x='4' y='6' width='16' height='12'/>", ellipse: "<ellipse cx='12' cy='12' rx='9' ry='6.5'/>", poly: "<path d='M3 18 9 6l6 9 6-8'/>", text: "<path d='M5 6h14M12 6v13M9 19h6'/>",
    dim: "<path d='M4 7v10M20 7v10M4 12h16M7 10l-3 2 3 2M17 10l3 2-3 2'/>", angle: "<path d='M4 19h16M4 19 15 6M11 19a8 8 0 0 0-2.4-5.6'/>", lib: "<path d='M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7'/>", more: "<path d='M4 20 14 10'/><rect x='13' y='3' width='8' height='6'/><circle cx='6.5' cy='7' r='3.5'/>",
    undo: "<path d='M9 7 5 11l4 4'/><path d='M5 11h8a5 5 0 0 1 0 10h-2'/>", redo: "<path d='m15 7 4 4-4 4'/><path d='M19 11h-8a5 5 0 0 0 0 10h2'/>", copy: "<rect x='8' y='8' width='11' height='11' rx='1'/><path d='M5 16H4V5h11v1'/>", del: "<path d='M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'/>",
    nen: "<circle cx='12' cy='12' r='8.5'/><path d='M12 3.5a8.5 8.5 0 0 1 0 17z' fill='currentColor'/>", lat: "<path d='M3 12h18M8 8l4-5 4 5M8 16l4 5 4-5'/>", lon: "<path d='M5 12h14M12 5v14'/>", nho: "<path d='M5 12h14'/>",
    rotate: "<path d='M20 12a8 8 0 1 1-3-6M20 4v5h-5'/>", align: "<path d='M3 12h18M6 7v10M12 7v10M18 7v10'/>", props: "<path d='M4 7h9M17 7h3M4 17h3M11 17h9'/><circle cx='15' cy='7' r='2'/><circle cx='9' cy='17' r='2'/>", grid: "<path d='M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18'/>",
    snap: "<path d='M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z'/><path d='M6 8h4M14 8h4'/>", ortho: "<path d='M5 4v15h15'/><path d='M5 13h6v6'/>", fit: "<path d='M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'/>", full: "<path d='M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'/>", menu: "<path d='M5 7h14M5 12h14M5 17h14'/>",
    help: "<circle cx='12' cy='12' r='9'/><path d='M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.8v.1'/>", run: "<path d='M8 5v14l11-7z'/>", stop: "<rect x='6' y='6' width='12' height='12'/>", truth: "<rect x='4' y='4' width='16' height='16' rx='1'/><path d='M4 10h16M4 15h16M12 4v16'/>", fix: "<path d='M4 18 9 7l5 6 6-9'/><path d='M4 21h16'/>", auto: "<path d='M4 6h8v12h8'/><path d='m17 15 3 3-3 3'/>", toggle: "<rect x='3' y='7' width='18' height='10' rx='5'/><circle cx='16' cy='12' r='2.6'/>", probe: "<path d='M4 20 14 10M12 6l6 6 2-2-6-6z'/>"
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" class="ve-ri" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ""}</svg>`;
  const TOOL = { select: ["Chọn", "V", "Chạm vào nét để chọn, kéo để dời"], pan: ["Dời khung", "H", "Kéo để dời khung nhìn"], wire: ["Nối dây", "W", "Chạm chân đầu, rồi chạm chân cuối. Chạm chỗ trống để đặt điểm gấp"], wall: ["Tường", "A", "Chạm từng góc phòng, chạm lại góc đầu để khép kín"], line: ["Nét thẳng", "L", "Kéo một nét, hoặc chạm hai điểm"], pen: ["Phác tay", "P", "Vẽ tự do. Xong bấm Nắn thẳng nếu cần"], rect: ["Hộp", "B", "Kéo từ góc này sang góc kia"], ellipse: ["Tròn", "E", "Kéo khung bao hình tròn"], poly: ["Gấp khúc", "G", "Chạm từng điểm, bấm Xong khi đủ"], text: ["Chữ", "T", "Chạm chỗ muốn ghi"], dim: ["Số đo", "D", "Chạm hai đầu đoạn cần ghi số đo"], angle: ["Góc", "N", "Chạm đỉnh góc, rồi hai cạnh"] };
  const toolsOf = () => cur.ex ? ["select"] : cur.simMode === "ladder" ? ["select", "pan", "text"] : ["select", "pan"].concat(isPlan() ? ["wall", "wire"] : ["wire"], ["line", "pen", "rect", "ellipse", "poly", "angle", "text", "dim"]);
  const MORE = ["line", "pen", "rect", "ellipse", "poly", "angle"];
  function tb(t) { const o = TOOL[t]; return `<button type="button" class="ve-tool" data-draw-tool="${t}" title="${esc(o[0])} (${o[1]}): ${esc(o[2])}" aria-pressed="false">${ic(t)}<span>${esc(o[0])}</span></button>`; }
  function toolsHtml() {
    const T = toolsOf(), out = [tb("select")];
    if (T.includes("pan")) out.push(tb("pan").replace('class="ve-tool"', 'class="ve-tool is-pc"'));
    if (!cur.ex) out.push(`<button type="button" class="ve-tool" data-act="lib" title="Bảng ký hiệu (S)">${ic("lib")}<span>Ký hiệu</span></button>`);
    if (isPlan()) out.push(tb("wall")); if (T.includes("wire")) out.push(isPlan() ? tb("wire").replace('class="ve-tool"', 'class="ve-tool is-pc"') : tb("wire"));
    const m = MORE.filter((t) => T.includes(t));
    if (m.length) out.push(`<div class="ve-more"><button type="button" class="ve-tool ve-more-b" data-act="more" aria-expanded="false">${ic("more")}<span>Vẽ</span></button><div class="ve-more-in">${m.map(tb).join("")}</div></div>`);
    ["text", "dim"].forEach((t) => { if (T.includes(t)) out.push(tb(t)); });
    return out.join("");
  }
  const NAMES = { mcb: "MCB 1P", mccb: "MCCB 3P", rcd: "RCCB/RCBO", fuse: "Cầu chì", spd: "Chống sét SPD", thermal: "Rơ-le nhiệt", disconnector: "Dao cách ly", disconnector_3p: "Dao cách ly 3P", contactor: "Contactor", relay: "Rơ-le trung gian", timer_coil: "Cuộn timer", timer_contact: "Tiếp điểm timer", contact_no: "Tiếp điểm NO", contact_nc: "Tiếp điểm NC", button_no: "Nút nhấn NO", button_nc: "Nút nhấn NC", limit_switch: "Công tắc hành trình", switch: "Công tắc", two_way_switch: "Công tắc cầu thang", intermediate_switch: "Công tắc trung gian", lamp: "Bóng đèn", fluorescent: "Đèn huỳnh quang", led: "LED", motor1: "Động cơ 1 pha", motor3: "Động cơ 3 pha (đơn tuyến)", motor3_6: "Động cơ 3 pha 6 đầu", heater: "Điện trở nhiệt", bell: "Chuông", ceiling_fan: "Quạt trần", socket: "Ổ cắm", ac_source: "Nguồn AC", transformer: "Biến áp", kwh: "Công tơ kWh", ammeter: "Ampe kế", voltmeter: "Vôn kế", wattmeter: "Oát kế", vfd_schem: "Biến tần", plc: "PLC", ground: "Nối đất PE", capacitor_schem: "Tụ điện", res_schem: "Điện trở", inductor: "Cuộn cảm" };
  const SCH = [["Đóng cắt, bảo vệ", "mcb mccb rcd fuse spd thermal disconnector disconnector_3p"], ["Điều khiển", "contactor relay timer_coil contact_no contact_nc timer_contact button_no button_nc limit_switch switch two_way_switch intermediate_switch plc vfd_schem"], ["Tải", "lamp fluorescent led motor1 motor3 motor3_6 heater bell ceiling_fan socket"], ["Nguồn, đo, linh kiện", "ac_source transformer kwh ammeter voltmeter wattmeter ground capacitor_schem res_schem inductor"]];
  const PL = { plan_switch_single: "Công tắc đơn", plan_switch_double: "Công tắc đôi", plan_switch_triple: "Công tắc ba", plan_switch_twoway: "Công tắc 2 chiều", plan_switch_intermediate: "Công tắc trung gian", plan_dimmer_switch: "Công tắc chỉnh sáng", plan_socket_single: "Ổ cắm đơn", plan_socket_double: "Ổ cắm đôi", plan_socket_switch: "Ổ cắm kèm công tắc", plan_socket_emergency: "Ổ cắm nguồn sự cố", plan_ceiling_lamp: "Đèn trần", plan_ceiling_led: "Đèn ốp trần", plan_downlight: "Downlight", plan_fluorescent: "Đèn tuýp", plan_led_strip: "Đèn LED khối", plan_chandelier: "Đèn chùm", plan_pendant: "Đèn treo", plan_wall_lamp: "Đèn tường", plan_mirror_light: "Đèn gương", plan_spotlight: "Spotlight", plan_floodlight: "Đèn pha", plan_garden_lamp: "Đèn sân vườn", plan_exit: "Đèn EXIT", plan_emergency_light: "Đèn khẩn cấp", plan_fan_ceiling: "Quạt trần", plan_exhaust_fan: "Quạt hút", plan_ac_split: "Máy lạnh treo tường", plan_ac_outdoor: "Dàn nóng", plan_water_heater: "Bình nóng lạnh", plan_db: "Tủ điện", plan_meter_box: "Hộp công tơ", plan_junction_box: "Hộp nối", plan_tv: "Điểm TV", plan_telephone: "Điểm điện thoại", plan_motion_sensor: "Cảm biến PIR", plan_smoke_detector: "Đầu báo khói", plan_cctv: "Camera" };
  function groupsOf() {
    const D = window.DIEN_SYMBOLS || {}, m = cur.mode;
    if (m === "so-do") return SCH.map(([n, k]) => [n, k.split(" ").filter((x) => D[x] && K.TERMS[x]).map((x) => ({ key: x, label: NAMES[x] || x, svg: D[x] }))]);
    if (m === "mat-bang") return [["Cửa, nội thất, vệ sinh", K.PLAN.filter((p) => /door|window|stairs|stove|fridge|washer|wc|sink|shower/.test(p.key))], ["Điện mặt bằng", Object.keys(PL).filter((x) => D[x]).map((x) => ({ key: x, label: PL[x], svg: D[x] }))]];
    return [[m === "logic" ? "Cổng và tín hiệu" : m === "ladder" ? "Tiếp điểm, cuộn, timer, bộ đếm" : "Linh kiện DC", K.PALETTES[m === "mo-phong" ? "dc" : m] || []]];
  }
  const LIB_NOTE = { "so-do": "Ký hiệu theo EN 60617 (= IEC 60617), hình lấy từ bộ QElectroTech Elements, giấy phép CC BY 3.0. Số chân theo IEC 60947.", "mat-bang": "Ký hiệu điện mặt bằng theo bảng ký hiệu dùng trong bản vẽ Việt Nam. Vẽ tường bằng công cụ Tường." };
  function libHtml() {
    return `<div class="ve-dock-h"><b>Ký hiệu</b><button type="button" class="ve-x" data-act="close" aria-label="Đóng bảng ký hiệu">×</button></div><input id="veFind" type="search" placeholder="Tìm: đèn, nút, contactor…" aria-label="Tìm ký hiệu" autocomplete="off"><div class="ve-lib-in">${groupsOf().map(([n, a]) => `<section class="ve-g"><p class="ve-group">${esc(n)}</p><div class="ve-palette">${a.map((p) => `<button type="button" class="ve-pal" data-pal="${esc(p.key)}" data-k="${esc(khongDau(p.label + " " + p.key + " " + (PREFIX[p.key] || "")))}" title="${esc(p.label)}"><span class="ve-pal-sym">${p.svg}</span><span>${esc(p.label)}</span></button>`).join("")}</div></section>`).join("")}<p class="ve-mini" id="veNoFind" hidden>Không có ký hiệu nào khớp.</p>${LIB_NOTE[cur.mode] ? `<p class="ve-group-note">${esc(LIB_NOTE[cur.mode])}</p>` : ""}</div>`;
  }
  function findLib(q) {
    const w = khongDau(q).split(/\s+/).filter(Boolean); let n = 0;
    cur.lib.querySelectorAll(".ve-g").forEach((g) => { let c = 0; g.querySelectorAll(".ve-pal").forEach((b) => { const ok = w.every((x) => b.getAttribute("data-k").includes(x)); b.hidden = !ok; if (ok) c++; }); g.hidden = !c; n += c; });
    cur.lib.querySelector("#veNoFind").hidden = n > 0;
  }

  /* Dải tuỳ chọn trên đầu bản vẽ: chỉ hiện thứ công cụ đang dùng cần tới. */
  const dots = (list, on, attr) => `<span class="ve-dots">${list.map(([c, t]) => `<button type="button" class="ve-color${c === on ? " is-on" : ""}${c === PE && attr === "data-wire-color" ? " is-pe" : ""}" ${attr}="${c}" style="background-color:${c}" title="${esc(t)}" aria-label="${esc(t)}"></button>`).join("")}</span>`;
  const PEN_L = [[PENS[0], "Đen"], [PENS[1], "Nâu vàng"], [PENS[2], "Đỏ"], [PENS[3], "Xanh dương"], [PENS[4], "Xanh lá"]];
  function opt() {
    if (!cur || !cur.opt) return;
    const t = cur.tool, P = cur.pts, dang = P.length > 0 || !!cur.from; let h = "", m = "";
    if (cur.place) { m = cur.coarse ? "Chạm hoặc kéo tới chỗ muốn đặt" : "Bấm chỗ muốn đặt. Giữ Shift để đặt nhiều cái"; h = (cur.simMode === "ladder" ? "" : `<span class="ve-seg2 ve-cochon">${btn("nho", "", "co-nho")}<output>${Math.round(cur.place.co * 100)}%</output>${btn("lon", "", "co-lon")}</span>` + btn("rotate", "Xoay", "rotate")) + btn("", "Huỷ", "cancel"); }
    else if (t !== "select" && t !== "pan") {
      m = TOOL[t][2];
      if (t === "wire") { h = dots(COLORS, cur.wireColor, "data-wire-color"); if (cur.from) { m = cur.mid.length ? "Chạm chân cuối để nối, hoặc bấm Xong để kết thúc ở điểm gấp" : "Chạm chân cuối hoặc một dây khác"; h = (cur.mid.length ? btn("", "Xong", "done", "is-main") + btn("", "Lùi 1 điểm", "back") : "") + btn("", "Huỷ", "cancel"); } }
      else if (dang) { const len = t !== "angle"; m = ""; h = (len ? `<label class="ve-len">${t === "rect" || t === "ellipse" ? "Rộng x cao" : "Dài"}<input id="veLen" inputmode="${t === "rect" || t === "ellipse" ? "text" : "decimal"}" enterkeyhint="done" autocomplete="off" placeholder="${t === "rect" || t === "ellipse" ? (isPlan() ? "4x3" : "80x40") : isPlan() ? "3,6" : "100"}">${isPlan() ? "m" : ""}</label><button type="button" class="ve-btn" data-act="len">Đặt</button>` : "") + (MULTI[t] && P.length > 1 ? btn("", "Xong", "done", "is-main") + btn("", "Lùi 1 điểm", "back") : "") + btn("", "Huỷ", "cancel"); }
      else { h = t === "wall" ? `<span class="ve-seg2">${[110, 220].map((v) => `<button type="button" class="ve-btn${cur.wallMm === v ? " is-on" : ""}" data-wall="${v}">${v} mm</button>`).join("")}</span>` : dots(PEN_L, cur.penColor, "data-pen"); }
    }
    const s = (m ? `<span class="ve-opt-m">${esc(m)}</span>` : "") + h;
    if (s === cur.optHtml) return; cur.optHtml = s;
    const foc = document.activeElement && document.activeElement.id === "veLen";
    cur.opt.innerHTML = s; cur.opt.hidden = !s;
    if (foc) { const i = cur.opt.querySelector("#veLen"); if (i) i.focus(); }
  }
  const btn = (i, l, a, c) => `<button type="button" class="ve-btn${c ? " " + c : ""}" data-act="${a}">${i ? ic(i) : ""}<span>${esc(l)}</span></button>`;

  /* Thanh nhanh nổi cạnh món đang chọn: việc hay làm nằm ngay chỗ đang nhìn. */
  function ctxHtml() {
    const S = cur.sel, n = selCount(); if (!n || cur.ex) return "";
    const b = (i, l, a) => `<button type="button" class="ve-cb" data-act="${a}" title="${esc(l)}" aria-label="${esc(l)}">${ic(i)}</button>`;
    const mot = n === 1 && S.syms.length ? symById(S.syms[0]) : null, cao = n === 1 && S.notes.length ? noteById(S.notes[0]) : null;
    const nac = b("nho", "Thu nhỏ ký hiệu ( [ )", "co-nho") + (mot && mot.kind !== "jct" ? `<output class="ve-cs" title="${isPlan() && OPEN_RECT[mot.kind] ? "Bề rộng" : "Cỡ ký hiệu"}">${coTen(mot)}</output>` : "") + b("lon", "Phóng to ký hiệu ( ] )", "co-lon");
    let h = "";
    if (n === 1 && S.syms.length) { const s = symById(S.syms[0]); if (s && s.kind !== "jct") h = (cur.simMode === "ladder" ? "" : nac + b("rotate", "Xoay 90° (R)", "rotate")) + b("copy", "Nhân bản (Ctrl+D)", "copy") + b("props", "Thuộc tính", "props"); }
    else if (n === 1 && S.wires.length) { const w = wireById(S.wires[0]); h = dots(COLORS, w && w.color, "data-wire-color") + (w && w.pts ? b("auto", "Tự đi dây lại", "autowire") : ""); }
    else if (n === 1) { const o = noteById(S.notes[0]); h = (o && o.type === "pen" ? `<button type="button" class="ve-cb is-w" data-act="straight">${ic("fix")}<span>Nắn thẳng</span></button>` : o && o.type === "text" ? nac : cao && cao.type === "dim" ? b("nho", "Hạ thanh đo ( [ )", "cao-giam") + `<output class="ve-cs" title="Khoảng cách từ thanh đo tới vật">${fmtLen(Math.abs(cao.off || 0))}</output>` + b("lon", "Nâng thanh đo ( ] )", "cao-tang") + b("lat", "Lật sang bên kia", "cao-lat") : "") + b("copy", "Nhân bản (Ctrl+D)", "copy") + b("props", "Thuộc tính", "props"); }
    else h = (doiCoDuoc() && coSyms().length ? nac : "") + (S.syms.length > 1 && cur.simMode !== "ladder" ? b("align", "Dàn thẳng hàng", "align") + b("rotate", "Xoay từng cái 90°", "rotate") : "") + b("copy", "Nhân bản cả nhóm", "copy");
    return h + b("del", "Xoá (Delete)", "delete");
  }
  function placeCtx() {
    const c = cur && cur.ctx; if (!c) return;
    const d = cur.drag, off = !selCount() || cur.ex || cur.running || cur.place || cur.tool !== "select" || (d && d.moved) || cur.pinch || (cur.sheet && innerWidth < 1100);
    if (off) { c.hidden = true; return; }
    const h = ctxHtml(); if (h !== cur.ctxHtml) { cur.ctxHtml = h; c.innerHTML = h; }
    c.hidden = false;
    const b = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 }, g = (q) => { b.x1 = Math.min(b.x1, q.x1); b.y1 = Math.min(b.y1, q.y1); b.x2 = Math.max(b.x2, q.x2); b.y2 = Math.max(b.y2, q.y2); };
    cur.sel.syms.forEach((id) => { const s = symById(id); if (s) g(boxOf(s, 6)); }); cur.sel.notes.forEach((id) => { const n = noteById(id); if (n) g(noteBox(n)); });
    cur.sel.wires.forEach((id) => (cur.wp.get(id) || []).forEach((p) => g({ x1: p.x, y1: p.y, x2: p.x, y2: p.y })));
    const a = w2s({ x: b.x1, y: b.y1 }), z = w2s({ x: b.x2, y: b.y2 }), R = cur.rect, w = c.offsetWidth, H = c.offsetHeight, top = cur.opt && !cur.opt.hidden ? 54 : 6;
    let y = a.y - H - 30; if (y < top) y = z.y + 30 + H < R.height ? z.y + 30 : top;
    c.style.transform = `translate(${Math.round(clamp((a.x + z.x) / 2 - w / 2, 6, Math.max(6, R.width - w - 6)))}px,${Math.round(clamp(y, top, Math.max(top, R.height - H - 6)))}px)`;
  }

  /* ---------------- bảng thuộc tính ---------------- */
  const UNIT = { dc_source: ["Điện áp", "V"], dc_r: ["Điện trở", "Ω"], dc_lamp: ["Điện trở bóng", "Ω"], dc_led: ["Điện trở động", "Ω"], l_ton: ["Hẹn giờ", "giây"], l_tof: ["Hẹn giờ", "giây"], l_ctu: ["Đếm tới", "lần"], l_ctd: ["Đếm từ", "lần"] };
  const symName = (s) => (K.ALL[s.kind] || {}).label || NAMES[s.kind] || PL[s.kind] || s.kind;
  const fld = (l, attr, v, u) => `<label class="ve-field">${esc(l)}${u ? ` (${esc(u)})` : ""}<input ${attr} value="${esc(v)}" autocomplete="off"></label>`;
  function panel() {
    if (!cur || !cur.panel) return;
    if (cur.panel.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName) && cur.running) return;
    const S = cur.sel, n = selCount(); let h = "";
    if (cur.ex) h = exHtml();
    else if (cur.showTable) {
      const p = K.ALL[cur.showTable], rows = K.truthTable(cur.showTable) || [];
      h = `<p class="ve-ph">Bảng chân lý ${esc(p ? p.label : "")}</p><table class="ve-table"><thead><tr><th>Vào</th><th>Ra</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.in.join(" ")}</td><td>${r.out}</td></tr>`).join("")}</tbody></table><button type="button" class="ve-btn" data-act="close-table">Đóng bảng</button>`;
    } else if (n > 1) h = `<p class="ve-ph">Đang chọn ${n} món</p><p class="ve-mini">Kéo một món để dời cả nhóm. Phím mũi tên dịch 1 ô, giữ Shift dịch từng chút.</p>`;
    else if (S.syms.length) h = symPanel(symById(S.syms[0]));
    else if (S.wires.length) { const w = wireById(S.wires[0]); if (w) h = `<p class="ve-ph">Dây dẫn</p>${dots(COLORS, w.color, "data-wire-color")}<p class="ve-mini">${esc((COLORS.find((c) => c[0] === w.color) || ["", "Màu tự chọn"])[1])}. Kéo thẳng vào thân dây để dời đoạn dây đó.</p>${w.pts ? `<button type="button" class="ve-btn" data-act="autowire">Tự đi dây lại</button>` : ""}`; }
    else if (S.notes.length) h = notePanel(noteById(S.notes[0]));
    if (!cur.ex && !n && !cur.showTable) h = emptyPanel();
    h += `<div id="veLive">${liveHtml()}</div>`;
    cur.panelIn.innerHTML = h;
  }
  const chom = (s) => { const q = khitTuong(s, s.k || 1); return !!q && (q.co < (s.k || 1) - 0.011 || Math.hypot(q.x - s.x, q.y - s.y) > 1); };
  function symPanel(s) {
    if (!s) return "";
    if (s.kind === "jct") return `<p class="ve-ph">Điểm nối dây</p><p class="ve-mini">Chỗ các dây chạm nhau. Kéo để dời.</p>`;
    const u = UNIT[s.kind], t = /^l_t|^l_ct/.test(s.kind), v = t ? String(s.value || "").split(":").pop() : s.value;
    let h = `<p class="ve-ph">${esc(symName(s))}</p>${fld(cur.simMode === "ladder" ? "Địa chỉ" : "Nhãn", 'data-prop="label"', s.label)}`;
    if (s.kind === "dc_switch") h += `<button type="button" class="ve-btn" data-act="toggle">${s.value === "open" ? "Đang mở. Bấm để đóng" : "Đang đóng. Bấm để mở"}</button>`;
    else if (s.kind === "in") h += `<button type="button" class="ve-btn" data-act="toggle">Đang là ${s.value === "1" ? 1 : 0}. Bấm để đổi</button>`;
    else if (u) h += fld(u[0], `data-prop="value" inputmode="decimal"`, v, u[1]);
    else if (cur.mode === "so-do") h += fld("Thông số, ví dụ 16 A, 2,5 mm²", 'data-prop="value"', s.value);
    if (doiCoDuoc()) {
      const o = isPlan() && OPEN_RECT[s.kind];
      h += o ? fld(s.kind === "p_window" ? "Dài cửa sổ" : "Rộng cửa", 'data-co="m" inputmode="decimal"', lenValue(o[2] * (s.k || 1)), "m") : fld("Cỡ ký hiệu", 'data-co="pt" inputmode="numeric"', Math.round((s.k || 1) * 100), "%");
      h += `<div class="ve-coh">${btn("nho", "Nhỏ hơn", "co-nho")}${btn("lon", "Lớn hơn", "co-lon")}${s.k ? btn("", "Cỡ gốc", "co-goc") : ""}</div><p class="ve-mini">Hoặc kéo một trong 4 góc quanh ký hiệu.</p>${chom(s) ? `<p class="ve-mini">Cửa đang chờm lên góc tường, vách hoặc cửa bên cạnh.</p>${btn("fix", "Làm vừa đoạn tường", "co-khit")}` : ""}${isPlan() ? "" : `<label class="ve-field">Độ dày nét<select data-dam>${[["1", 0.67], ["1,5 (gốc)", 1], ["2", 1.33], ["3", 2], ["4", 2.67]].map(([t, v]) => `<option value="${v}"${(s.net || 1) === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`}`;
    }
    if (K.ALL[s.kind] && K.ALL[s.kind].kind === "gate") h += `<button type="button" class="ve-btn" data-act="truth">Bảng chân lý</button>`;
    const pins = K.termsOf(s); if (cur.mode === "so-do" && pins.length > 1) h += `<p class="ve-mini">Chân: ${pins.map((p) => esc(p.name)).join(" · ")}</p>`;
    return h;
  }
  function notePanel(n) {
    if (!n) return "";
    const ten = { wall: "Tường", line: "Nét thẳng", rect: "Hình chữ nhật", ellipse: "Hình tròn/elip", poly: "Đường gấp khúc", pen: "Nét phác tay", text: "Chữ", dim: "Kích thước", angle: "Góc" }[n.type] || "Nét vẽ", u = isPlan() ? "m" : "mm";
    let h = `<p class="ve-ph">${ten}</p>`;
    if (n.type === "text") h += fld("Nội dung", 'data-note-prop="text"', n.text) + fld("Cỡ chữ", 'data-note-prop="size" type="number" min="8" max="72"', n.size || 16);
    if (n.type === "line" || n.type === "dim") h += fld("Dài", 'data-len="0" inputmode="decimal"', lenValue(Math.hypot(n.x2 - n.x, n.y2 - n.y)), u);
    if (n.type === "dim") h += fld("Thanh đo cách vật", 'data-cao inputmode="decimal"', lenValue(Math.abs(n.off || 0)), u) + `<div class="ve-coh">${btn("nho", "Hạ", "cao-giam")}${btn("lon", "Nâng", "cao-tang")}${btn("lat", "Lật bên", "cao-lat")}</div><p class="ve-mini">Hoặc kéo núm ở giữa thanh đo.</p>`;
    if (n.type === "rect" || n.type === "ellipse") h += fld("Rộng", 'data-wh="x" inputmode="decimal"', lenValue(Math.abs(n.x2 - n.x)), u) + fld("Cao", 'data-wh="y" inputmode="decimal"', lenValue(Math.abs(n.y2 - n.y)), u);
    if (n.type === "rect" && isPlan()) h += `<p class="ve-mini">Diện tích ${fmtArea(Math.abs((n.x2 - n.x) * (n.y2 - n.y)))}</p>`;
    if (n.type === "wall" || n.type === "poly") {
      const sg = segsOf(n), i = clamp(cur.sel.seg == null || cur.sel.seg < 0 ? 0 : cur.sel.seg, 0, sg.length - 1);
      if (sg[i]) h += fld(`Đoạn ${i + 1}/${sg.length} đang chọn, dài`, `data-len="${i}" inputmode="decimal"`, lenValue(dist(sg[i][0], sg[i][1])), u) + `<p class="ve-mini">Chạm vào đoạn khác để đổi chiều dài đoạn đó.</p>`;
      if (n.closed && n.pts.length > 2 && isPlan()) h += `<p class="ve-mini">Diện tích tính theo tim tường: ${fmtArea(areaOf(n.pts))}</p>`;
      if (!n.closed && n.pts.length > 2) h += `<button type="button" class="ve-btn" data-act="close-shape">Khép kín</button>`;
    }
    if (n.type === "wall") { const mm = Math.round((n.t || 11) * (cur.state.scale || 10)); h += `<label class="ve-field">Dày tường<select data-note-prop="tmm">${[...new Set([110, 220, mm])].sort((a, b) => a - b).map((v) => `<option value="${v}"${v === mm ? " selected" : ""}>${v} mm</option>`).join("")}</select></label>`; }
    else if (/line|rect|ellipse|poly|pen/.test(n.type)) h += `<label class="ve-field">Độ dày nét<select data-note-prop="width">${[1, 2, 3, 4].map((v) => `<option value="${v}"${Math.round(n.width || 2) === v ? " selected" : ""}>${v}</option>`).join("")}</select></label>`;
    if (n.type === "pen") h += `<button type="button" class="ve-btn" data-act="straight">Nắn thẳng</button>`;
    return h + dots(PEN_L, n.color, "data-pen");
  }
  function emptyPanel() {
    let h = "";
    if (isPlan()) h = `<p class="ve-ph">Mặt bằng</p><label class="ve-field">Tỉ lệ<select data-scale>${[5, 10, 20].map((v) => `<option value="${v}"${(cur.state.scale || 10) === v ? " selected" : ""}>1 ô nhỏ = ${v * 10} mm</option>`).join("")}</select></label><p class="ve-mini">Phác phòng bằng Tường hoặc Phác tay, sau đó chọn từng đoạn và gõ chiều dài thật.</p>`;
    else if (cur.simMode === "ladder" && !cur.running) h = `<p class="ve-ph">Ladder</p><p class="ve-mini">Bấm Chạy rồi chạm tiếp điểm ngõ vào để thử chương trình. Hai rung cùng cuộn được tính là mắc song song (mạch tự giữ).</p><button type="button" class="ve-btn is-main" data-act="run">Chạy</button>`;
    else if (cur.simMode === "logic") h = `<p class="ve-ph">Logic</p><p class="ve-mini">Chạm ô Vào để đổi 0 và 1. Dây đậm là mức 1.</p>`;
    else if (cur.simMode === "dc") h = `<p class="ve-ph">Mạch DC</p><p class="ve-mini">Chạm công tắc để đóng hoặc mở. Số đo hiện ngay dưới linh kiện.</p>`;
    else if (cur.mode === "so-do") h = `<p class="ve-mini">Chọn một linh kiện, dây hoặc nét vẽ để sửa ở đây.</p>`;
    return h;
  }
  function liveHtml() {
    const s = cur.sim; let h = ""; if (!s || cur.ex) return h;
    if (cur.simMode === "dc") {
      if (s.warning && cur.state.syms.length) h += `<p class="ve-warn">${esc(s.warning)}</p>`;
      const over = (s.parts || []).filter((p) => p.kind === "led" && p.i > 0.03); if (over.length) h += `<p class="ve-warn">LED đang chịu ${fA(over[0].i)}, vượt mức khoảng 20 mA. Tăng điện trở nối tiếp.</p>`;
      if (s.parts && s.parts.length) h += `<p class="ve-ph">Số đo</p><table class="ve-table"><thead><tr><th>Linh kiện</th><th>U</th><th>I</th></tr></thead><tbody>${s.parts.map((p) => { const o = symById(p.id); return `<tr><td>${esc((o && o.label) || (o && symName(o)) || p.kind)}</td><td>${fV(p.v)}</td><td>${fA(p.i)}</td></tr>`; }).join("")}</tbody></table>`;
    } else if (cur.simMode === "ladder" && cur.running) h = ladderLive();
    return h;
  }
  function ladderLive() {
    const s = cur.sim || {}, ins = [...new Set(cur.state.syms.filter((x) => /l_no|l_nc/.test(x.kind)).map(lname))].filter(isInput);
    return `<p class="ve-ph">Ngõ vào</p><div class="ve-inputs">${ins.map((n) => `<button type="button" class="ve-btn${cur.rt.inputs[n] ? " is-on" : ""}" data-in="${esc(n)}">${esc(n)} = ${cur.rt.inputs[n] ? 1 : 0}</button>`).join("") || `<span class="ve-mini">Chưa có tiếp điểm ngõ vào</span>`}</div><p class="ve-ph">Cuộn</p><p class="ve-mini">${Object.keys(s.coils || {}).map((k) => `${esc(k)} = ${s.coils[k]}`).join(" · ") || "Chưa có cuộn"}</p>${Object.keys(s.timers || {}).length + Object.keys(s.counters || {}).length ? `<p class="ve-ph">Timer, bộ đếm</p><p class="ve-mini" id="veTm">${tmText()}</p>` : ""}`;
  }
  const tmText = () => Object.entries(cur.rt.timers || {}).map(([k, v]) => `${esc(k)}: ${num(v.elapsed.toFixed(1))}/${v.preset} s`).concat(Object.entries(cur.rt.counters || {}).map(([k, v]) => `${esc(k)}: ${v.value}/${v.limit}`)).join(" · ");
  function livePanel() { const t = cur.panelIn && cur.panelIn.querySelector("#veLive"); if (!t) return; const h = cur.ex ? "" : ladderLive(); if (h !== cur.liveH) { cur.liveH = h; t.innerHTML = h; } if (cur.ex) { const x = cur.panelIn.querySelector("#veExLive"); if (x) x.innerHTML = ladderLive(); } }

  /* ---------------- trạng thái chung ---------------- */
  function status() {
    if (!cur.statusEl) return; const s = cur.sim, st = cur.state, n = st.syms.filter((x) => x.kind !== "jct").length;
    let m = cur.ex ? cur.ex.def.title + (cur.ex.done ? ": đã sửa xong" : ": tìm chỗ hỏng") : `${n} linh kiện · ${st.wires.length} dây · tự lưu trên máy`, w = false;
    if (!cur.ex && cur.simMode === "dc" && s && s.warning) { m = s.warning; w = true; }
    cur.statusEl.textContent = m; cur.statusEl.classList.toggle("is-warn", w);
  }
  function refreshUi() {
    if (!cur || !cur.app) return;
    cur.app.setAttribute("data-tool", cur.place ? "place" : cur.tool); cur.app.classList.toggle("is-running", cur.running);
    const more = MORE.includes(cur.tool);
    cur.app.querySelectorAll("[data-draw-tool]").forEach((b) => { const on = b.getAttribute("data-draw-tool") === cur.tool && !cur.place; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    const mb = cur.app.querySelector(".ve-more-b"); if (mb) { mb.classList.toggle("is-on", more); mb.innerHTML = ic(more ? cur.tool : "more") + `<span>${more ? esc(TOOL[cur.tool][0]) : "Vẽ"}</span>`; }
    const on = { ortho: cur.ortho, grid: V().grid, snap: V().snap, lib: cur.sheet === "lib" && innerWidth < 1100 };
    Object.keys(on).forEach((k) => cur.app.querySelectorAll(`[data-act="${k}"]`).forEach((b) => { b.classList.toggle("is-on", !!on[k]); b.setAttribute("aria-pressed", !!on[k]); }));
    cur.app.querySelectorAll('[data-act="undo"]').forEach((b) => { b.disabled = !cur.undo.length; }); cur.app.querySelectorAll('[data-act="redo"]').forEach((b) => { b.disabled = !cur.redo.length; });
    const r = cur.app.querySelector(".ve-run"); if (r) { r.innerHTML = ic(cur.running ? "stop" : "run") + `<span>${cur.running ? "Dừng" : "Chạy"}</span>`; r.classList.toggle("is-on", cur.running); }
  }
  function setTool(t, quiet) { if (!cur.svg || !toolsOf().includes(t)) return; cancelDraft(); cur.mid = []; cur.tool = t; if (t !== "select" && selCount()) setSel({}); closeMore(); refreshUi(); aim(); hud(); opt(); placeCtx(); if (!quiet) closeSheet(); }
  function openSheet(n) { if (innerWidth >= 1100 && n !== "help") return; cur.sheet = n; cur.toast.classList.remove("is-on"); cur.app.setAttribute("data-sheet", n); closeMenu(); closeMore(); refreshUi(); placeCtx(); }
  function closeSheet() { if (!cur || !cur.app) return; if (cur.sheet) { cur.sheet = null; cur.app.removeAttribute("data-sheet"); refreshUi(); placeCtx(); } }
  function closeMore() { const m = cur.app && cur.app.querySelector(".ve-more"); if (m) { m.classList.remove("is-open"); m.querySelector(".ve-more-b").setAttribute("aria-expanded", "false"); } }
  const A0 = (t, a) => t && t.getAttribute && t.getAttribute(a);
  function closeNen() { const m = cur && cur.app && cur.app.querySelector("#veNen"); if (!m || m.hidden) return; m.hidden = true; cur.app.querySelector('[data-act="nen"]').setAttribute("aria-expanded", "false"); }
  function closeMenu() { closeNen(); if (cur && cur.menu) { cur.menu = false; cur.menuEl.hidden = true; const b = cur.app.querySelector('[data-act="menu"]'); if (b) b.setAttribute("aria-expanded", "false"); } if (cur) closeMore(); }
  function toggleFull() { cur.full = !cur.full; document.documentElement.classList.toggle("ve-full", cur.full); layout(); }
  function layout() {
    if (!cur || !cur.app) return;
    if (!cur.full) cur.app.style.setProperty("--ve-top", Math.round(cur.app.getBoundingClientRect().top + scrollY) + "px");
    /* Cỡ khung đặt bằng px: để 100% thì mỗi lần dòng trạng thái đổi chữ, trình duyệt tính lại mọi chữ trong bản vẽ. */
    const o = cur.rect, box = cur.svg.parentNode, W = box.clientWidth, H = box.clientHeight;
    if (cur.cw !== W || cur.ch !== H) { cur.cw = W; cur.ch = H; [cur.svg, cur.hud.ownerSVGElement].forEach((s) => { s.style.width = W + "px"; s.style.height = H + "px"; s.setAttribute("width", W); s.setAttribute("height", H); }); }
    measure();
    if (o && V().z && (Math.abs(o.width - cur.rect.width) > 1 || Math.abs(o.height - cur.rect.height) > 1)) { V().x += (o.width - cur.rect.width) / 2 / V().z; V().y += (o.height - cur.rect.height) / 2 / V().z; }
    applyView(); hud();
  }
  window.addEventListener("resize", () => { if (cur && cur.svg && cur.svg.isConnected) layout(); });
  window.addEventListener("hashchange", () => { flush(); if (cur && location.hash.indexOf(cur.route) < 0) leave(); });
  function leave() { stopSim(); flush(); if (cur && cur.ro) cur.ro.disconnect(); document.documentElement.classList.remove("ve-full"); cur = null; }

  /* ---------------- xuất, mở file ---------------- */
  const CSS_X = "text{font-family:Arial,Helvetica,sans-serif}.ve-wire{fill:none;stroke-width:2;stroke-linejoin:round}.ve-wire-pe{fill:none;stroke:#ffd400;stroke-width:2;stroke-dasharray:6 6}.ve-stroke{fill:none;stroke-linejoin:round;stroke-linecap:round}.ve-dim-ext{fill:none;stroke-width:.7}.ve-wall-o{fill:none;stroke-linejoin:miter}.ve-wall-i{fill:none;stroke:#fff;stroke-linejoin:miter}.ve-opening{fill:#fff;stroke:none}.ve-jct{fill:#111}.ve-sym-label{font-size:11px;font-weight:700;fill:#111}.ve-val{font-size:10px;fill:#1d4ed8}.ve-area{font-size:12px;fill:#444}.ve-rail,.ve-rung{fill:none;stroke:#111;stroke-width:1.5}.ve-rung.is-empty{display:none}";
  function svgString() {
    const b = contentBox(), p = 24, w = Math.ceil(b.x2 - b.x1 + p * 2), h = Math.ceil(b.y2 - b.y1 + p * 2), g = cur.world.cloneNode(true);
    g.removeAttribute("transform"); g.querySelectorAll(".ve-hit,.ve-cua-hit,.ve-sym-hit,.ve-wire-hit,.ve-edge-hit,.ve-text-hit,.ve-jct-hit,.ve-term-dot").forEach((n) => n.remove());
    return { w, h, s: `<svg xmlns="${NS}" viewBox="${Math.floor(b.x1 - p)} ${Math.floor(b.y1 - p)} ${w} ${h}" width="${w}" height="${h}"><style>${CSS_X}</style><rect x="${Math.floor(b.x1 - p)}" y="${Math.floor(b.y1 - p)}" width="${w}" height="${h}" fill="#fff"/>${new XMLSerializer().serializeToString(g)}</svg>` };
  }
  function download(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  const fname = (x) => `ban-ve-${cur.mode}.${x}`;
  function trong() { if (contentBox().empty) { toast("Bản vẽ đang trống"); return true; } return false; }
  function exportSvg() { if (!trong()) download(fname("svg"), new Blob([svgString().s], { type: "image/svg+xml;charset=utf-8" })); }
  function exportPng() {
    if (trong()) return; const o = svgString(), k = Math.min(3, 4096 / Math.max(o.w, o.h)), img = new Image(), name = fname("png");
    img.onload = () => { const c = document.createElement("canvas"); c.width = Math.round(o.w * k); c.height = Math.round(o.h * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob((b) => { if (b) download(name, b); else toast("Không tạo được ảnh PNG"); }); };
    img.onerror = () => toast("Không tạo được ảnh PNG"); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(o.s);
  }
  function openJson(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result); if (!Array.isArray(d.syms) || !Array.isArray(d.wires)) throw 0;
        if (d.mode && d.mode !== cur.mode) { toast("File này thuộc chế độ " + ((Object.values(INFO).find((i) => i.mode === d.mode) || {}).label || d.mode)); return; }
        const v = cur.state.view, m = migrate(Object.assign(d, { v: d.v || 2 }), cur.mode); let ok = true;
        const so = (x) => Number.isFinite(x.x) && Number.isFinite(x.y);
        m.syms = m.syms.filter((s) => s && s.id && so(s) && (K.ALL[s.kind] || (window.DIEN_SYMBOLS || {})[s.kind])); ok = m.syms.length > 0 || m.notes.length > 0;
        const ids = new Set(m.syms.map((s) => s.id)); m.wires = m.wires.filter((w) => w && w.a && w.b && ids.has(w.a[0]) && ids.has(w.b[0]));
        if (!ok) throw 0;
        mutate(() => { Object.assign(cur.state, { syms: m.syms, wires: m.wires, notes: m.notes, seq: m.seq, scale: m.scale, name: m.name }); cur.state.view = v; cur.sel = noSel(); });
        fit(); toast("Đã mở bản vẽ. Bấm Hoàn tác để quay lại bản cũ");
      } catch (_) { toast("File này không phải bản vẽ hợp lệ"); }
    };
    r.readAsText(file);
  }

  /* ---------------- lệnh ---------------- */
  function doAct(a, el) {
    const S = cur.sel;
    switch (a) {
      case "undo": undo(); break; case "redo": redo(); break;
      case "copy": paste(grab(), 20); break; case "delete": delSel(); break; case "rotate": rotateSel(); break; case "co-nho": nacCo(false); break; case "co-lon": nacCo(true); break; case "cao-giam": nacCao(-5); break; case "cao-tang": nacCao(5); break; case "cao-lat": datCao((n) => -(n.off || 24)); break; case "co-khit": mutate(() => coSyms().forEach((s) => datCo(s, s.k || 1))); break; case "co-goc": mutate(() => coSyms().forEach((s) => datCo(s, 1))); nhoCo(coSyms()); break; case "align": alignSel(); break;
      case "props": openSheet("props"); break; case "lib": if (cur.sheet === "lib") closeSheet(); else openSheet("lib"); break; case "close": closeSheet(); break;
      case "help": openSheet("help"); break; case "cancel": cancelDraft(); break; case "done": finish(); break; case "back": backPoint(); break;
      case "len": { const i = cur.opt.querySelector("#veLen"); if (i && commitLen(i.value)) i.value = ""; break; }
      case "more": { const m = el.closest(".ve-more"), o = m.classList.toggle("is-open"); el.setAttribute("aria-expanded", o); break; }
      case "nen": { const m = cur.app.querySelector("#veNen"), mo = m.hidden; closeMenu(); m.hidden = !mo; el.setAttribute("aria-expanded", mo); apNen(); break; }
      case "menu": closeNen(); cur.menu = cur.menuEl.hidden; cur.menuEl.hidden = !cur.menu; el.setAttribute("aria-expanded", cur.menu); break;
      case "ortho": cur.ortho = !cur.ortho; toast(cur.ortho ? "Khoá ngang, dọc: bật" : "Khoá ngang, dọc: tắt"); break;
      case "grid": V().grid = !V().grid; applyView(); save(); break; case "snap": V().snap = !V().snap; toast(V().snap ? "Bắt điểm: bật" : "Bắt điểm: tắt"); save(); break;
      case "zoomin": zoomC(1.25); break; case "zoomout": zoomC(0.8); break; case "fit": fit(); break; case "full": toggleFull(); break;
      case "svg": exportSvg(); break; case "png": exportPng(); break; case "json": download(fname("json"), new Blob([JSON.stringify(cur.state, null, 2)], { type: "application/json;charset=utf-8" })); break; case "json-open": cur.app.querySelector("#veFile").click(); break;
      case "clear": if (!contentBox().empty || cur.state.syms.length) { mutate(() => { cur.state.syms = []; cur.state.wires = []; cur.state.notes = []; }); toast("Bản vẽ trống. Bấm Hoàn tác để lấy lại"); } break;
      case "run": if (cur.running) stopSim(); else startSim(); break;
      case "truth": { const s = symById(S.syms[0]); cur.showTable = s ? s.kind : null; panel(); break; } case "close-table": cur.showTable = null; panel(); break;
      case "toggle": { const s = symById(S.syms[0]); if (s) mutate(() => { s.value = s.kind === "in" ? (s.value === "1" ? "0" : "1") : s.value === "open" ? "closed" : "open"; }); break; }
      case "autowire": { const w = wireById(S.wires[0]); if (w) mutate(() => { delete w.pts; cur.wk.delete(w.id); }); break; }
      case "straight": { const n = noteById(S.notes[0]); if (n) straighten(n); break; }
      case "close-shape": { const n = noteById(S.notes[0]); if (n) mutate(() => { n.closed = true; }); break; }
      case "ex-probe": exProbe(); break; case "ex-fix": exFix(); break; case "ex-reset": exOpen(cur.ex.def.id); break; case "ex-hint": cur.ex.hint = true; panel(); break;
      default:
    }
    refreshUi();
  }
  function onClick(e) {
    if (!cur) return;
    const t = e.target.closest("[data-nen-c],[data-luoi-c],[data-pal],[data-act],[data-wire-color],[data-pen],[data-wall],[data-draw-tool],[data-calc-run],[data-ex-open],[data-in]");
    if (A0(t, "data-nen-c")) { doiNen({ n: A0(t, "data-nen-c") }); return; }
    if (A0(t, "data-luoi-c")) { const l = A0(t, "data-luoi-c"); if ((l !== "tat") !== !!V().grid) doAct("grid", t); if (l !== "tat") doiNen({ l }); else apNen(); return; }
    if (!(t && t.getAttribute("data-act") === "nen") && !e.target.closest("#veNen")) closeNen();
    if (cur.menu && !(t && (t.getAttribute("data-act") === "menu" || cur.menuEl.contains(t)))) closeMenu();
    if (!t) return; const A = (k) => t.getAttribute(k);
    if (A("data-calc-run")) { calcRun(A("data-calc-run")); return; }
    if (A("data-pal")) { if (cur.place && cur.place.viaDrag) cur.place = null; startPlace(A("data-pal")); return; }
    if (A("data-draw-tool")) { setTool(A("data-draw-tool")); return; }
    if (A("data-wall")) { cur.wallMm = Number(A("data-wall")); opt(); return; }
    if (A("data-wire-color")) { cur.wireColor = A("data-wire-color"); const w = cur.sel.wires.map(wireById).filter(Boolean); if (w.length) mutate(() => w.forEach((x) => { x.color = cur.wireColor; })); opt(); placeCtx(); return; }
    if (A("data-pen")) { cur.penColor = A("data-pen"); const n = cur.sel.notes.map(noteById).filter(Boolean); if (n.length) mutate(() => n.forEach((x) => { x.color = cur.penColor; })); opt(); return; }
    if (A("data-ex-open")) { exOpen(A("data-ex-open")); return; }
    if (A("data-in")) { toggleInput(A("data-in")); return; }
    const a = A("data-act"); if (cur.menuEl && cur.menuEl.contains(t)) closeMenu(); doAct(a, t);
  }
  function onChange(e) {
    const t = e.target, A = (k) => (t.getAttribute ? t.getAttribute(k) : null); if (!cur) return;
    if (t.id === "veMode") { location.hash = "#/" + t.value; return; }
    if (t.id === "veFile") { if (t.files[0]) openJson(t.files[0]); t.value = ""; return; }
    if (t.hasAttribute && t.hasAttribute("data-scale")) { const v = Number(t.value), o = cur.state.scale || 10; mutate(() => { cur.state.scale = v; cur.state.notes.forEach((n) => { if (n.type === "wall") n.t = r1((n.t || 11) * o / v); }); }); return; }
    const n = noteById(cur.sel.notes[0]), s = symById(cur.sel.syms[0]);
    if (A("data-len") != null && n) { const L = parseLen(t.value); if (L) mutate(() => setLen(n, Number(A("data-len")), L)); else { toast("Chiều dài phải là số lớn hơn 0"); panel(); } return; }
    if (A("data-cao") != null && n) { const v = String(t.value).trim() === "0" ? 0 : parseLen(t.value); if (v == null) { toast("Nhập một số từ 0 trở lên"); panel(); return; } datCao((m) => (m.off < 0 ? -v : v)); return; }
    if (A("data-wh") && n) { const L = parseLen(t.value), k = A("data-wh"); if (L) mutate(() => { if (k === "x") n.x2 = r1(n.x + L * (n.x2 < n.x ? -1 : 1)); else n.y2 = r1(n.y + L * (n.y2 < n.y ? -1 : 1)); }); else { toast("Kích thước phải là số lớn hơn 0"); panel(); } return; }
    if (A("data-note-prop") && n) { const k = A("data-note-prop"), v = t.value; mutate(() => { if (k === "tmm") n.t = r1(Number(v) / (cur.state.scale || 10)); else if (k === "text") { if (v.trim()) n.text = v.trim(); } else n[k] = clamp(parseFloat(v) || (k === "size" ? 16 : 2), k === "size" ? 8 : 0.5, k === "size" ? 72 : 6); }); return; }
    if (A("data-dam") != null && s) { const v = Number(t.value); mutate(() => { if (v === 1) delete s.net; else s.net = v; }); return; }
    if (A("data-co") && s) {
      const m = A("data-co") === "m", v = m ? parseLen(t.value) : parseFloat(String(t.value).replace(",", ".")), k = m ? v / OPEN_RECT[s.kind][2] : v / 100;
      if (!(k > 0)) { toast("Nhập một số lớn hơn 0"); panel(); return; }
      if (k < CO_MIN || k > CO_MAX) toast(m ? `Bề rộng từ ${lenValue(OPEN_RECT[s.kind][2] * CO_MIN)} đến ${lenValue(OPEN_RECT[s.kind][2] * CO_MAX)} m` : `Cỡ từ ${CO_MIN * 100} đến ${CO_MAX * 100}%`);
      mutate(() => datCo(s, k)); const m2 = symById(s.id); nhoCo([m2]); if (m && (m2.k || 1) < Math.min(k, CO_MAX) - 0.02) toast(hetCho(m2)); panel(); return;
    }
    if (A("data-prop") && s) {
      const k = A("data-prop"); let v = t.value.trim();
      if (k === "value" && UNIT[s.kind]) { const x = parseFloat(v.replace(",", ".")); if (!(x > 0)) { toast("Nhập một số lớn hơn 0"); panel(); return; } v = /^l_/.test(s.kind) ? lname(s) + ":" + x : String(x); }
      mutate(() => { s[k] = v; if (k === "label" && /^l_t|^l_ct/.test(s.kind)) s.value = v + ":" + String(s.value).split(":").pop(); });
    }
  }
  function onInput(e) {
    if (!cur) return;
    if (e.target.id === "veFind") { findLib(e.target.value); return; }
    if (e.target.getAttribute && e.target.getAttribute("data-field")) { const c = e.target.closest("[data-calc]"); if (c) calcRun(c.getAttribute("data-calc")); }
  }

  /* ---------------- máy tính điện ---------------- */
  function calcsHtml() {
    return `<div class="ve-calc-grid">${K.CALCS.map((c) => `<section class="ve-calc" data-calc="${c.id}"><h2>${esc(c.label)}</h2><p class="ve-mini">${esc(c.hint)}</p><div class="ve-calc-fields">${c.fields.map((f) => { const dv = (CALC_DEF[c.id] || {})[f.k] || ""; return `<label class="ve-field">${esc(f.l)}${f.u ? " (" + esc(f.u) + ")" : ""}${f.type === "select" ? `<select data-field="${f.k}">${f.options.map((o) => `<option value="${esc(o)}"${o === dv ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>` : `<input data-field="${f.k}" type="number" inputmode="decimal" step="any" value="${esc(dv)}">`}</label>`; }).join("")}</div><div class="ve-calc-out" data-out="${c.id}" aria-live="polite"></div><p class="ve-mini">Ví dụ: ${esc(c.example)}</p></section>`).join("")}</div>`;
  }
  function calcRun(id) {
    const c = K.CALCS.find((x) => x.id === id), card = c && cur.el.querySelector(`[data-calc="${id}"]`); if (!card) return; const v = {};
    card.querySelectorAll("[data-field]").forEach((i) => { v[i.getAttribute("data-field")] = i.value; });
    const r = c.run(v); card.querySelector(".ve-calc-out").innerHTML = r.error ? `<p class="ve-warn">${esc(r.error)}</p>` : (r.out || []).map(([k, x]) => `<p><b>${esc(k)}</b> = ${esc(String(x).replace(/(\d)\.(\d)/g, "$1,$2"))}</p>`).join("");
  }

  /* ---------------- bài tập tìm lỗi: đo trên mạch hỏng thật rồi chỉ ra chỗ hỏng ---------------- */
  const exKey = (id) => "whindel_drawing_exercise_" + id;
  const exSaved = (id) => { try { return JSON.parse(localStorage.getItem(exKey(id)) || "{}") || {}; } catch (_) { return {}; } };
  function exName(id) { const s = symById(id); if (s) return s.label || symName(s); const w = wireById(id); if (!w) return ""; const n = (e) => { const q = symById(e[0]); return q ? q.label || symName(q) : ""; }; return `Dây ${n(w.a)} đến ${n(w.b)}`; }
  function exHtml() {
    const x = cur.ex, e = x.def;
    return `<div class="ve-ex-list">${K.EXERCISES.map((o, i) => { const s = exSaved(o.id).stars || 0; return `<button type="button" class="ve-ex-b${o.id === e.id ? " is-on" : ""}" data-ex-open="${o.id}"><b>${i + 1}. ${esc(o.title)}</b><span>${s ? `<i aria-label="${s} trên 3 sao">${"★".repeat(s)}${"☆".repeat(3 - s)}</i>` : esc(o.level)}</span></button>`; }).join("")}</div>
      <p class="ve-ph">${x.done ? "Đã sửa xong" : "Tìm chỗ hỏng"}</p><p class="ve-mini">${x.done ? esc(e.explain) : e.mode === "ladder" ? "Bấm Chạy, chạm I0.0 để đóng rồi mở lại và xem Q0.0 có giữ không. Sau đó chạm vào phần tử bạn nghi bị sai." : "Chạm linh kiện hoặc dây trên mạch để đo, rồi kết luận chỗ hỏng."}</p>
      ${x.pick ? `<p class="ve-ex-pick">Đang chọn: <b>${esc(exName(x.pick))}</b></p>` : ""}${x.msg ? `<p class="ve-ex-msg${x.done ? " is-ok" : ""}" role="status">${esc(x.msg)}</p>` : ""}
      <div class="ve-inputs">${x.done ? "" : `${e.mode === "dc" ? `<button type="button" class="ve-btn" data-act="ex-probe"${x.pick ? "" : " disabled"}>${ic("probe")}<span>Đo ở đây</span></button>` : ""}<button type="button" class="ve-btn is-main" data-act="ex-fix"${x.pick ? "" : " disabled"}>Hỏng ở đây</button><button type="button" class="ve-btn" data-act="ex-hint">Gợi ý</button>`}<button type="button" class="ve-btn" data-act="ex-reset">Làm lại</button></div>${x.hint && !x.done ? `<p class="ve-warn">${esc(e.hint)}</p>` : ""}<div id="veExLive">${cur.running ? ladderLive() : ""}</div>`;
  }
  function exOpen(id) {
    const e = K.EXERCISES.find((x) => x.id === id) || K.EXERCISES[0]; stopSim(); cancelDraft();
    cur.ex = { def: e, pick: null, done: false, tries: 0, msg: "", hint: false }; cur.simMode = e.mode; cur.rt = newRt(); cur.sel = noSel(); cur.undo = []; cur.redo = [];
    cur.state = { v: 3, mode: "bai-tap", seq: 100, name: e.title, syms: clone(e.setup).map((s) => Object.assign({ rot: 0, value: "", label: "" }, s)), wires: clone(e.wires), notes: [], view: cur.state.view };
    cur.wp = new Map(); cur.wk = new Map(); cur.railHtml = ""; cur.gRail.innerHTML = ""; const b = cur.app.querySelector(".ve-run"); if (b) b.hidden = e.mode !== "ladder";
    renderAll(); runSim(); fit(true); panel(); refreshUi();
  }
  function exPick(h) {
    if (!h || h.t === "notes") return; const s = h.t === "syms" && symById(h.id);
    if (s && cur.simMode === "ladder" && cur.running && /l_no|l_nc/.test(s.kind) && isInput(lname(s))) { cur.ex.pick = h.id; toggleInput(lname(s)); }
    cur.ex.pick = h.id; cur.ex.msg = ""; setSel({ [h.t]: [h.id] }); if (cur.simMode === "dc") exProbe();
  }
  function exProbe() {
    const x = cur.ex, st = simState(), id = x.pick; if (!id) return; const w = wireById(id), e = w ? [w.a, w.b] : [[id, 0], [id, 1]];
    const o = K.solveDC({ syms: st.syms.concat([{ id: "vom", kind: "dc_voltmeter", value: "" }]), wires: st.wires.concat([{ id: "p1", a: ["vom", 0], b: e[0] }, { id: "p2", a: ["vom", 1], b: e[1] }]) });
    const v = o.parts.find((p) => p.id === "vom"), i = o.parts.find((p) => p.id === (w ? w.a[0] : id));
    x.msg = w ? `Vôn kế giữa hai đầu dây: ${fV(v ? v.v : 0)}. Dây lành thì hai đầu gần như bằng áp (0 V).` : `U hai đầu ${exName(id)}: ${fV(v ? v.v : 0)}, dòng ${fA(i ? i.i : 0)}.`;
    panel();
  }
  function exFix() {
    const x = cur.ex, f = x.def.fault; if (!x.pick) return; x.tries++;
    if (x.pick !== f.id) { x.msg = `${exName(x.pick)} không hỏng. Đo thêm rồi thử lại.`; panel(); return; }
    x.done = true; const s = symById(f.id); if (f.type === "sym" && s) { if (K.ALL[f.fix]) s.kind = f.fix; else s.value = f.fix; }
    const stars = Math.max(1, 4 - x.tries - (x.hint ? 1 : 0)), old = exSaved(x.def.id);
    try { localStorage.setItem(exKey(x.def.id), JSON.stringify({ stars: Math.max(stars, old.stars || 0), done: true, attempts: (old.attempts || 0) + x.tries })); } catch (_) {}
    x.msg = `Đúng. Bạn được ${stars}/3 sao.`; renderAll(); runSim(); panel();
  }

  /* ---------------- dựng trang ---------------- */
  const HELP = [["Trên điện thoại", [["Dời khung nhìn", "kéo chỗ trống, hoặc kéo hai ngón"], ["Thu phóng", "chụm hai ngón; chạm đúp chỗ trống để phóng"], ["Khoanh vùng", "giữ chỗ trống rồi kéo"], ["Chọn thêm món", "giữ ngón tay trên món đó"], ["Nâng, hạ thanh đo", "chạm số đo rồi kéo núm ở giữa, hoặc bấm dấu trừ, dấu cộng"], ["Đổi cỡ ký hiệu", "chạm ký hiệu rồi kéo một góc, hoặc bấm dấu trừ, dấu cộng"], ["Ngắm chính xác", "giữ và rê ngón tay, xem kính lúp, rồi nhấc tay"]]], ["Trên máy tính", [["Dời khung nhìn", "giữ phím cách hoặc nút giữa chuột rồi kéo"], ["Thu phóng", "lăn chuột; F để vừa khung"], ["Khoanh vùng", "kéo sang phải: lấy món nằm trọn; kéo sang trái: lấy cả món chạm khung"], ["Khoá ngang, dọc", "giữ Shift khi vẽ, hoặc F8"], ["Bỏ bắt điểm tạm thời", "giữ Alt; F9 để bật tắt"], ["Gõ kích thước", "đang vẽ thì gõ số rồi Enter"], ["Nâng, hạ thanh đo", "chọn số đo rồi kéo núm ở giữa, hoặc phím [ và ]"], ["Đổi cỡ ký hiệu", "chọn rồi kéo một góc, hoặc phím [ và ]"], ["Cỡ ký hiệu khi đặt", "tự lấy theo ký hiệu và nét đang có; đổi bằng phím [ và ]"], ["Đặt nhiều ký hiệu", "giữ Shift khi bấm đặt"], ["Kết thúc, huỷ", "Enter hoặc chuột phải; Esc"]]]];
  function render(route, viewEl) {
    if (cur) leave();
    const info = INFO[route] || INFO["ve-so-do"], mode = info.mode, calc = mode === "tinh-toan"; if (!INFO[route]) route = "ve-so-do";
    cur = {
      route, mode, el: viewEl, simMode: { "mo-phong": "dc", logic: "logic", ladder: "ladder" }[mode] || null, state: calc || mode === "bai-tap" ? { syms: [], wires: [], notes: [], seq: 1, view: { grid: true, snap: true } } : load(mode),
      sel: noSel(), undo: [], redo: [], tool: "select", place: null, coNho: {}, pts: [], from: null, mid: [], drag: null, ptr: null, sn: null, guides: [], ptrs: new Map(), pinch: null, keys: {}, raf: 0,
      wp: new Map(), wk: new Map(), nodes: new Map(), boxes: [], idx: new Map(), rt: newRt(), sim: null, running: false, showTable: null, ex: mode === "bai-tap" ? { def: K.EXERCISES[0] } : null,
      wireColor: COLORS[0][0], penColor: mode === "mat-bang" ? PENS[0] : PENS[1], penWidth: 2, wallMm: 110, ortho: false, sheet: null, menu: false, full: false, coarse: matchMedia("(pointer: coarse)").matches
    };
    if (cur.simMode === "ladder") cur.state.syms.forEach((s) => { s.y = rungY(s.y); s.x = clamp(s.x, 110, 690); });
    document.title = info.label + " · Bàn vẽ điện · wh indel";
    const nav = `<nav class="ve-tabs" aria-label="Chế độ bàn vẽ">${Object.keys(INFO).map((r) => `<a class="ve-tab${r === route ? " is-on" : ""}" href="#/${r}"${r === route ? ' aria-current="page"' : ""}>${esc(INFO[r].label)}</a>`).join("")}</nav>`;
    const pick = `<label class="ve-modes"><span class="sr-only">Chế độ bàn vẽ</span><select id="veMode">${Object.keys(INFO).map((r) => `<option value="${r}"${r === route ? " selected" : ""}>${esc(INFO[r].label)}</option>`).join("")}</select></label>`;
    const ib = (i, l, a, x) => `<button type="button" class="ve-ib" data-act="${a}" title="${esc(l)}" aria-label="${esc(l)}"${x || ""}>${ic(i)}</button>`;
    const mi = (l, a, k) => `<button type="button" data-act="${a}">${esc(l)}${k ? `<kbd>${k}</kbd>` : ""}</button>`, ex = !!cur.ex, sk = (k, l, t) => `<button type="button" class="ve-sb" data-act="${k}" title="${esc(t)}">${ic(k)}<span>${l}</span></button>`;
    const safe = `<p class="ve-safe">${esc(SAFE)}</p>`;
    if (calc) {
      viewEl.innerHTML = `<section class="ve-app is-calc"><header class="ve-bar"><h1 class="sr-only">Bàn vẽ điện: ${esc(info.label)}</h1>${pick}${nav}</header><div class="ve-tool-body">${calcsHtml()}</div>${safe}</section>`;
      cur.calcEl = viewEl.querySelector(".ve-app"); cur.calcEl.addEventListener("click", onClick); cur.calcEl.addEventListener("change", onChange); cur.calcEl.addEventListener("input", onInput);
      K.CALCS.forEach((c) => calcRun(c.id)); return;
    }
    viewEl.innerHTML = `<section class="ve-app" data-mode="${mode}" data-tool="select">
      <header class="ve-bar"><h1 class="sr-only">Bàn vẽ điện: ${esc(info.label)}</h1>${pick}${nav}<div class="ve-bar-r">${cur.simMode === "ladder" || ex ? `<button type="button" class="ve-btn ve-run" data-act="run"></button>` : ""}${ex ? "" : ib("undo", "Hoàn tác (Ctrl+Z)", "undo") + ib("redo", "Làm lại (Ctrl+Y)", "redo")}${ib("nen", "Nền bản vẽ", "nen", ' aria-expanded="false" aria-controls="veNen"')}${ib("full", "Toàn màn hình", "full")}${ib("menu", "Tệp và trợ giúp", "menu", ' aria-expanded="false"')}</div>
        <div class="ve-menu" id="veMenu" hidden>${ex ? "" : mi("Mở bản vẽ (.json)", "json-open") + mi("Lưu ra file (.json)", "json") + mi("Tải ảnh PNG", "png") + mi("Tải SVG", "svg") + mi("Xoá trắng bản vẽ", "clear") + "<hr>"}${mi("Lưới", "grid", "F7")}${mi("Vừa khung", "fit", "F")}${mi("Cách dùng, phím tắt, an toàn", "help")}</div>${nenHtml()}</header>
      <div class="ve-main"><div class="ve-tools" role="toolbar" aria-label="Công cụ vẽ">${toolsHtml()}</div>
        ${ex ? "" : `<aside class="ve-dock ve-lib" id="veLib" aria-label="Bảng ký hiệu">${libHtml()}</aside>`}
        <div class="ve-canvas"><svg id="veSvg" xmlns="${NS}" role="application" aria-label="Bàn vẽ ${esc(info.label)}"><defs><pattern id="veGridMinor" patternUnits="userSpaceOnUse"><path class="ve-grid-minor"/></pattern><pattern id="veGridMajor" patternUnits="userSpaceOnUse"><path class="ve-grid-major"/></pattern></defs><rect class="ve-paper-bg" width="100%" height="100%"/><rect class="ve-grid-a" width="100%" height="100%" fill="url(#veGridMinor)"/><rect class="ve-grid-b" width="100%" height="100%" fill="url(#veGridMajor)"/><g id="veWorld"><g id="veRail"></g><g id="veTuong"></g><g id="veNote"></g><g id="veWire"></g><g id="veSym"></g><g id="veChu"></g></g></svg><svg id="veHudSvg" aria-hidden="true"><g id="veHud"></g></svg>
          <p class="ve-empty">${isPlan() ? "Bản vẽ trống. Chọn Tường để vẽ phòng đầu tiên." : "Bản vẽ trống. Mở Ký hiệu để đặt linh kiện đầu tiên."}</p><div class="ve-opt" id="veOpt" hidden></div><div class="ve-ctx" id="veCtx" role="toolbar" aria-label="Thao tác với món đang chọn" hidden></div><input class="ve-textin" id="veTextIn" aria-label="Nội dung chữ" hidden><div class="ve-toast" id="veToast" role="status" aria-live="polite"></div></div>
        <aside class="ve-dock ve-props" id="vePanel" aria-label="${ex ? "Bài tập" : "Thuộc tính"}"><div class="ve-dock-h"><b>${ex ? "Bài tập" : "Thuộc tính"}</b><button type="button" class="ve-x" data-act="close" aria-label="Đóng bảng">×</button></div><div class="ve-panel-in" id="vePanelIn"></div></aside>
        <aside class="ve-dock ve-help" aria-label="Cách dùng"><div class="ve-dock-h"><b>Cách dùng</b><button type="button" class="ve-x" data-act="close" aria-label="Đóng">×</button></div>${HELP.map(([t, a]) => `<p class="ve-ph">${t}</p><dl class="ve-dl">${a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`).join("")}<p class="ve-ph">Phím công cụ</p><p class="ve-mini">${toolsOf().map((t) => `${TOOL[t][0]} <kbd>${TOOL[t][1]}</kbd>`).join(" · ")} · Ký hiệu <kbd>S</kbd> · Xoay <kbd>R</kbd></p>${safe}</aside></div>
      <footer class="ve-status"><output class="ve-xy" id="veXy" title="Toạ độ con trỏ">– ; –</output><span class="ve-status-m" id="veStatus"></span>${ex || cur.simMode === "ladder" ? "" : sk("snap", "Bắt điểm", "Bắt vào chân, đầu mút, trung điểm, lưới (F9)") + sk("ortho", "Ngang/dọc", "Chỉ vẽ nét ngang hoặc dọc (F8)")}<span class="ve-zoom">${ib("fit", "Vừa khung (F)", "fit")}<button type="button" class="ve-ib is-t" data-act="zoomout" aria-label="Thu nhỏ">−</button><b id="veZoom">100%</b><button type="button" class="ve-ib is-t" data-act="zoomin" aria-label="Phóng to">+</button></span></footer>
      <input type="file" id="veFile" accept="application/json,.json" hidden></section>${safe}`;
    const q = (s) => viewEl.querySelector(s);
    Object.assign(cur, { app: q(".ve-app"), svg: q("#veSvg"), world: q("#veWorld"), gRail: q("#veRail"), gTuong: q("#veTuong"), gChu: q("#veChu"), gNote: q("#veNote"), gWire: q("#veWire"), gSym: q("#veSym"), hud: q("#veHud"), opt: q("#veOpt"), ctx: q("#veCtx"), textIn: q("#veTextIn"), toast: q("#veToast"), panel: q("#vePanel"), panelIn: q("#vePanelIn"), lib: q("#veLib"), menuEl: q("#veMenu"), statusEl: q("#veStatus"), xy: q("#veXy"), zoomLb: q("#veZoom") }); apNen();
    const sv = cur.svg, ap = cur.app;
    sv.addEventListener("pointerdown", onDown); sv.addEventListener("pointermove", onMove); sv.addEventListener("pointerup", onUp); sv.addEventListener("pointercancel", onUp);
    sv.addEventListener("pointerleave", () => { if (cur && !cur.drag && cur.ptr && !cur.ptr.ghostOnly) { cur.ptr.in = false; cur.sn = null; hud(); } }); sv.addEventListener("pointerenter", () => { if (cur && cur.svg) measure(); });
    sv.addEventListener("contextmenu", (e) => e.preventDefault()); sv.addEventListener("wheel", onWheel, { passive: false });
    ap.addEventListener("click", onClick); ap.addEventListener("change", onChange); ap.addEventListener("input", onInput);
    ap.addEventListener("mousedown", (e) => { if (e.button === 1 && sv.contains(e.target)) e.preventDefault(); });
    /* Kéo thẳng ký hiệu từ bảng vào bản vẽ (chuột). */
    if (cur.lib) cur.lib.addEventListener("pointerdown", (e) => {
      const b = e.target.closest("[data-pal]"); if (!b || e.pointerType !== "mouse" || e.button) return; const x = e.clientX, y = e.clientY, c = cur;
      const mv = (m) => { if (cur === c && !cur.place && Math.hypot(m.clientX - x, m.clientY - y) > 6) { cur.ptr = null; startPlace(b.getAttribute("data-pal"), true); cur.ptr = null; hud(); } };
      const up = (u) => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (cur === c && cur.place && cur.place.viaDrag && !sv.contains(u.target)) cancelDraft(); };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    });
    const need = !V().z || !Number.isFinite(V().x) || !Number.isFinite(V().y); if (need) Object.assign(V(), { x: 0, y: 0, z: 1 });
    layout(); renderAll(); runSim();
    if (ex) exOpen(K.EXERCISES[0].id); else if (need) fit(true); else { const b = contentBox(), a = w2s({ x: b.x1, y: b.y1 }), z = w2s({ x: b.x2, y: b.y2 }); if (z.x < 20 || z.y < 20 || a.x > cur.rect.width - 20 || a.y > cur.rect.height - 20) fit(true); else applyView(); }
    panel(); refreshUi(); opt(); status();
    if (window.ResizeObserver) { cur.ro = new ResizeObserver(() => { if (cur && cur.svg && cur.svg.isConnected) layout(); }); cur.ro.observe(q(".ve-canvas")); }
  }

  window.VE = { render, stop: stopSim };
})();
