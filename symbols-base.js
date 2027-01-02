/* ===== Thư viện ký hiệu điện — phần nền =====
   SVG nội tuyến, nét mảnh, dùng chung cho cả 3 loại sơ đồ.
   Quy ước: viewBox 100×76, nét chính 1.5 (nét phụ 0.75, nét đứt 0.75) — đồng bộ catalog 08-thu-vien-ky-hieu-dien. */
(() => {
  "use strict";

  /* v237 — Phong cach net ve ky thuat CAD/giao trinh Ve dien: moi net den tuyet doi,
     do day dong nhat 1.5 (net phu 0.75, net dut 0.75), dau net vuong, noi goc nhon;
     chu Arial deu khong dam. Thuoc tinh dat thang trong SVG do bo sinh phat ra,
     khong phu thuoc CSS mau/net nhu truoc. Lop mau day dan (c-l/c-n/c-pe/c-ye)
     khong con dung mau: phan biet bang chu L/N/PE va net dut cho PEN/PE. */
  const INK = "#000000";
  const shapeAttrs = (c = "s") => {
    const tokens = String(c).split(/\s+/).filter(Boolean);
    if (tokens.includes("fill")) return ` fill="${INK}" stroke="none"`;
    const isDash = tokens.includes("dash") || tokens.includes("c-ye");
    const width = isDash ? "0.75" : tokens.includes("thin") ? "0.75" : null;
    return (width ? ` stroke-width="${width}"` : "") + (isDash ? ' stroke-dasharray="6 3"' : "");
  };
  const S = (body, extra = "") =>
    `<svg viewBox="0 0 100 76" class="sym-svg ${extra}" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">${body}</g></svg>`;
  const P = (d, c = "s") => `<path d="${d}"${shapeAttrs(c)}/>`;
  const L = (x1, y1, x2, y2, c = "s") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${shapeAttrs(c)}/>`;
  const C = (x, y, r, c = "s") => `<circle cx="${x}" cy="${y}" r="${r}"${shapeAttrs(c)}/>`;
  const R = (x, y, w, h, c = "s", rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ""}${shapeAttrs(c)}/>`;
  const T = (x, y, t, c = "t") => {
    const tokens = String(c).split(/\s+/);
    const size = tokens.includes("tag") ? 13 : tokens.includes("small") ? 7 : tokens.includes("tiny") ? 5.5 : 9;
    return `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" fill="${INK}" stroke="none" text-anchor="middle" dominant-baseline="central">${t}</text>`;
  };
  const D = (x, y, _lop) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${INK}" stroke="none"/>`;
  const A = (cx, cy, r, a1, a2, c = "s") => {
    const p = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
    const [x1, y1] = p(a1);
    const [x2, y2] = p(a2);
    return P(`M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`, c);
  };
  const tag = (code, glyph = "") =>
    S(R(22, 12, 56, 52, "s dash") + glyph + T(50, 47, code, "t tag"));

  /* Đầu cực có nhãn — dùng cho sơ đồ nối dây. */
  const term = (x, y, label, side = "left") =>
    D(x, y) + T(side === "left" ? x - 7 : x + 8, y, label, "t small");

  window.__SYM = { S, P, L, C, R, T, D, A, tag, term };

  const COND = {
    cond_l: S(
      L(10, 40, 90, 40, "s c-l") +
        D(10, 40, "fill c-l") +
        D(90, 40, "fill c-l") +
        R(43, 12, 14, 14, "s c-l") +
        T(50, 19, "L", "t tag")
    ),
    cond_n: S(
      L(10, 40, 90, 40, "s c-n") +
        D(10, 40, "fill c-n") +
        D(90, 40, "fill c-n") +
        R(43, 12, 14, 14, "s c-n") +
        T(50, 19, "N", "t tag")
    ),
    cond_pe: S(
      L(10, 40, 90, 40, "s c-pe") +
        D(10, 40) +
        D(90, 40) +
        R(40, 12, 20, 14, "s c-pe") +
        T(50, 19, "PE", "t tag")
    ),
    cond_pen: S(
      L(10, 40, 50, 40, "s c-pe") +
        L(50, 40, 90, 40, "s c-ye") +
        D(10, 40, "fill c-pe") +
        D(90, 40, "fill c-ye2") +
        R(36, 12, 28, 14, "s") +
        T(50, 19, "PEN", "t tag")
    ),
    cond_3p: S(
      L(10, 22, 90, 22, "s c-l") +
        L(10, 38, 90, 38, "s c-l") +
        L(10, 54, 90, 54, "s c-l") +
        T(18, 14, "L1", "t small") +
        T(18, 30, "L2", "t small") +
        T(18, 46, "L3", "t small")
    ),
    term_12: S(R(20, 24, 60, 28, "s") + D(32, 38) + D(68, 38) + T(32, 18, "1", "t small") + T(68, 18, "2", "t small") + L(38, 38, 62, 38, "s thin")),
    term_uvw: S(
      R(14, 20, 72, 36, "s") +
        D(30, 34) +
        D(50, 34) +
        D(70, 34) +
        T(30, 28, "U1", "t tiny") +
        T(50, 28, "V1", "t tiny") +
        T(70, 28, "W1", "t tiny") +
        D(30, 46) +
        D(50, 46) +
        D(70, 46) +
        T(30, 53, "U2", "t tiny") +
        T(50, 53, "V2", "t tiny") +
        T(70, 53, "W2", "t tiny") +
        T(50, 66, "Động cơ 3 pha", "t tiny")
    ),
    term_9596: S(
      L(10, 38, 34, 38, "s") +
        L(66, 38, 90, 38, "s") +
        D(34, 38) +
        D(66, 38) +
        P("M34 38 L58 26", "s") +
        T(20, 28, "95", "t small") +
        T(80, 28, "96", "t small") +
        T(50, 58, "NC", "t tiny")
    ),
  };

  const TAGS = {
    tag_qf: tag("QF", P("M40 34 L56 24 M58 20 l5 5 M63 20 l-5 5", "thin")),
    tag_km: tag("KM", P("M40 19 L54 12", "thin") + R(38, 24, 24, 12, "thin") + L(50, 24, 50, 19, "thin")),
    tag_fr: tag("FR", P("M36 30 l5-6 5 6 5-6 5 6 5-6 5 6", "thin")),
    tag_ka: tag("KA", P("M38 21 L54 14", "thin") + R(38, 25, 24, 11, "thin")),
    tag_fu: tag("FU", R(46, 20, 8, 16, "thin") + L(50, 18, 50, 38, "thin")),
    tag_xt: tag("XT", R(34, 26, 32, 8, "thin") + L(38, 26, 38, 34, "thin") + L(46, 26, 46, 34, "thin") + L(54, 26, 54, 34, "thin") + L(62, 26, 62, 34, "thin")),
    tag_m: tag("M", C(50, 28, 9, "thin") + T(50, 28, "M", "t tiny")),
    tag_t: tag("T", P("M42 20 q-8 8 0 16 M58 20 q8 8 0 16", "thin") + L(46, 20, 46, 36, "thin") + L(54, 20, 54, 36, "thin")),
    tag_g: tag("G", C(50, 28, 9, "thin") + T(50, 28, "G", "t tiny")),
    tag_ta: tag("TA", C(50, 28, 10, "thin") + L(40, 28, 60, 28, "thin")),
    tag_tv: tag("TV", C(44, 28, 8, "thin") + C(56, 28, 8, "thin")),
  };

  window.DIEN_SYMBOLS = Object.assign(window.DIEN_SYMBOLS || {}, COND, TAGS);
})();
