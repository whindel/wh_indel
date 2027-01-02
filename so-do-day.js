/* ===== v333 — specs/006 US5: Sơ đồ & đi dây =====
   Bộ máy mô phỏng đi dây (sơ đồ nối dây vẽ theo kiểu hình ảnh, bấm được) + sơ đồ nguyên lý
   ghép từ ký hiệu IEC 60617 đã chép từ bộ QElectroTech (window.DIEN_SYMBOLS, không vẽ lại ký hiệu).
   Nội dung bài ở so-do-bai.js (window.SD_BAI). Màu dây theo IEC 60445: L/L1 nâu, L2 đen, L3 xám,
   N xanh dương, PE xanh lá – vàng; dây điều khiển đỏ (IEC 60204-1). */
(() => {
  "use strict";

  const COL = { L: "#8a4b1f", L1: "#8a4b1f", L2: "#22262b", L3: "#7f8790", N: "#1d5fd1", PE: "#2e9e44", T: "#22262b", K: "#c62a1e" };
  const INK = "#20242a";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tx = (x, y, t, o = {}) =>
    `<text x="${x}" y="${y}" font-size="${o.s || 9}" font-weight="${o.w || 700}" fill="${o.c || INK}" text-anchor="${o.a || "middle"}" font-family="Arial, Helvetica, sans-serif">${esc(t)}</text>`;
  const rect = (x, y, w, h, o = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r == null ? 6 : o.r}" fill="${o.f || "#ffffff"}" stroke="${o.k || INK}" stroke-width="${o.sw || 1.6}"/>`;
  const dot = (x, y, c = INK, r = 2.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

  /* ---------- Linh kiện: kích thước, đầu cực, nối trong, hình vẽ ---------- */
  const poles = (n) => Array.from({ length: n }, (_, k) => k);
  const PT = {
    src1: {
      w: 84, h: 50,
      terms: () => ({ N: [14, 50], PE: [42, 50], L: [70, 50] }),
      src: { N: "N", PE: "PE", L: "L1" },
      draw: (p) => rect(p.x, p.y, 84, 50, { f: "#eef4f6" }) + tx(p.x + 42, p.y + 15, "Nguồn 1 pha") + tx(p.x + 42, p.y + 27, "220 V ~ 50 Hz", { s: 8, w: 600 }) +
        [["N", 14], ["PE", 42], ["L", 70]].map(([n, dx]) => tx(p.x + dx, p.y + 44, n, { s: 8, c: COL[n] })).join(""),
    },
    src3: {
      w: 120, h: 50,
      terms: () => ({ N: [12, 50], PE: [34, 50], L1: [56, 50], L2: [78, 50], L3: [100, 50] }),
      src: { N: "N", PE: "PE", L1: "L1", L2: "L2", L3: "L3" },
      draw: (p) => rect(p.x, p.y, 120, 50, { f: "#eef4f6" }) + tx(p.x + 60, p.y + 15, "Nguồn 3 pha") + tx(p.x + 60, p.y + 27, "380/220 V ~ 50 Hz", { s: 8, w: 600 }) +
        [["N", 12], ["PE", 34], ["L1", 56], ["L2", 78], ["L3", 100]].map(([n, dx]) => tx(p.x + dx, p.y + 44, n, { s: 8, c: COL[n] })).join(""),
    },
    j: { w: 0, h: 0, terms: () => ({ j: [0, 0] }), draw: () => "" },
    /* Aptomat / cầu dao chống dòng rò dạng module: vào trên, ra dưới, gạt để đóng/cắt */
    mcb: {
      w: (p) => 18 * (p.n || 1) + 8, h: 64, click: true,
      terms: (p) => Object.assign({}, ...poles(p.n || 1).map((k) => ({ ["i" + k]: [13 + 18 * k, 0], ["o" + k]: [13 + 18 * k, 64] }))),
      links: (p, on) => (on ? poles(p.n || 1).map((k) => ["i" + k, "o" + k]) : []),
      draw: (p, on) => {
        const w = 18 * (p.n || 1) + 8;
        return rect(p.x, p.y, w, 64, { f: p.rcd ? "#f3f0ff" : "#ffffff" }) +
          rect(p.x + w / 2 - 7, p.y + 22, 14, 20, { r: 3, f: on ? "#1f9d55" : "#c62a1e", k: INK }) +
          tx(p.x + w / 2, p.y + (on ? 30 : 39), on ? "ON" : "OFF", { s: 5.5, c: "#ffffff" }) +
          tx(p.x + w / 2, p.y + 14, p.tag || (p.rcd ? "RCD" : "MCB"), { s: 7.5 }) +
          (p.rcd ? rect(p.x + w - 13, p.y + 48, 10, 10, { r: 2, f: "#e8e2ff" }) + tx(p.x + w - 8, p.y + 56, "T", { s: 7 }) : "") +
          (p.rcd ? tx(p.x + 3, p.y + 56, p.rating || "", { s: 5.5, w: 600, a: "start" }) : tx(p.x + w / 2, p.y + 58, p.rating || "", { s: 6.5, w: 600 }));
      },
    },
    sw1: {
      w: 40, h: 46, click: true,
      terms: () => ({ a: [10, 46], b: [30, 46] }),
      links: (p, on) => (on ? [["a", "b"]] : []),
      draw: (p, on) => plate(p) + rocker(p.x + 20, p.y + 22, on),
    },
    sw2: {
      w: 46, h: 46, click: true,
      terms: (p) => (p.flip ? { t2: [8, 46], t1: [23, 46], c: [38, 46] } : { c: [8, 46], t1: [23, 46], t2: [38, 46] }),
      links: (p, on) => [["c", on ? "t2" : "t1"]],
      draw: (p, on) => plate(p, 46) + rocker(p.x + 23, p.y + 22, on) + termLabels(p, p.flip ? [["2", 8], ["1", 23], ["C", 38]] : [["C", 8], ["1", 23], ["2", 38]]),
    },
    swi: {
      w: 50, h: 46, click: true,
      terms: () => ({ a1: [7, 46], a2: [19, 46], b1: [31, 46], b2: [43, 46] }),
      links: (p, on) => (on ? [["a1", "b2"], ["a2", "b1"]] : [["a1", "b1"], ["a2", "b2"]]),
      draw: (p, on) => plate(p, 50) + rocker(p.x + 25, p.y + 22, on) + termLabels(p, [["1", 7], ["2", 19], ["3", 31], ["4", 43]]),
    },
    swd: {
      w: 56, h: 46, click: "two",
      terms: () => ({ L: [10, 46], o1: [28, 46], o2: [46, 46] }),
      links: (p, st) => [].concat(st && st[0] ? [["L", "o1"]] : [], st && st[1] ? [["L", "o2"]] : []),
      draw: (p, st) => plate(p, 56) + rocker(p.x + 17, p.y + 22, st && st[0], 12) + rocker(p.x + 39, p.y + 22, st && st[1], 12) + termLabels(p, [["L", 10], ["1", 28], ["2", 46]]),
    },
    lamp: {
      w: 36, h: 50, load: ["x", "y"],
      terms: (p) => (p.top ? { x: [8, 0], y: [28, 0] } : { x: [8, 50], y: [28, 50] }),
      draw: (p, _s, run) => {
        const cy = p.top ? p.y + 30 : p.y + 18;
        const base = p.top ? rect(p.x + 10, p.y + 4, 16, 9, { r: 2, f: "#d9dde2" }) : rect(p.x + 10, p.y + 34, 16, 9, { r: 2, f: "#d9dde2" });
        return (run ? `<circle cx="${p.x + 18}" cy="${cy}" r="24" fill="#ffd84d" opacity="0.35"/>` : "") +
          base + `<circle cx="${p.x + 18}" cy="${cy}" r="14" fill="${run ? "#ffe066" : "#f4f4f2"}" stroke="${INK}" stroke-width="1.6"/>` +
          `<path d="M${p.x + 12} ${cy + 3} q3 -8 6 0 q3 8 6 0" fill="none" stroke="${run ? "#b45309" : "#9aa1a9"}" stroke-width="1.3"/>`;
      },
    },
    sock: {
      w: 52, h: 52, load: ["L", "N"],
      terms: (p) => (p.top ? { N: [12, 0], PE: [26, 0], L: [40, 0] } : { N: [12, 52], PE: [26, 52], L: [40, 52] }),
      draw: (p, _s, run) => rect(p.x, p.y, 52, 52, { r: 9, f: "#fbfaf6" }) + `<circle cx="${p.x + 26}" cy="${p.y + 26}" r="16" fill="#efede6" stroke="${INK}" stroke-width="1.3"/>` +
        dot(p.x + 20, p.y + 26, INK, 3) + dot(p.x + 32, p.y + 26, INK, 3) + rect(p.x + 23, p.y + 11, 6, 4, { r: 1, f: "#9aa1a9", k: "#9aa1a9", sw: 0.5 }) +
        (run ? rect(p.x + 4, p.y + (p.top ? 40 : 3), 44, 10, { r: 4, f: "#1f9d55", k: "#1f9d55", sw: 0.5 }) + tx(p.x + 26, p.y + (p.top ? 48 : 11), "220 V", { s: 7, c: "#ffffff" }) : ""),
    },
    fan: {
      w: 60, h: 62, load: ["x", "y"],
      terms: () => ({ x: [16, 62], PE: [30, 62], y: [44, 62] }),
      draw: (p, _s, run, sim) => {
        const cx = p.x + 30, cy = p.y + 26, sp = run ? Math.max(1, sim.level(p) || 3) : 0;
        const blades = [0, 120, 240].map((a) => `<ellipse cx="${cx}" cy="${cy - 13}" rx="5" ry="12" fill="#c7d2dc" stroke="${INK}" stroke-width="1" transform="rotate(${a} ${cx} ${cy})"/>`).join("");
        return `<g class="${sp ? "sd-spin sd-spin-" + sp : ""}" style="transform-origin:${cx}px ${cy}px">${blades}</g>` +
          `<circle cx="${cx}" cy="${cy}" r="6" fill="#ffffff" stroke="${INK}" stroke-width="1.4"/>` + rect(p.x + 22, p.y + 44, 16, 10, { r: 2, f: "#d9dde2" });
      },
    },
    reg: {
      w: 44, h: 44, click: "level",
      terms: () => ({ in: [12, 44], out: [32, 44] }),
      links: (p, lv) => (lv ? [["in", "out"]] : []),
      draw: (p, lv) => plate(p, 44) + `<circle cx="${p.x + 22}" cy="${p.y + 20}" r="11" fill="#ffffff" stroke="${INK}" stroke-width="1.5"/>` +
        `<line x1="${p.x + 22}" y1="${p.y + 20}" x2="${p.x + 22 + 9 * Math.sin((lv * 70 - 105) * Math.PI / 180)}" y2="${p.y + 20 - 9 * Math.cos((lv * 70 - 105) * Math.PI / 180)}" stroke="${INK}" stroke-width="2"/>` +
        tx(p.x + 22, p.y + 40, "Số " + (lv || 0), { s: 7 }),
    },
    heater: {
      w: 52, h: 74, load: ["L", "N"],
      terms: () => ({ L: [12, 74], N: [26, 74], PE: [40, 74] }),
      draw: (p, _s, run) => rect(p.x, p.y, 52, 74, { r: 12, f: "#ffffff" }) + rect(p.x + 14, p.y + 46, 24, 12, { r: 3, f: run ? "#ff7a45" : "#e6e8eb" }) +
        tx(p.x + 26, p.y + 55, run ? "ĐANG ĐUN" : "TẮT", { s: 5.5, c: run ? "#ffffff" : INK }) + tx(p.x + 26, p.y + 24, "Bình", { s: 8 }) + tx(p.x + 26, p.y + 34, "nóng lạnh", { s: 7, w: 600 }),
    },
    pir: {
      w: 54, h: 40, click: true,
      terms: () => ({ L: [10, 40], N: [27, 40], O: [44, 40] }),
      draw: (p, on, run) => rect(p.x, p.y, 54, 40, { r: 8, f: "#ffffff" }) + `<path d="M${p.x + 15} ${p.y + 22} a12 12 0 0 1 24 0 z" fill="${on ? "#ffe8a3" : "#eef0f2"}" stroke="${INK}" stroke-width="1.3"/>` +
        tx(p.x + 27, p.y + 33, on ? "CÓ NGƯỜI" : "Cảm biến", { s: 6.5, c: on ? "#b45309" : INK }) + (run ? dot(p.x + 46, p.y + 8, "#1f9d55", 3) : ""),
    },
    pb: {
      w: 40, h: 44, click: "push",
      terms: () => ({ a: [20, 0], b: [20, 44] }),
      links: (p, on) => ((p.nc ? !on : on) ? [["a", "b"]] : []),
      draw: (p, on) => rect(p.x, p.y + 4, 40, 36, { r: 6, f: "#ffffff" }) +
        `<circle cx="${p.x + 20}" cy="${p.y + 20}" r="${on ? 8 : 10}" fill="${p.nc ? "#d92d20" : "#1f9d55"}" stroke="${INK}" stroke-width="1.4"/>` +
        tx(p.x + 20, p.y + 37, p.label || (p.nc ? "NC" : "NO"), { s: 6.5 }) + (p.label ? tx(p.x + 37, p.y + 12, p.nc ? "NC" : "NO", { s: 5, w: 600, a: "end", c: "#5b6470" }) : ""),
    },
    km: {
      w: 64, h: 70,
      terms: () => ({ 1: [14, 0], 3: [32, 0], 5: [50, 0], 2: [14, 70], 4: [32, 70], 6: [50, 70] }),
      links: (p, _s, sim) => (sim.coil(p.id) ? [["1", "2"], ["3", "4"], ["5", "6"]] : []),
      draw: (p, _s, _r, sim) => {
        const on = sim.coil(p.id);
        return rect(p.x, p.y, 64, 70, { f: on ? "#e7f6ec" : "#ffffff" }) + tx(p.x + 32, p.y + 30, p.tag || "KM", { s: 10 }) +
          tx(p.x + 32, p.y + 43, on ? "HÚT" : "NHẢ", { s: 6.5, c: on ? "#1f7a43" : "#6b7280" }) +
          ["1", "3", "5"].map((n, k) => tx(p.x + 14 + 18 * k, p.y + 11, n, { s: 6 })).join("") +
          ["2", "4", "6"].map((n, k) => tx(p.x + 14 + 18 * k, p.y + 64, n, { s: 6 })).join("");
      },
    },
    ol: {
      w: 64, h: 46, click: true,
      terms: () => ({ 1: [14, 0], 3: [32, 0], 5: [50, 0], 2: [14, 46], 4: [32, 46], 6: [50, 46] }),
      links: () => [["1", "2"], ["3", "4"], ["5", "6"]],
      draw: (p, trip) => rect(p.x, p.y, 64, 46, { f: trip ? "#fde8e6" : "#fff8eb" }) + tx(p.x + 32, p.y + 22, p.tag || "OL", { s: 9 }) +
        tx(p.x + 32, p.y + 33, trip ? "ĐÃ TÁC ĐỘNG" : "rơ-le nhiệt", { s: 6, c: trip ? "#b42318" : INK }),
    },
    /* Tiếp điểm phụ vẽ tách riêng trong mạch điều khiển, trạng thái theo thiết bị chủ (theo kiểu sơ đồ nguyên lý) */
    aux: {
      w: 40, h: 44,
      terms: () => ({ a: [20, 0], b: [20, 44] }),
      links: (p, _s, sim) => {
        const act = p.of && sim.parts[p.of] && sim.parts[p.of].type === "ol" ? sim.st[p.of] : sim.coil(p.of);
        return (p.nc ? !act : act) ? [["a", "b"]] : [];
      },
      draw: (p, _s, _r, sim) => {
        const act = sim.parts[p.of] && sim.parts[p.of].type === "ol" ? sim.st[p.of] : sim.coil(p.of);
        const closed = p.nc ? !act : act;
        return rect(p.x, p.y + 4, 40, 36, { r: 5, f: "#fbfbf9", k: "#9aa1a9", sw: 1 }) +
          `<line x1="${p.x + 20}" y1="${p.y + 8}" x2="${p.x + 20}" y2="${p.y + 16}" stroke="${INK}" stroke-width="1.6"/>` +
          `<line x1="${p.x + 20}" y1="${p.y + 28}" x2="${p.x + 20}" y2="${p.y + 36}" stroke="${INK}" stroke-width="1.6"/>` +
          `<line x1="${p.x + 20}" y1="${p.y + 28}" x2="${p.x + (closed ? 20 : 29)}" y2="${p.y + 16}" stroke="${closed ? "#1f9d55" : INK}" stroke-width="2"/>` +
          tx(p.x + 4, p.y + 15, p.n1 || "", { s: 6, a: "start" }) + tx(p.x + 4, p.y + 36, p.n2 || "", { s: 6, a: "start" }) +
          tx(p.x + 37, p.y + 26, p.label || "", { s: 6.5, a: "end" });
      },
    },
    coil: {
      w: 40, h: 44, load: ["A1", "A2"],
      terms: () => ({ A1: [20, 0], A2: [20, 44] }),
      draw: (p, _s, run) => `<line x1="${p.x + 20}" y1="${p.y}" x2="${p.x + 20}" y2="${p.y + 12}" stroke="${INK}" stroke-width="1.6"/>` +
        rect(p.x + 6, p.y + 12, 28, 20, { r: 1, f: run ? "#c9f0d6" : "#ffffff" }) + `<line x1="${p.x + 20}" y1="${p.y + 32}" x2="${p.x + 20}" y2="${p.y + 44}" stroke="${INK}" stroke-width="1.6"/>` +
        tx(p.x + 20, p.y + 25, p.tag || "KM", { s: 7.5 }) + tx(p.x + 4, p.y + 8, "A1", { s: 5.5, a: "start" }) + tx(p.x + 4, p.y + 42, "A2", { s: 5.5, a: "start" }),
    },
    mot3: {
      w: 80, h: 84,
      terms: () => ({ U: [22, 0], V: [40, 0], W: [58, 0], PE: [0, 42] }),
      draw: (p, _s, _r, sim) => {
        const d = sim.dir(p.id), cx = p.x + 40, cy = p.y + 44;
        return `<circle cx="${cx}" cy="${cy}" r="32" fill="${d ? "#e7f6ec" : "#ffffff"}" stroke="${INK}" stroke-width="1.8"/>` +
          tx(cx, cy - 2, "M", { s: 15 }) + tx(cx, cy + 12, "3~", { s: 8 }) +
          (d ? `<g class="sd-spin ${d < 0 ? "sd-rev" : ""}" style="transform-origin:${cx}px ${cy}px"><path d="M${cx + 24} ${cy - 10} A26 26 0 0 1 ${cx + 10} ${cy + 24}" fill="none" stroke="#1f7a43" stroke-width="2.4"/><path d="M${cx + 10} ${cy + 24} l9 -1 l-5 -7 z" fill="#1f7a43"/></g>` : "") +
          ["U", "V", "W"].map((n, k) => tx(p.x + 22 + 18 * k, p.y + 9, n, { s: 6.5 })).join("");
      },
    },
  };
  function plate(p, w = 40) {
    return rect(p.x, p.y, w, 46, { r: 8, f: "#fbfaf6" });
  }
  function rocker(cx, cy, on, w = 16) {
    return rect(cx - w / 2, cy - 12, w, 24, { r: 3, f: "#ffffff" }) + rect(cx - w / 2 + 2, on ? cy - 10 : cy, w - 4, 10, { r: 2, f: on ? "#1f9d55" : "#c7ccd2", k: "none", sw: 0 });
  }
  function termLabels(p, list) {
    return list.map(([t, dx]) => tx(p.x + dx, p.y + 42, t, { s: 6, w: 600, c: "#5b6470" })).join("");
  }

  /* ---------- Giải mạch: nhóm các đầu cực đẳng thế (union-find) ---------- */
  function makeSim(def) {
    const parts = {};
    def.parts.forEach((p) => (parts[p.id] = p));
    const st = {};
    def.parts.forEach((p) => {
      if (p.type === "swd") st[p.id] = (p.on || [false, false]).slice();
      else if (p.type === "reg") st[p.id] = p.on || 0;
      else st[p.id] = !!p.on;
    });
    const sim = { def, parts, st, coils: {}, res: null };
    sim.coil = (id) => !!sim.coils[id];
    sim.level = (p) => {
      const r = def.parts.find((q) => q.type === "reg");
      return r ? st[r.id] : 3;
    };
    sim.dir = (id) => (sim.res && sim.res.dir[id]) || 0;
    return sim;
  }
  function termXY(p, t) {
    const T = PT[p.type].terms(p);
    const v = T[t];
    if (!v) throw new Error("SD: thiếu đầu cực " + p.id + "." + t);
    return [p.x + v[0], p.y + v[1]];
  }
  function solve(sim) {
    const { def, parts, st } = sim;
    let coils = Object.assign({}, sim.coils);
    let out = null;
    for (let iter = 0; iter < 12; iter++) {
      sim.coils = coils;
      const par = {};
      const f = (a) => (par[a] == null ? (par[a] = a) : par[a] === a ? a : (par[a] = f(par[a])));
      const u = (a, b) => (par[f(a)] = f(b));
      def.wires.forEach((w) => u(w.a, w.b));
      def.parts.forEach((p) => {
        const L = PT[p.type].links;
        if (L) L(p, st[p.id], sim).forEach(([a, b]) => u(p.id + "." + a, p.id + "." + b));
      });
      /* cảm biến chuyển động: chỉ đóng ra tải khi được cấp đủ L–N */
      const labels = () => {
        const m = {};
        def.parts.forEach((p) => {
          const S = PT[p.type].src;
          if (S) Object.entries(S).forEach(([t, lab]) => { const r = f(p.id + "." + t); (m[r] = m[r] || new Set()).add(lab); });
        });
        return m;
      };
      let lab = labels();
      const L = (key) => lab[f(key)] || new Set();
      const phaseOf = (key) => [...L(key)].filter((x) => /^L/.test(x));
      const live = (a, b) => {
        const A = L(a), B = L(b);
        const pa = [...A].filter((x) => /^L/.test(x)), pb = [...B].filter((x) => /^L/.test(x));
        if (pa.length === 1 && (B.has("N") || (pb.length === 1 && pb[0] !== pa[0]))) return true;
        if (pb.length === 1 && (A.has("N") || (pa.length === 1 && pa[0] !== pb[0]))) return true;
        return false;
      };
      def.parts.filter((p) => p.type === "pir").forEach((p) => {
        if (st[p.id] && live(p.id + ".L", p.id + ".N")) u(p.id + ".L", p.id + ".O");
      });
      lab = labels();
      let short = false;
      Object.values(lab).forEach((s) => {
        const ph = [...s].filter((x) => /^L/.test(x));
        if (ph.length > 1 || (ph.length && s.has("N"))) short = true;
      });
      const run = {};
      def.parts.forEach((p) => {
        const ld = PT[p.type].load;
        if (ld) run[p.id] = !short && live(p.id + "." + ld[0], p.id + "." + ld[1]);
        if (p.type === "pir") run[p.id] = live(p.id + ".L", p.id + ".N");
      });
      const dir = {};
      def.parts.filter((p) => p.type === "mot3").forEach((p) => {
        const ph = ["U", "V", "W"].map((t) => phaseOf(p.id + "." + t));
        if (short || ph.some((x) => x.length !== 1)) return;
        const s = ph.map((x) => x[0]).join("");
        if (new Set(s.match(/L\d/g)).size !== 3) return;
        dir[p.id] = ["L1L2L3", "L2L3L1", "L3L1L2"].includes(s) ? 1 : -1;
      });
      const next = {};
      def.parts.filter((p) => p.type === "coil").forEach((p) => (next[p.of] = !!run[p.id]));
      out = { f, lab, short, run, dir, phaseOf, live: (k) => phaseOf(k).length > 0 };
      const same = Object.keys(next).every((k) => !!next[k] === !!coils[k]) && Object.keys(coils).every((k) => !!next[k] === !!coils[k]);
      coils = next;
      if (same) break;
    }
    sim.coils = coils;
    sim.res = out;
    return out;
  }

  /* ---------- Vẽ dây: đường gấp khúc vuông góc, chỗ cắt nhau không nối có "cầu vượt" ---------- */
  function wirePts(sim, w) {
    const pa = sim.parts[w.a.split(".")[0]], pb = sim.parts[w.b.split(".")[0]];
    const A = termXY(pa, w.a.split(".")[1]), B = termXY(pb, w.b.split(".")[1]);
    let pts;
    if (w.pts) pts = [A, ...w.pts, B];
    else if (w.lane != null) pts = [A, [A[0], w.lane], [B[0], w.lane], B];
    else pts = [A, [A[0], B[1]], B];
    return pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1]);
  }
  function drawWires(sim, res) {
    const segs = sim.def.wires.map((w, i) => ({ w, i, pts: wirePts(sim, w) }));
    const verts = [];
    segs.forEach((s) => {
      for (let k = 1; k < s.pts.length; k++) {
        const [x1, y1] = s.pts[k - 1], [x2, y2] = s.pts[k];
        if (x1 === x2) verts.push({ i: s.i, x: x1, y1: Math.min(y1, y2), y2: Math.max(y1, y2), net: res.f(s.w.a) });
      }
    });
    const pathOf = (s) => {
      let d = `M${s.pts[0][0]} ${s.pts[0][1]}`;
      const net = res.f(s.w.a);
      for (let k = 1; k < s.pts.length; k++) {
        const [x1, y1] = s.pts[k - 1], [x2, y2] = s.pts[k];
        if (y1 === y2 && x1 !== x2) {
          const dirx = x2 > x1 ? 1 : -1;
          const hops = verts.filter((v) => v.net !== net && v.x > Math.min(x1, x2) + 4 && v.x < Math.max(x1, x2) - 4 && v.y1 < y1 - 1 && v.y2 > y1 + 1)
            .map((v) => v.x).sort((a, b) => (a - b) * dirx);
          hops.forEach((hx) => (d += ` L${hx - 4 * dirx} ${y1} a4 4 0 0 ${dirx > 0 ? 1 : 0} ${8 * dirx} 0`));
        }
        d += ` L${x2} ${y2}`;
      }
      return d;
    };
    let base = "", glow = "";
    segs.forEach((s) => {
      const d = pathOf(s), c = COL[s.w.c] || INK;
      if (s.w.c === "PE") base += `<path d="${d}" fill="none" stroke="${COL.PE}" stroke-width="3.2" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f2c500" stroke-width="3.2" stroke-dasharray="5 5" stroke-linejoin="round"/>`;
      else base += `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
      if (res.live(s.w.a) && !res.short) glow += `<path class="sd-live" d="${d}" fill="none" stroke="#ffd43b" stroke-width="1.6" stroke-dasharray="3 7" stroke-linejoin="round"/>`;
    });
    /* chấm nối ở nút rẽ nhánh */
    const dots = sim.def.parts.filter((p) => p.type === "j").map((p) => dot(p.x, p.y, INK, 3.4)).join("");
    return base + glow + dots;
  }
  function drawTerms(sim) {
    return sim.def.parts.filter((p) => p.type !== "j").map((p) => Object.values(PT[p.type].terms(p)).map(([dx, dy]) => `<circle cx="${p.x + dx}" cy="${p.y + dy}" r="2.6" fill="#ffffff" stroke="${INK}" stroke-width="1.3"/>`).join("")).join("");
  }
  function drawParts(sim, res) {
    return sim.def.parts.filter((p) => p.type !== "j").map((p) => {
      const T = PT[p.type];
      const body = T.draw(p, sim.st[p.id], res.run[p.id], sim);
      const lab = p.label && p.type !== "pb" && p.type !== "aux" ? tx(p.x + (typeof T.w === "function" ? T.w(p) : T.w) / 2, p.y - 5, p.label, { s: 8 }) : "";
      if (!T.click) return `<g>${body}${lab}</g>`;
      if (T.click === "two") {
        return `<g>${body}${lab}<rect class="sd-hit" data-p="${p.id}" data-k="0" x="${p.x}" y="${p.y}" width="28" height="46" rx="8" fill="transparent" role="button" tabindex="0" aria-label="${esc(p.label || p.id)}: phím trái"/>` +
          `<rect class="sd-hit" data-p="${p.id}" data-k="1" x="${p.x + 28}" y="${p.y}" width="28" height="46" rx="8" fill="transparent" role="button" tabindex="0" aria-label="${esc(p.label || p.id)}: phím phải"/></g>`;
      }
      const w = typeof T.w === "function" ? T.w(p) : T.w;
      return `<g>${body}${lab}<rect class="sd-hit" data-p="${p.id}" x="${p.x - 2}" y="${p.y - 2}" width="${w + 4}" height="${T.h + 4}" rx="8" fill="transparent" role="button" tabindex="0" aria-label="${esc(hitLabel(p))}"/></g>`;
    }).join("");
  }
  function hitLabel(p) {
    const n = p.label || p.tag || p.id;
    if (p.type === "pb") return n + ": nhấn giữ";
    if (p.type === "reg") return n + ": chuyển số";
    if (p.type === "pir") return n + ": giả lập có người đi qua";
    if (p.type === "ol") return n + ": giả lập quá tải / đặt lại";
    return n + ": bật hoặc tắt";
  }

  /* ---------- Gắn mô phỏng vào trang ---------- */
  function mount(box, def) {
    const sim = makeSim(def);
    const timers = {};
    const render = () => {
      const res = solve(sim);
      /* RCD cắt khi thiết bị phía sau rò điện ra vỏ (có PE) */
      if (sim.leak && def.parts.some((p) => p.rcd && sim.st[p.id])) {
        const heater = def.parts.find((p) => p.type === "heater");
        if (heater && res.run[heater.id]) {
          def.parts.filter((p) => p.rcd).forEach((p) => (sim.st[p.id] = false));
          sim.msg = "RCBO cắt ngay: dòng rò từ vỏ bình chạy qua dây PE xuống đất, lệch dòng L–N vượt 30 mA.";
          sim.leak = false;
          return render();
        }
      }
      const svg = box.querySelector(".sd-svg");
      svg.innerHTML = `<rect x="0" y="0" width="${def.w}" height="${def.h}" fill="#f8f7f2"/>` + drawWires(sim, res) + drawTerms(sim) + drawParts(sim, res);
      const stat = def.status ? def.status(sim, res) : "";
      box.querySelector(".sd-state").innerHTML = (res.short ? '<b class="sd-bad">Ngắn mạch! Aptomat sẽ cắt ngay.</b> ' : "") + (sim.msg ? `<b class="sd-note">${esc(sim.msg)}</b> ` : "") + stat;
      box.querySelectorAll("[data-sd-leak]").forEach((b) => (b.disabled = !def.parts.some((p) => p.rcd && sim.st[p.id])));
    };
    const act = (el) => {
      const id = el.getAttribute("data-p");
      const p = sim.parts[id];
      if (!p) return;
      sim.msg = "";
      const T = PT[p.type];
      if (T.click === "two") {
        const k = Number(el.getAttribute("data-k"));
        sim.st[id][k] = !sim.st[id][k];
      } else if (T.click === "level") sim.st[id] = (sim.st[id] + 1) % 4;
      else if (T.click === "push") {
        sim.st[id] = true;
        clearTimeout(timers[id]);
        timers[id] = setTimeout(() => { sim.st[id] = false; render(); }, 900);
      } else if (p.type === "pir") {
        sim.st[id] = true;
        clearTimeout(timers[id]);
        timers[id] = setTimeout(() => { sim.st[id] = false; sim.msg = "Hết thời gian trễ: không còn người, cảm biến tự tắt đèn."; render(); }, 4000);
      } else sim.st[id] = !sim.st[id];
      render();
    };
    box.addEventListener("click", (e) => {
      const el = e.target.closest(".sd-hit");
      if (el) act(el);
      const lk = e.target.closest("[data-sd-leak]");
      if (lk) { sim.leak = true; render(); }
      const rs = e.target.closest("[data-sd-reset]");
      if (rs) {
        Object.assign(sim, makeSim(def), { msg: "" });
        Object.keys(timers).forEach((k) => clearTimeout(timers[k]));
        render();
      }
    });
    box.addEventListener("keydown", (e) => {
      const el = e.target.closest(".sd-hit");
      if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act(el); }
    });
    render();
  }
  function simHtml(def) {
    return `<div class="sd-sim" data-sd-sim="${esc(def.id)}">
      <div class="sd-sim-head"><b>Mô phỏng đi dây</b><span>Chạm vào công tắc, aptomat, nút nhấn để thử</span></div>
      <svg class="sd-svg" viewBox="0 0 ${def.w} ${def.h}" role="img" aria-label="${esc(def.alt || "Sơ đồ nối dây mô phỏng")}" xmlns="http://www.w3.org/2000/svg"></svg>
      <p class="sd-state" aria-live="polite"></p>
      <div class="sd-sim-tools">${def.leak ? '<button type="button" class="sd-btn" data-sd-leak>Giả lập rò điện ra vỏ bình</button>' : ""}<button type="button" class="sd-btn ghost" data-sd-reset>Đặt lại</button></div>
      <ul class="sd-legend" aria-label="Chú thích màu dây">
        ${(def.legend || ["L", "N", "PE"]).map((k) => `<li><i class="sd-sw sd-sw-${k}"></i>${esc(LEG[k])}</li>`).join("")}
        <li><i class="sd-sw sd-sw-live"></i>Nét vàng chạy: dây đang có điện (có pha)</li>
        <li><i class="sd-sw sd-sw-hop"></i>Chỗ dây vòng qua nhau: không nối</li>
      </ul>
    </div>`;
  }
  const LEG = { L: "L – dây pha (nâu)", L1: "L1 (nâu)", L2: "L2 (đen)", L3: "L3 (xám)", N: "N – trung tính (xanh dương)", PE: "PE – tiếp địa (xanh lá sọc vàng)", T: "Dây chạy giữa 2 công tắc (đen)", K: "Dây điều khiển (đỏ)" };

  /* ---------- Sơ đồ nguyên lý: đặt ký hiệu IEC 60617 (QElectroTech) có sẵn ---------- */
  /* vb khác mặc định = cắt khung (ví dụ chỉ lấy phần cuộn hút của ký hiệu relay): ẩn phần ngoài khung */
  function sym(key, x, y, s = 1, vb) {
    const S = (window.DIEN_SYMBOLS || {})[key];
    if (!S) return "";
    const v = vb || [0, 0, 100, 76];
    return S.replace(/<svg viewBox="0 0 100 76" class="sym-svg[^"]*" aria-hidden="true">/, `<svg x="${x}" y="${y}" width="${v[2] * s}" height="${v[3] * s}" viewBox="${v.join(" ")}" overflow="${vb ? "hidden" : "visible"}">`);
  }
  const ln = (pts, o = {}) => `<polyline points="${pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="${o.c || "#000"}" stroke-width="${o.w || 1.4}"${o.dash ? ' stroke-dasharray="5 3"' : ""}/>`;
  const lab = (x, y, t, o = {}) => tx(x, y, t, Object.assign({ s: 8, w: 600, c: "#000" }, o));

  return void (window.SD = { PT, COL, mount, simHtml, sym, ln, lab, dot, tx, rect, solve, makeSim });
})();
