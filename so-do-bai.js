/* ===== v333 — specs/006 US5: 14 mô phỏng đi dây + hình nguyên lý + trang danh sách/chi tiết =====
   Mô phỏng: toạ độ đầu cực theo PT trong so-do-day.js. Hình nguyên lý: ghép ký hiệu IEC 60617
   (QElectroTech) có sẵn bằng SD.sym(), không vẽ ký hiệu mới. Nội dung bài: so-do-noi-dung.js. */
(() => {
  "use strict";
  const SD = window.SD;
  if (!SD) return;
  const { PT, sym, ln, lab, dot, tx } = SD;

  /* ---------- trạng thái chữ dưới mô phỏng ---------- */
  function status(sim, res) {
    const out = [];
    sim.def.parts.forEach((p) => {
      const n = p.name || p.label || p.tag || p.id;
      if (p.type === "lamp") out.push(`${n}: <b class="${res.run[p.id] ? "sd-on" : "sd-off"}">${res.run[p.id] ? "sáng" : "tắt"}</b>`);
      else if (p.type === "sock") out.push(`${n}: <b class="${res.run[p.id] ? "sd-on" : "sd-off"}">${res.run[p.id] ? "có điện 220 V" : "mất điện"}</b>`);
      else if (p.type === "fan") out.push(`${n}: <b class="${res.run[p.id] ? "sd-on" : "sd-off"}">${res.run[p.id] ? "quay số " + sim.level(p) : "đứng yên"}</b>`);
      else if (p.type === "heater") out.push(`${n}: <b class="${res.run[p.id] ? "sd-on" : "sd-off"}">${res.run[p.id] ? "đang đun" : "tắt"}</b>`);
      else if (p.type === "mot3") {
        const d = res.dir[p.id];
        out.push(`${n}: <b class="${d ? "sd-on" : "sd-off"}">${d > 0 ? "quay thuận" : d < 0 ? "quay ngược" : "đứng yên"}</b>`);
      } else if (p.type === "coil") out.push(`Cuộn hút ${p.tag}: <b class="${res.run[p.id] ? "sd-on" : "sd-off"}">${res.run[p.id] ? "có điện" : "không điện"}</b>`);
    });
    return out.join(" · ");
  }

  /* ---------- 14 mô phỏng ---------- */
  const W = (a, b, c, o = {}) => Object.assign({ a, b, c }, o);
  const SIMS = {
    "cong-tac-don": {
      w: 340, h: 145, legend: ["L", "N"], alt: "Nguồn, một công tắc và một bóng đèn",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "K", type: "sw1", x: 150, y: 20, label: "Công tắc K" },
        { id: "D", type: "lamp", x: 268, y: 16, label: "Đèn Đ" },
      ],
      wires: [W("S.L", "K.a", "L", { lane: 104 }), W("K.b", "D.x", "L", { lane: 94 }), W("S.N", "D.y", "N", { lane: 128 })],
    },
    "hai-den": {
      w: 350, h: 145, legend: ["L", "N"], alt: "Một công tắc điều khiển hai bóng mắc song song",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "K", type: "sw1", x: 130, y: 20, label: "Công tắc K" },
        { id: "D1", type: "lamp", x: 220, y: 16, label: "Đ1" },
        { id: "D2", type: "lamp", x: 290, y: 16, label: "Đ2" },
        { id: "j1", type: "j", x: 228, y: 94 },
        { id: "j2", type: "j", x: 248, y: 128 },
      ],
      wires: [
        W("S.L", "K.a", "L", { lane: 108 }), W("K.b", "j1.j", "L", { lane: 94 }), W("j1.j", "D1.x", "L"), W("j1.j", "D2.x", "L", { lane: 94 }),
        W("S.N", "j2.j", "N", { lane: 128 }), W("j2.j", "D1.y", "N"), W("j2.j", "D2.y", "N", { lane: 128 }),
      ],
    },
    "cong-tac-doi": {
      w: 350, h: 145, legend: ["L", "N"], alt: "Công tắc đôi điều khiển riêng hai bóng",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "K", type: "swd", x: 110, y: 20, label: "Công tắc đôi" },
        { id: "D1", type: "lamp", x: 220, y: 16, label: "Đ1" },
        { id: "D2", type: "lamp", x: 290, y: 16, label: "Đ2" },
        { id: "j2", type: "j", x: 248, y: 128 },
      ],
      wires: [
        W("S.L", "K.L", "L", { lane: 116 }), W("K.o1", "D1.x", "L", { lane: 90 }), W("K.o2", "D2.x", "L", { lane: 102 }),
        W("S.N", "j2.j", "N", { lane: 128 }), W("j2.j", "D1.y", "N"), W("j2.j", "D2.y", "N", { lane: 128 }),
      ],
    },
    "cau-thang": {
      w: 350, h: 150, legend: ["L", "T", "N"], alt: "Hai công tắc hai cực điều khiển một đèn từ hai nơi",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "K1", type: "sw2", x: 120, y: 20, label: "K1 (chân cầu thang)" },
        { id: "K2", type: "sw2", x: 210, y: 20, flip: true, on: true, label: "K2 (đầu cầu thang)" },
        { id: "D", type: "lamp", x: 296, y: 16, label: "Đèn" },
      ],
      wires: [
        W("S.L", "K1.c", "L", { lane: 118 }), W("K1.t1", "K2.t1", "T", { lane: 100 }), W("K1.t2", "K2.t2", "T", { lane: 90 }),
        W("K2.c", "D.x", "L", { lane: 90 }), W("S.N", "D.y", "N", { lane: 136 }),
      ],
    },
    "ba-noi": {
      w: 380, h: 150, legend: ["L", "T", "N"], alt: "Điều khiển một đèn từ ba nơi: hai công tắc hai cực và một công tắc đảo chiều",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "K1", type: "sw2", x: 100, y: 20, label: "K1" },
        { id: "K2", type: "swi", x: 180, y: 20, label: "K2 đảo chiều" },
        { id: "K3", type: "sw2", x: 262, y: 20, flip: true, label: "K3" },
        { id: "D", type: "lamp", x: 326, y: 16, label: "Đèn" },
      ],
      wires: [
        W("S.L", "K1.c", "L", { lane: 118 }),
        W("K1.t1", "K2.a2", "T", { lane: 100 }), W("K1.t2", "K2.a1", "T", { lane: 90 }),
        W("K2.b1", "K3.t1", "T", { lane: 100 }), W("K2.b2", "K3.t2", "T", { lane: 90 }),
        W("K3.c", "D.x", "L", { lane: 90 }), W("S.N", "D.y", "N", { lane: 136 }),
      ],
    },
    "o-cam": {
      w: 300, h: 250, alt: "Ổ cắm ba cực L–N–PE cấp qua aptomat 16 A",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "Q", type: "mcb", n: 1, x: 110, y: 80, tag: "MCB", rating: "16 A", on: true },
        { id: "O", type: "sock", top: true, x: 220, y: 184, label: "Ổ cắm" },
      ],
      wires: [
        W("S.L", "Q.i0", "L", { lane: 72 }), W("Q.o0", "O.L", "L", { lane: 156 }),
        W("S.PE", "O.PE", "PE", { lane: 166 }), W("S.N", "O.N", "N", { lane: 176 }),
      ],
    },
    "o-cam-cong-tac": {
      w: 350, h: 145, alt: "Ổ cắm và công tắc đèn trên cùng một đế",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "O", type: "sock", x: 130, y: 20, label: "Ổ cắm" },
        { id: "K", type: "sw1", x: 200, y: 24, label: "Công tắc" },
        { id: "D", type: "lamp", x: 290, y: 16, label: "Đèn" },
        { id: "j1", type: "j", x: 170, y: 96 },
        { id: "j2", type: "j", x: 142, y: 124 },
      ],
      wires: [
        W("S.L", "j1.j", "L", { lane: 96 }), W("j1.j", "O.L", "L"), W("j1.j", "K.a", "L", { lane: 96 }), W("K.b", "D.x", "L", { lane: 86 }),
        W("S.PE", "O.PE", "PE", { lane: 110 }),
        W("S.N", "j2.j", "N", { lane: 124 }), W("j2.j", "O.N", "N"), W("j2.j", "D.y", "N", { lane: 124 }),
      ],
    },
    "quat-tran": {
      w: 340, h: 140, alt: "Quạt trần qua hộp số",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "R", type: "reg", x: 150, y: 20, label: "Hộp số" },
        { id: "F", type: "fan", x: 256, y: 10, name: "Quạt" },
      ],
      wires: [W("S.L", "R.in", "L", { lane: 100 }), W("R.out", "F.x", "L", { lane: 90 }), W("S.PE", "F.PE", "PE", { lane: 112 }), W("S.N", "F.y", "N", { lane: 124 })],
    },
    "cam-bien": {
      w: 340, h: 140, legend: ["L", "N"], alt: "Đèn bật bằng cảm biến chuyển động",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "P", type: "pir", x: 150, y: 24, label: "Cảm biến (L, N, L')" },
        { id: "D", type: "lamp", x: 276, y: 16, label: "Đèn" },
        { id: "j", type: "j", x: 177, y: 120 },
      ],
      wires: [W("S.L", "P.L", "L", { lane: 96 }), W("P.O", "D.x", "L", { lane: 88 }), W("S.N", "j.j", "N", { lane: 120 }), W("j.j", "P.N", "N"), W("j.j", "D.y", "N", { lane: 120 })],
    },
    "binh-nong-lanh": {
      w: 340, h: 218, leak: true, alt: "Bình nóng lạnh qua RCBO 2 cực, vỏ bình nối PE",
      parts: [
        { id: "S", type: "src1", x: 8, y: 14 },
        { id: "Q", type: "mcb", n: 2, rcd: true, x: 110, y: 92, tag: "RCBO", rating: "20A 30mA", on: true },
        { id: "H", type: "heater", x: 250, y: 96, name: "Bình nóng lạnh" },
      ],
      wires: [
        W("S.L", "Q.i1", "L", { lane: 76 }), W("S.N", "Q.i0", "N", { lane: 84 }),
        W("Q.o1", "H.L", "L", { lane: 186 }), W("Q.o0", "H.N", "N", { lane: 196 }),
        W("S.PE", "H.PE", "PE", { pts: [[50, 206], [290, 206]] }),
      ],
    },
    "nguon-mot-pha": {
      w: 395, h: 368, alt: "Tủ điện một pha: aptomat tổng, RCCB, hai aptomat nhánh cấp đèn và ổ cắm",
      parts: [
        { id: "S", type: "src1", x: 8, y: 8 },
        { id: "QF", type: "mcb", n: 2, x: 110, y: 80, tag: "CB tổng", rating: "40 A", on: true },
        { id: "RC", type: "mcb", n: 2, rcd: true, x: 110, y: 170, tag: "RCCB", rating: "40A 30mA", on: true },
        { id: "Q1", type: "mcb", n: 1, x: 200, y: 170, tag: "Đèn", rating: "10 A", on: true },
        { id: "Q2", type: "mcb", n: 1, x: 244, y: 170, tag: "Ổ cắm", rating: "16 A", on: true },
        { id: "D", type: "lamp", top: true, x: 230, y: 300, name: "Đèn" },
        { id: "O", type: "sock", top: true, x: 290, y: 300, name: "Ổ cắm" },
        { id: "j1", type: "j", x: 213, y: 158 }, { id: "j2", type: "j", x: 123, y: 286 }, { id: "j3", type: "j", x: 238, y: 286 },
      ],
      wires: [
        W("S.L", "QF.i1", "L", { lane: 66 }), W("S.N", "QF.i0", "N", { lane: 72 }),
        W("QF.o0", "RC.i0", "N"), W("QF.o1", "RC.i1", "L"),
        W("RC.o1", "j1.j", "L", { pts: [[141, 244], [186, 244], [186, 158]] }), W("j1.j", "Q1.i0", "L"), W("j1.j", "Q2.i0", "L", { pts: [[257, 158]] }),
        W("Q1.o0", "D.y", "L", { pts: [[213, 276], [258, 276]] }), W("Q2.o0", "O.L", "L", { pts: [[257, 266], [330, 266]] }),
        W("RC.o0", "j2.j", "N"), W("j2.j", "j3.j", "N"), W("j3.j", "D.x", "N"), W("j3.j", "O.N", "N", { pts: [[302, 286]] }),
        W("S.PE", "O.PE", "PE", { pts: [[50, 358], [384, 358], [384, 292], [316, 292]] }),
      ],
    },
    "ba-pha-tai": {
      w: 340, h: 262, legend: ["L1", "L2", "L3", "N"], alt: "Ba đèn 220 V chia đều trên ba pha của nguồn 380/220 V",
      parts: [
        { id: "S", type: "src3", x: 8, y: 8 },
        { id: "Q", type: "mcb", n: 3, x: 146, y: 80, tag: "MCB 3P", rating: "20 A", on: true },
        { id: "D1", type: "lamp", top: true, x: 160, y: 200, label: "Đ1 (L1–N)" },
        { id: "D2", type: "lamp", top: true, x: 220, y: 200, label: "Đ2 (L2–N)" },
        { id: "D3", type: "lamp", top: true, x: 280, y: 200, label: "Đ3 (L3–N)" },
        { id: "j1", type: "j", x: 188, y: 186 }, { id: "j2", type: "j", x: 248, y: 186 },
      ],
      wires: [
        W("S.L3", "Q.i2", "L3", { lane: 64 }), W("S.L2", "Q.i1", "L2", { lane: 68 }), W("S.L1", "Q.i0", "L1", { lane: 72 }),
        W("Q.o0", "D1.x", "L1", { pts: [[159, 170], [168, 170]] }), W("Q.o1", "D2.x", "L2", { pts: [[177, 162], [228, 162]] }), W("Q.o2", "D3.x", "L3", { pts: [[195, 154], [288, 154]] }),
        W("S.N", "j1.j", "N", { pts: [[20, 186]] }), W("j1.j", "D1.y", "N"), W("j1.j", "j2.j", "N"), W("j2.j", "D2.y", "N"), W("j2.j", "D3.y", "N", { pts: [[308, 186]] }),
      ],
    },
    "khoi-dong-tu": {
      w: 400, h: 432, legend: ["L1", "L2", "L3", "N", "PE", "K"], alt: "Mạch khởi động trực tiếp động cơ 3 pha bằng contactor có tự giữ",
      parts: [
        { id: "S", type: "src3", x: 8, y: 8 },
        { id: "QF", type: "mcb", n: 3, x: 136, y: 80, tag: "QF", rating: "3P 16 A", on: true },
        { id: "KM", type: "km", x: 135, y: 180, tag: "KM" },
        { id: "OL", type: "ol", x: 135, y: 270, tag: "OL", label: "" },
        { id: "M", type: "mot3", x: 127, y: 336, name: "Động cơ" },
        { id: "a1", type: "aux", of: "OL", nc: true, x: 310, y: 170, n1: "95", n2: "96", label: "OL" },
        { id: "SB1", type: "pb", nc: true, x: 310, y: 226, label: "Stop" },
        { id: "SB2", type: "pb", x: 310, y: 290, label: "Start" },
        { id: "a2", type: "aux", of: "KM", x: 350, y: 290, n1: "13", n2: "14", label: "KM" },
        { id: "C", type: "coil", of: "KM", x: 310, y: 356, tag: "KM" },
        { id: "jc", type: "j", x: 185, y: 160 }, { id: "j4", type: "j", x: 330, y: 280 }, { id: "j5", type: "j", x: 330, y: 346 },
      ],
      wires: [
        W("S.L3", "QF.i2", "L3", { lane: 64 }), W("S.L2", "QF.i1", "L2", { lane: 68 }), W("S.L1", "QF.i0", "L1", { lane: 72 }),
        W("QF.o0", "KM.1", "L1"), W("QF.o1", "KM.3", "L2"), W("QF.o2", "jc.j", "L3"), W("jc.j", "KM.5", "L3"),
        W("KM.2", "OL.1", "L1"), W("KM.4", "OL.3", "L2"), W("KM.6", "OL.5", "L3"),
        W("OL.2", "M.U", "L1"), W("OL.4", "M.V", "L2"), W("OL.6", "M.W", "L3"),
        W("S.PE", "M.PE", "PE", { pts: [[42, 378]] }),
        W("jc.j", "a1.a", "K", { pts: [[330, 160]] }), W("a1.b", "SB1.a", "K"), W("SB1.b", "j4.j", "K"),
        W("j4.j", "SB2.a", "K"), W("j4.j", "a2.a", "K", { pts: [[370, 280]] }),
        W("SB2.b", "j5.j", "K"), W("a2.b", "j5.j", "K", { pts: [[370, 346]] }), W("j5.j", "C.A1", "K"),
        W("C.A2", "S.N", "N", { pts: [[330, 420], [20, 420]] }),
      ],
    },
    "dao-chieu": {
      w: 528, h: 462, legend: ["L1", "L2", "L3", "N", "PE", "K"], alt: "Mạch đảo chiều động cơ 3 pha có khoá chéo",
      parts: [
        { id: "S", type: "src3", x: 8, y: 8 },
        { id: "QF", type: "mcb", n: 3, x: 136, y: 76, tag: "QF", rating: "3P 16 A", on: true },
        { id: "KM1", type: "km", x: 135, y: 190, tag: "KM1" },
        { id: "KM2", type: "km", x: 235, y: 190, tag: "KM2" },
        { id: "OL", type: "ol", x: 135, y: 296, tag: "OL" },
        { id: "M", type: "mot3", x: 127, y: 360, name: "Động cơ" },
        { id: "a0", type: "aux", of: "OL", nc: true, x: 364, y: 96, n1: "95", n2: "96", label: "OL" },
        { id: "SB1", type: "pb", nc: true, x: 364, y: 150, label: "Stop" },
        { id: "SB2", type: "pb", x: 320, y: 214, label: "Thuận" },
        { id: "h1", type: "aux", of: "KM1", x: 364, y: 214, n1: "13", n2: "14", label: "KM1" },
        { id: "i2", type: "aux", of: "KM2", nc: true, x: 320, y: 278, n1: "21", n2: "22", label: "KM2" },
        { id: "C1", type: "coil", of: "KM1", x: 320, y: 334, tag: "KM1" },
        { id: "SB3", type: "pb", x: 418, y: 214, label: "Ngược" },
        { id: "h2", type: "aux", of: "KM2", x: 462, y: 214, n1: "13", n2: "14", label: "KM2" },
        { id: "i1", type: "aux", of: "KM1", nc: true, x: 418, y: 278, n1: "21", n2: "22", label: "KM1" },
        { id: "C2", type: "coil", of: "KM2", x: 418, y: 334, tag: "KM2" },
        { id: "jL1", type: "j", x: 149, y: 152 }, { id: "jL2", type: "j", x: 167, y: 158 }, { id: "jL3", type: "j", x: 185, y: 164 }, { id: "jc", type: "j", x: 185, y: 148 },
        { id: "o1", type: "j", x: 149, y: 272 }, { id: "o2", type: "j", x: 167, y: 278 }, { id: "o3", type: "j", x: 185, y: 284 },
        { id: "ja", type: "j", x: 384, y: 204 }, { id: "jb", type: "j", x: 438, y: 204 }, { id: "jf", type: "j", x: 340, y: 268 }, { id: "jr", type: "j", x: 438, y: 268 }, { id: "jn", type: "j", x: 340, y: 392 },
      ],
      wires: [
        W("S.L3", "QF.i2", "L3", { lane: 62 }), W("S.L2", "QF.i1", "L2", { lane: 66 }), W("S.L1", "QF.i0", "L1", { lane: 70 }),
        W("QF.o0", "jL1.j", "L1"), W("QF.o1", "jL2.j", "L2"), W("QF.o2", "jc.j", "L3"), W("jc.j", "jL3.j", "L3"),
        W("jL1.j", "KM1.1", "L1"), W("jL2.j", "KM1.3", "L2"), W("jL3.j", "KM1.5", "L3"),
        W("jL1.j", "KM2.1", "L1", { pts: [[249, 152]] }), W("jL2.j", "KM2.3", "L2", { pts: [[267, 158]] }), W("jL3.j", "KM2.5", "L3", { pts: [[285, 164]] }),
        W("KM1.2", "o1.j", "L1"), W("KM1.4", "o2.j", "L2"), W("KM1.6", "o3.j", "L3"),
        W("KM2.2", "o3.j", "L1", { pts: [[249, 284]] }), W("KM2.4", "o2.j", "L2", { pts: [[267, 278]] }), W("KM2.6", "o1.j", "L3", { pts: [[285, 272]] }),
        W("o1.j", "OL.1", "L"), W("o2.j", "OL.3", "L2"), W("o3.j", "OL.5", "L"),
        W("OL.2", "M.U", "L"), W("OL.4", "M.V", "L2"), W("OL.6", "M.W", "L"),
        W("S.PE", "M.PE", "PE", { pts: [[42, 402]] }),
        W("jc.j", "a0.a", "K", { pts: [[358, 148], [358, 86], [384, 86]] }), W("a0.b", "SB1.a", "K"), W("SB1.b", "ja.j", "K"),
        W("ja.j", "SB2.a", "K", { pts: [[340, 204]] }), W("ja.j", "h1.a", "K"), W("ja.j", "jb.j", "K"), W("jb.j", "SB3.a", "K"), W("jb.j", "h2.a", "K", { pts: [[482, 204]] }),
        W("SB2.b", "jf.j", "K"), W("h1.b", "jf.j", "K", { pts: [[384, 268]] }), W("jf.j", "i2.a", "K"), W("i2.b", "C1.A1", "K"),
        W("SB3.b", "jr.j", "K"), W("h2.b", "jr.j", "K", { pts: [[482, 268]] }), W("jr.j", "i1.a", "K"), W("i1.b", "C2.A1", "K"),
        W("C1.A2", "jn.j", "N"), W("C2.A2", "jn.j", "N", { pts: [[438, 392]] }), W("jn.j", "S.N", "N", { pts: [[340, 452], [20, 452]] }),
      ],
    },
  };
  Object.entries(SIMS).forEach(([id, d]) => Object.assign(d, { id, status }));

  /* ---------- Hình tĩnh ---------- */
  const svgWrap = (w, h, body, alt) => `<svg class="sd-fig-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}" xmlns="http://www.w3.org/2000/svg"><rect width="${w}" height="${h}" fill="#ffffff"/>${body}</svg>`;
  const t = (x, y, s, o) => lab(x, y, s, o);
  const FIGS = {
    /* Một mạch đèn vẽ theo 3 loại bản vẽ */
    "doc-so-do": () => {
      const s = 0.8;
      const row1 = t(14, 22, "1. Sơ đồ nguyên lý", { a: "start", w: 700 }) +
        t(22, 62, "L") + ln([[30, 58], [60, 58]]) + sym("switch", 55, 27.6, s) + ln([[130, 58], [170, 58]]) + sym("lamp", 165, 27.6, s) + ln([[238.6, 58], [280, 58]]) + t(290, 62, "N") +
        t(95, 82, "K", { s: 8 }) + t(205, 82, "Đ", { s: 8 });
      const row2 = t(14, 112, "2. Sơ đồ đơn tuyến (một sợi)", { a: "start", w: 700 }) +
        sym("mcb_sld", 30, 118, s) + sym("lamp_sld", 30, 178, s) + t(110, 146, "Aptomat 10 A", { a: "start" }) + t(110, 210, "Đèn 60 W · dây 2×1,5 mm²", { a: "start" });
      const row3 = t(14, 266, "3. Mặt bằng (ký hiệu bản vẽ thiết kế VN)", { a: "start", w: 700 }) +
        `<rect x="20" y="276" width="270" height="90" fill="none" stroke="#000" stroke-width="2"/>` +
        sym("plan_switch_single", 26, 316, 0.5) + sym("plan_ceiling_lamp", 140, 302, 0.6) +
        `<path d="M48 334 Q100 300 167 323" fill="none" stroke="#000" stroke-width="1" stroke-dasharray="4 3"/>` + t(100, 300, "tuyến dây", { s: 7 });
      return svgWrap(310, 380, row1 + row2 + row3, "Cùng một mạch đèn vẽ theo sơ đồ nguyên lý, đơn tuyến và mặt bằng");
    },
    "mau-day": () => {
      const rows = [["L1", "#8a4b1f", "Pha L1 (một pha: L)", "Nâu"], ["L2", "#22262b", "Pha L2", "Đen"], ["L3", "#7f8790", "Pha L3", "Xám"], ["N", "#1d5fd1", "Trung tính N", "Xanh dương"], ["PE", "pe", "Tiếp địa bảo vệ PE", "Xanh lá sọc vàng"], ["PEN", "pen", "PEN (hệ TN-C)", "Xanh lá – vàng, đầu dây đánh dấu xanh dương"]];
      const body = rows.map(([k, c, n, m], i) => {
        const y = 22 + i * 34;
        const bar = c === "pe" || c === "pen"
          ? `<rect x="16" y="${y - 8}" width="90" height="14" rx="7" fill="#2e9e44"/><rect x="16" y="${y - 8}" width="90" height="14" rx="7" fill="url(#sdStripe)"/>` + (c === "pen" ? `<rect x="16" y="${y - 8}" width="14" height="14" rx="4" fill="#1d5fd1"/><rect x="92" y="${y - 8}" width="14" height="14" rx="4" fill="#1d5fd1"/>` : "")
          : `<rect x="16" y="${y - 8}" width="90" height="14" rx="7" fill="${c}"/>`;
        return bar + t(118, y + 3, k, { a: "start", w: 800 }) + t(150, y + 3, n + " — " + m, { a: "start" });
      }).join("");
      return svgWrap(420, 222, `<defs><pattern id="sdStripe" width="10" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="5" height="14" fill="#f2c500"/></pattern></defs>` + body, "Màu dây theo IEC 60445");
    },
    "noi-day": () => {
      const k = "#20242a";
      const wago = `<rect x="20" y="40" width="80" height="44" rx="6" fill="#f1f3f4" stroke="${k}" stroke-width="1.6"/>` + [0, 1, 2].map((i) => `<rect x="${28 + i * 24}" y="30" width="16" height="22" rx="3" fill="#f59f00" stroke="${k}"/>`).join("") +
        [0, 1, 2].map((i) => `<line x1="${36 + i * 24}" y1="84" x2="${36 + i * 24}" y2="112" stroke="#8a4b1f" stroke-width="4"/>`).join("") + t(60, 132, "Cút nối nhanh (kẹp lò xo)");
      const domino = `<rect x="150" y="44" width="90" height="36" rx="4" fill="#ffffff" stroke="${k}" stroke-width="1.6"/>` + [0, 1, 2].map((i) => `<circle cx="${168 + i * 27}" cy="62" r="7" fill="#d9dde2" stroke="${k}"/><path d="M${163 + i * 27} 62 h10" stroke="${k}" stroke-width="1.6"/>`).join("") +
        `<line x1="120" y1="62" x2="150" y2="62" stroke="#1d5fd1" stroke-width="4"/><line x1="240" y1="62" x2="272" y2="62" stroke="#1d5fd1" stroke-width="4"/>` + t(195, 132, "Cầu đấu (domino) vít siết");
      const cos = `<path d="M300 62 h40" stroke="#8a4b1f" stroke-width="5"/><rect x="336" y="54" width="26" height="16" rx="3" fill="#d6336c"/><path d="M362 62 h12" stroke="#b0b5bb" stroke-width="10"/><circle cx="386" cy="62" r="12" fill="none" stroke="#b0b5bb" stroke-width="7"/>` + t(355, 132, "Đầu cos bấm (cos tròn)");
      return svgWrap(420, 145, wago + domino + cos, "Ba cách nối dây đúng kỹ thuật");
    },
    "cao-do": () => {
      const wall = `<rect x="20" y="16" width="380" height="200" fill="#fbfaf6" stroke="#000" stroke-width="1.5"/><line x1="20" y1="216" x2="400" y2="216" stroke="#000" stroke-width="3"/>`;
      const dim = (x, y1, y2, s) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#1d5fd1" stroke-width="1.2"/><path d="M${x - 4} ${y1 + 6} L${x} ${y1} L${x + 4} ${y1 + 6} M${x - 4} ${y2 - 6} L${x} ${y2} L${x + 4} ${y2 - 6}" fill="none" stroke="#1d5fd1" stroke-width="1.2"/>` + t(x + 8, (y1 + y2) / 2 + 3, s, { a: "start", c: "#1d5fd1" });
      const sw = `<rect x="70" y="90" width="26" height="26" rx="4" fill="#fff" stroke="#000"/><rect x="79" y="96" width="8" height="14" fill="#c7ccd2"/>` + dim(110, 103, 216, "1,2 – 1,4 m (công tắc)");
      const so = `<rect x="230" y="172" width="26" height="26" rx="4" fill="#fff" stroke="#000"/><circle cx="239" cy="185" r="2" fill="#000"/><circle cx="247" cy="185" r="2" fill="#000"/>` + dim(270, 185, 216, "0,3 – 0,4 m (ổ cắm)");
      const k = `<rect x="320" y="118" width="26" height="26" rx="4" fill="#fff" stroke="#000"/><circle cx="329" cy="131" r="2" fill="#000"/><circle cx="337" cy="131" r="2" fill="#000"/>` + dim(356, 131, 216, "≈1,1 m");
      return svgWrap(420, 236, wall + sw + so + k + t(333, 108, "ổ bếp (trên mặt bàn)", { s: 7 }) + t(210, 232, "Sàn hoàn thiện", { s: 8 }), "Độ cao lắp công tắc và ổ cắm thường dùng");
    },
    /* Tủ phân phối căn hộ – sơ đồ đơn tuyến bằng ký hiệu IEC (QElectroTech) */
    "tu-db": () => {
      const s = 0.72;
      let b = sym("kwh_sld", 20, 6, s) + t(100, 34, "Công tơ (điện lực)", { a: "start" }) +
        sym("mccb_sld", 20, 60, s) + t(100, 88, "CB tổng 2P 50 A", { a: "start" }) +
        sym("rcd_sld", 20, 114, s) + t(100, 142, "RCCB 2P 63 A 30 mA (hoặc RCBO từng nhánh)", { a: "start" }) +
        ln([[56, 170], [56, 180]]) + ln([[30, 180], [390, 180]], { w: 3 }) + t(398, 184, "Thanh cái", { a: "end", s: 7 });
      const br = [["lamp_sld", "Chiếu sáng", "MCB 10 A · 1,5 mm²"], ["socket_sld", "Ổ cắm phòng", "MCB 16 A · 2,5 mm²"], ["socket_sld", "Ổ cắm bếp", "MCB 20 A · 2,5 mm²"], ["heater_sld", "Bình nóng lạnh", "RCBO 20 A · 2,5 mm²"], ["socket_sld", "Điều hoà 12000 BTU", "MCB 20 A · 2,5 mm²"]];
      br.forEach(([k, n, r], i) => {
        const x = 20 + i * 76;
        b += ln([[x + 36, 180], [x + 36, 186]]) + sym("mcb_sld", x, 184, s) + sym(k, x, 238, s) + t(x + 36, 306, n, { s: 7.5, w: 700 }) + t(x + 36, 318, r, { s: 6.5 });
      });
      return svgWrap(410, 326, b, "Sơ đồ đơn tuyến tủ điện căn hộ");
    },
    "tiep-dia": () => {
      const sys = (x0, title, tn) => {
        let b = t(x0 + 95, 18, title, { w: 800 });
        b += `<rect x="${x0 + 6}" y="34" width="44" height="64" rx="4" fill="#eef4f6" stroke="#000"/>` + t(x0 + 28, 70, "MBA", { s: 7 });
        const ys = [44, 58, 72, 86];
        ["L1", "L2", "L3", "N"].forEach((n, i) => (b += ln([[x0 + 50, ys[i]], [x0 + 180, ys[i]]], { c: SD.COL[n], w: 2 }) + t(x0 + 188, ys[i] + 3, n, { s: 7, a: "start" })));
        b += ln([[x0 + 60, 86], [x0 + 60, 130]], { w: 1.4 }) + sym("ground", x0 + 39, 118, 0.42) + t(x0 + 66, 146, "nối đất nguồn", { s: 6.5, a: "start" });
        if (tn) b += ln([[x0 + 75, 86], [x0 + 75, 100], [x0 + 180, 100]], { c: SD.COL.PE, w: 2 }) + t(x0 + 188, 103, "PE", { s: 7, a: "start" });
        b += `<rect x="${x0 + 120}" y="112" width="62" height="40" rx="4" fill="#fff" stroke="#000" stroke-dasharray="4 3"/>` + t(x0 + 151, 128, "Thiết bị", { s: 7 }) + t(x0 + 151, 140, "vỏ kim loại", { s: 6.5 });
        b += tn ? ln([[x0 + 168, 100], [x0 + 168, 112]], { c: SD.COL.PE, w: 2 }) : ln([[x0 + 168, 152], [x0 + 168, 166]], { c: SD.COL.PE, w: 2 }) + sym("ground", x0 + 147, 156, 0.42) + t(x0 + 140, 186, "cọc tiếp địa riêng", { s: 6.5 });
        return b;
      };
      return svgWrap(420, 196, sys(0, "Hệ TT (phổ biến nhà dân)", false) + sys(212, "Hệ TN-S (PE riêng từ nguồn)", true), "So sánh hệ nối đất TT và TN-S");
    },
    "hop-cuc": () => {
      const box = (x0, title, star) => {
        const top = ["W2", "U2", "V2"], bot = ["U1", "V1", "W1"];
        let b = t(x0 + 80, 16, title, { w: 800 }) + `<rect x="${x0 + 10}" y="26" width="140" height="110" rx="8" fill="#f8f7f2" stroke="#000" stroke-width="1.4"/>`;
        top.forEach((n, i) => (b += `<circle cx="${x0 + 40 + i * 40}" cy="58" r="9" fill="#d9dde2" stroke="#000"/>` + t(x0 + 40 + i * 40, 44, n, { s: 7 })));
        bot.forEach((n, i) => (b += `<circle cx="${x0 + 40 + i * 40}" cy="104" r="9" fill="#d9dde2" stroke="#000"/>` + t(x0 + 40 + i * 40, 126, n, { s: 7 })));
        if (star) b += `<rect x="${x0 + 34}" y="53" width="92" height="10" rx="3" fill="#b8860b" opacity="0.85"/>`;
        else [0, 1, 2].forEach((i) => (b += `<rect x="${x0 + 35 + i * 40}" y="58" width="10" height="46" rx="3" fill="#b8860b" opacity="0.85"/>`));
        ["L1", "L2", "L3"].forEach((n, i) => (b += ln([[x0 + 40 + i * 40, 113], [x0 + 40 + i * 40, 150]], { c: SD.COL[n], w: 2.4 }) + t(x0 + 40 + i * 40, 160, n, { s: 7 })));
        return b;
      };
      return svgWrap(360, 168, box(0, "Đấu sao (Y)", true) + box(180, "Đấu tam giác (Δ)", false), "Hộp cực động cơ 3 pha đấu sao và tam giác");
    },
    /* Khởi động trực tiếp: mạch động lực + mạch điều khiển, ký hiệu IEC 60617 (QElectroTech).
       Toạ độ cực lấy đúng từ định nghĩa ký hiệu: mccb 28/50/72, contactor 22/44/66, thermal 18/36/54, motor3_6 30/50/70. */
    "kd-truc-tiep": () => {
      const s = 0.9;
      const jog = (xa, ya, xb, yb, ym) => ln([[xa, ya], [xa, ym], [xb, ym], [xb, yb]]);
      const P = (x0, offs) => offs.map((o) => x0 + o * s);
      let b = t(80, 14, "Mạch động lực", { w: 800 }) + t(300, 14, "Mạch điều khiển", { w: 800 });
      const Xm = P(32, [28, 50, 72]), Xk = P(37.4, [22, 44, 66]), Xt = P(44.6, [18, 36, 54]), Xo = P(32, [30, 50, 70]);
      ["L1", "L2", "L3"].forEach((n, i) => (b += t(Xm[i], 26, n, { s: 7 }) + ln([[Xm[i], 30], [Xm[i], 37.4]])));
      b += sym("mccb", 32, 32, s) + t(128, 70, "QF", { a: "start" });
      Xm.forEach((x, i) => (b += ln([[x, 96.8], [Xk[i], 115.4]])));
      b += sym("contactor", 37.4, 110, s, [0, 0, 76, 76]) + t(128, 150, "KM", { a: "start" });
      Xk.forEach((x, i) => (b += jog(x, 174.8, Xt[i], 193.4, 184)));
      b += sym("thermal", 44.6, 188, s, [0, 0, 68, 76]) + t(128, 226, "OL", { a: "start" });
      Xt.forEach((x, i) => (b += jog(x, 252.8, Xo[i], 268, 260)));
      b += sym("motor3_6", 32, 268, s) + t(128, 306, "M 3~", { a: "start" });
      /* mạch điều khiển, đi từ trên xuống */
      const cx = 290;
      b += t(cx, 26, "L (sau QF)", { s: 7.5 }) + ln([[cx, 30], [cx, 38.4]]);
      b += sym("contact_nc", cx - 3.6, 33, s, [46, 0, 54, 76]) + t(cx - 10, 60, "95", { s: 6.5, a: "end" }) + t(cx - 10, 94, "96", { s: 6.5, a: "end" }) + t(cx + 16, 72, "OL 95-96", { a: "start", s: 7 });
      b += ln([[cx, 97.8], [cx, 109.4]]) + sym("button_nc", cx - 46.8, 104, s) + t(cx + 16, 142, "Stop", { a: "start", s: 7 });
      b += ln([[cx, 168.8], [cx, 176]]) + ln([[cx - 40, 176], [cx + 40, 176]]) + dot(cx, 176, "#000", 2.4);
      b += ln([[cx - 40, 176], [cx - 40, 185.4]]) + sym("button_no", cx - 40 - 55.8, 180, s) + t(cx - 78, 226, "Start", { a: "end", s: 7 });
      b += ln([[cx + 40, 176], [cx + 40, 185.4]]) + sym("contact_no", cx + 40 - 45, 180, s) + t(cx + 62, 226, "KM", { a: "start", s: 7 });
      b += ln([[cx - 40, 244.8], [cx - 40, 252], [cx + 40, 252], [cx + 40, 244.8]]) + dot(cx, 252, "#000", 2.4) + ln([[cx, 252], [cx, 259.8]]);
      b += sym("relay", cx - 18, 258, s, [0, 0, 40, 76]) + t(cx + 22, 294, "Cuộn hút KM", { a: "start", s: 7 });
      b += ln([[cx, 324.6], [cx, 332]]) + t(cx, 344, "N", { s: 8 });
      return svgWrap(400, 352, b, "Sơ đồ nguyên lý khởi động trực tiếp động cơ 3 pha");
    },
    /* Sao – tam giác: KM cấp U1 V1 W1 qua OL (dòng pha); KMΔ lấy nguồn sau KM nối U1–W2, V1–U2, W1–V2; KMY chập U2 V2 W2. */
    "sao-tam-giac": () => {
      const s = 0.8;
      const jog = (xa, ya, xb, yb, ym) => ln([[xa, ya], [xa, ym], [xb, ym], [xb, yb]]);
      const P = (x0, offs) => offs.map((o) => x0 + o * s);
      let b = t(190, 12, "Mạch động lực khởi động sao – tam giác", { w: 800 });
      const Xm = P(30, [28, 50, 72]), Xk = P(34.8, [22, 44, 66]), Xt = P(41.2, [18, 36, 54]), Xo = P(30, [30, 50, 70]);
      const Xd = P(170, [22, 44, 66]), Xy = P(270, [22, 44, 66]);
      ["L1", "L2", "L3"].forEach((n, i) => (b += t(Xm[i], 26, n, { s: 7 }) + ln([[Xm[i], 29], [Xm[i], 34.8]])));
      b += sym("mccb", 30, 30, s) + t(118, 64, "QF", { a: "start" });
      b += sym("contactor", 34.8, 96, s, [0, 0, 76, 76]) + t(118, 130, "KM", { a: "start" });
      Xm.forEach((x, i) => (b += ln([[x, 87.6], [Xk[i], 100.8]])));
      /* sau KM: rẽ nhánh sang KMΔ (chấm nối), rồi đi tiếp qua OL */
      const tapY = [158, 164, 170];
      Xk.forEach((x, i) => (b += jog(x, 153.6, Xt[i], 184.8, 177) + dot(x, tapY[i], "#000", 2.2) + ln([[x, tapY[i]], [Xd[i], tapY[i]], [Xd[i], 254.8]])));
      b += sym("thermal", 41.2, 180, s, [0, 0, 68, 76]) + t(118, 214, "OL", { a: "start" });
      Xt.forEach((x, i) => (b += jog(x, 237.6, Xo[i], 252, 245)));
      b += sym("motor3_6", 30, 252, s) + t(114, 286, "Động cơ", { a: "start", s: 7.5 });
      b += sym("contactor", 170, 250, s, [0, 0, 76, 76]) + t(228, 284, "KMΔ", { a: "start" });
      b += sym("contactor", 270, 250, s, [0, 0, 76, 76]) + t(328, 284, "KMY", { a: "start" });
      /* KMΔ ra: cực 1 (pha của U1) → W2, cực 2 (V1) → U2, cực 3 (W1) → V2 */
      const outY = [322, 330, 338], toX = [Xo[2], Xo[0], Xo[1]];
      Xd.forEach((x, i) => (b += ln([[x, 307.6], [x, outY[i]], [toX[i], outY[i]], [toX[i], 312.8]]) + dot(x, outY[i], "#000", 2.2)));
      /* KMY: dưới nối vào 3 đường U2/V2/W2, trên chập lại thành điểm sao */
      Xy.forEach((x, i) => (b += ln([[x, 307.6], [x, outY[i]], [Xd[i], outY[i]]])));
      b += ln([[Xy[0], 254.8], [Xy[0], 244], [Xy[2], 244], [Xy[2], 254.8]]) + ln([[Xy[1], 244], [Xy[1], 254.8]]) + dot(Xy[1], 244, "#000", 2.2) + t(Xy[1], 236, "điểm sao", { s: 7 });
      b += t(14, 358, "Chạy sao: KM + KMY hút. Chạy tam giác: KM + KMΔ hút. KMY và KMΔ phải khoá chéo.", { s: 7, a: "start" });
      return svgWrap(370, 368, b, "Mạch động lực khởi động sao tam giác");
    },
    "mot-pha-tu": () => {
      const s = 0.85;
      let b = t(30, 24, "L", { s: 9 }) + ln([[40, 20], [300, 20]], { c: SD.COL.L, w: 2 }) + t(30, 222, "N", { s: 9 }) + ln([[40, 218], [300, 218]], { c: SD.COL.N, w: 2 });
      b += ln([[110, 20], [110, 66]]) + sym("inductor", 67.5, 60.9, s) + t(130, 100, "Cuộn chạy (chính)", { a: "start", s: 7.5 }) + ln([[110, 120.4], [110, 218]]);
      b += ln([[230, 20], [230, 40]]) + sym("capacitor_schem", 187.5, 34.9, s) + t(250, 64, "Tụ ngậm", { a: "start", s: 7.5 }) + ln([[230, 95], [230, 112]]);
      b += sym("inductor", 187.5, 106.9, s) + t(250, 146, "Cuộn đề (phụ)", { a: "start", s: 7.5 }) + ln([[230, 166.4], [230, 218]]);
      b += dot(110, 20, "#000", 2.4) + dot(230, 20, "#000", 2.4) + dot(110, 218, "#000", 2.4) + dot(230, 218, "#000", 2.4);
      return svgWrap(330, 236, b, "Động cơ một pha có tụ: cuộn chính và cuộn phụ nối tiếp tụ");
    },
  };

  /* ---------- Trang danh sách + chi tiết ---------- */
  const GROUPS = [
    ["nen-tang", "Nền tảng"], ["chieu-sang", "Chiếu sáng"], ["o-cam", "Ổ cắm & thiết bị"],
    ["tu-dien", "Tủ điện & nguồn"], ["dong-co", "Động cơ & điều khiển"], ["kiem-tra", "Kiểm tra & sửa lỗi"],
  ];
  let ctx = {};
  const esc = (s) => (ctx.esc ? ctx.esc(s) : String(s));
  const L = () => window.SD_BAI || [];
  function hero(title, sub) {
    return `<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">Nghề điện</p><h1>${title}</h1><p class="sub">${sub}</p></div></div></section>`;
  }
  function thumb(it) {
    if (it.sim) return `<span class="sd-badge">Mô phỏng</span>`;
    if (it.fig) return `<span class="sd-badge ghost">Có hình</span>`;
    return "";
  }
  function renderList(view, grp) {
    document.title = "Sơ đồ & đi dây · wh indel";
    const all = L();
    const nSim = all.filter((x) => x.sim).length;
    view.innerHTML = `${hero("Sơ đồ &amp; đi dây", `${all.length} bài từ đọc sơ đồ tới mạch động cơ, ${nSim} bài có mô phỏng bấm thử được`)}
      <div class="dc-rule fade" role="note"><b>Nhớ:</b> cắt nguồn → khoá, treo biển (LOTO) → thử bằng bút thử 2 cực/VOM rồi mới chạm vào dây. Đo nguội khi đã cắt điện, đo nóng chỉ ở thang V~.</div>
      <nav class="sd-path fade" aria-label="Lộ trình">${GROUPS.map(([k, n], i) => `<a class="sd-step${grp === k ? " is-on" : ""}" href="#/so-do${grp === k ? "" : "?n=" + k}" ${grp === k ? 'aria-current="true"' : ""}><i>${i + 1}</i><span>${n}</span><small>${all.filter((x) => x.grp === k).length} bài</small></a>`).join("")}</nav>
      ${GROUPS.filter(([k]) => !grp || grp === k).map(([k, n], gi) => {
        const items = all.filter((x) => x.grp === k);
        return `<section class="sd-sec fade"><h2><span class="sd-num">${GROUPS.findIndex((g) => g[0] === k) + 1}</span>${n}</h2><div class="sd-list">${items.map((it) => `<a class="sd-card" href="#/so-do/${it.id}"><b>${esc(it.title)}</b><span>${esc(it.sum)}</span><em>${thumb(it)}<small>${esc(it.time || "")}</small></em></a>`).join("")}</div></section>`;
      }).join("")}`;
  }
  function list(items, cls = "") {
    return items && items.length ? `<ul class="sd-ul ${cls}">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  }
  function table(tb) {
    if (!tb) return "";
    return `<div class="sd-table-wrap"><table class="sd-table"><thead><tr>${tb.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${tb.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>${tb.note ? `<p class="sd-small">${esc(tb.note)}</p>` : ""}`;
  }
  function renderDetail(view, id) {
    const all = L();
    const it = all.find((x) => x.id === id);
    if (!it) return renderList(view, "");
    document.title = `${it.title} · wh indel`;
    const idx = all.indexOf(it), prev = all[idx - 1], next = all[idx + 1];
    const g = GROUPS.find((x) => x[0] === it.grp) || ["", ""];
    const tools = (it.tools || []).map((tid) => {
      const tool = ((window.DC && window.DC.tools) || []).find((x) => x.id === tid);
      return tool ? `<a href="#/dung-cu/${tid}">${esc(tool.vi)}</a>` : "";
    }).filter(Boolean);
    const sec = (title, inner) => (inner ? `<section class="dc-part"><h2>${title}</h2>${inner}</section>` : "");
    view.innerHTML = `<article class="dc-article sd-article fade">
      <nav class="dc-crumb" aria-label="Vị trí"><a href="#/so-do">Sơ đồ &amp; đi dây</a> › <a href="#/so-do?n=${it.grp}">${g[1]}</a></nav>
      <h1>${esc(it.title)}</h1>
      ${it.en ? `<p class="dc-en" lang="en">${esc(it.en)}</p>` : ""}
      <div class="sd-key"><b>Ý chính</b><p>${esc(it.sum)}</p></div>
      <dl class="sd-meta">
        ${it.time ? `<div><dt>Thời gian</dt><dd>${esc(it.time)}</dd></div>` : ""}
        ${it.level ? `<div><dt>Mức</dt><dd>${esc(it.level)}</dd></div>` : ""}
        ${it.parts && it.parts.length ? `<div><dt>Vật tư</dt><dd>${esc(it.parts.join(", "))}</dd></div>` : ""}
        ${tools.length ? `<div><dt>Dụng cụ</dt><dd>${tools.join(", ")}</dd></div>` : ""}
      </dl>
      <p class="dc-lead">${esc(it.intro)}</p>
      ${it.sim && SIMS[it.sim] ? SD.simHtml(SIMS[it.sim]) : ""}
      ${it.simTry ? `<div class="sd-try"><b>Thử trên mô phỏng</b>${list(it.simTry)}</div>` : ""}
      ${it.fig && FIGS[it.fig] ? `<figure class="sd-fig">${FIGS[it.fig]()}<figcaption>${esc(it.figCap || "")}${it.figIec ? " Ký hiệu theo IEC 60617, hình học lấy từ bộ QElectroTech Elements (CC BY 3.0)." : ""}</figcaption></figure>` : ""}
      ${(it.blocks || []).map((b) => sec(esc(b.h), (b.p ? `<p>${esc(b.p)}</p>` : "") + list(b.ul) + table(b.table))).join("")}
      ${sec("Các bước làm", it.steps && it.steps.length ? `<ol class="dc-steps">${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "")}
      ${it.cold || it.hot ? `<section class="dc-part"><h2>Kiểm tra: đo nguội và đo nóng</h2><div class="dc-two">${it.cold ? `<div class="dc-cold"><h3>Đo nguội (đã cắt điện)</h3>${list(it.cold)}</div>` : ""}${it.hot ? `<div class="dc-hot"><h3>Đo nóng (có điện, thang V~)</h3>${list(it.hot)}</div>` : ""}</div></section>` : ""}
      ${sec("An toàn", it.safety && it.safety.length ? `<div class="warn-box">${list(it.safety)}</div>` : "")}
      ${sec("Lỗi hay gặp", list(it.mistakes))}
      ${sec("Theo chuẩn", list(it.std, "sd-std"))}
      ${it.rel && it.rel.length ? sec("Bài liên quan", `<p class="dc-rel">${it.rel.map((r) => all.find((x) => x.id === r)).filter(Boolean).map((r) => `<a href="#/so-do/${r.id}">${esc(r.title)}</a>`).join("")}</p>`) : ""}
      ${it.subj && it.subj.length ? sec("Môn học liên quan", `<p class="dc-rel">${it.subj.map((s) => `<a href="#/subject/${s}">${esc(ctx.subjectName ? ctx.subjectName(s) : s)}</a>`).join("")}</p>`) : ""}
      <nav class="sd-pn" aria-label="Bài trước, bài sau">${prev ? `<a href="#/so-do/${prev.id}"><small>Bài trước</small>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="nx" href="#/so-do/${next.id}"><small>Bài tiếp</small>${esc(next.title)}</a>` : ""}</nav>
    </article>`;
    view.querySelectorAll("[data-sd-sim]").forEach((box) => SD.mount(box, SIMS[box.getAttribute("data-sd-sim")]));
  }
  function render(view, id, c) {
    ctx = c || {};
    const q = (location.hash.split("?")[1] || "").match(/(?:^|&)n=([\w-]+)/);
    if (id) renderDetail(view, id);
    else renderList(view, q ? q[1] : "");
  }
  Object.assign(SD, { SIMS, FIGS, GROUPS, render });
})();
