/* ===== Ký hiệu phụ tải: sơ đồ nguyên lí + sơ đồ nối dây ===== */
(() => {
  "use strict";
  const { S, P, L, C, R, T, D, A, term } = window.__SYM;

  const loadBox = (label, left, right, glyph = "", sub = "") =>
    S(
      R(18, 8, 64, 58, "s") +
        glyph +
        T(50, 55, label, "t small") +
        (sub ? T(50, 62, sub, "t tiny") : "") +
        left.map(([y, n]) => term(18, y, n, "left")).join("") +
        right.map(([y, n]) => term(82, y, n, "right")).join("")
    );

  const lampGlyph = C(50, 26, 9, "s") + P("M44 20 l12 12 M56 20 l-12 12", "s thin");
  const tubeGlyph = R(28, 20, 44, 12, "s") + L(32, 26, 68, 26, "s thin");
  const bellGlyph = P("M34 38 a16 16 0 0 1 32 0", "s") + L(30, 38, 70, 38, "s") + C(50, 43, 2.5, "fill");
  const bladeAt = (cx, cy, a) =>
    `<path d="M${cx} ${cy} L${cx - 16} ${cy - 8} L${cx - 18} ${cy + 2} L${cx - 4} ${cy + 4} Z" transform="rotate(${a} ${cx} ${cy})" class="s thin"/>`;
  const fanGlyph =
    C(50, 26, 3, "fill") + bladeAt(50, 26, 0) + bladeAt(50, 26, 120) + bladeAt(50, 26, 240);
  const motorGlyph = (sym) => C(50, 26, 13, "s") + T(50, 26, "M", "t tag") + T(50, 36, sym, "t tiny");
  const trafoGlyph =
    P("M40 18 q-7 8 0 16 M40 18 q7 8 0 16", "s thin") +
    P("M60 18 q-7 8 0 16 M60 18 q7 8 0 16", "s thin") +
    L(47, 16, 47, 36, "s thin") +
    L(53, 16, 53, 36, "s thin");
  const heaterGlyph = R(38, 18, 24, 16, "s") + P("M42 26 h6 l3-6 4 12 4-6 h5", "s thin");
  const kwhGlyph = C(50, 26, 13, "s") + T(50, 26, "kWh", "t small");
  const ledGlyph =
    P("M42 19 L42 33 L55 26 Z", "s thin") +
    L(55, 19, 55, 33, "s thin") +
    P("M57 20 l8-8 M65 12 l-6 1 M65 12 l-1 6", "s thin") +
    P("M52 17 l8-8 M60 9 l-6 1 M60 9 l-1 6", "s thin");
  const acGlyph =
    C(50, 26, 12, "s thin") +
    C(50, 26, 2.5, "fill") +
    L(50, 26, 50, 16, "s thin") +
    L(50, 26, 42, 31, "s thin") +
    L(50, 26, 58, 31, "s thin");

  const OBJ = {
    /* ---------------- Sơ đồ nguyên lí: vật dụng ---------------- */
    lamp: S(
      L(8, 38, 36, 38, "s") +
        C(50, 38, 14, "s") +
        P("M41 29 L59 47 M59 29 L41 47", "s thin") +
        L(64, 38, 92, 38, "s")
    ),
    fluorescent: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-15-04 Luminaire; Fluorescent lamp, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(6, 38, 94, 38, "s") + L(15, 31, 15, 45, "s") + L(85, 31, 85, 45, "s")
    ),
    bell: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 08-10-06 Bell, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(18, 38, 82, 38, "s") + A(50, 38, 32, 180, 360, "s") + L(34, 38, 34, 72, "s") + L(66, 38, 66, 72, "s")
    ),
    ceiling_fan: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-16-02 Fan, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(2, 38, 26, 38, "s") + R(26, 14, 48, 48, "s") + `<ellipse cx="44" cy="38" rx="6" ry="3.6"/><ellipse cx="56" cy="38" rx="6" ry="3.6"/>`
    ),
    utility_source: S(
      P("M32 14 L68 14 L50 38 Z", "s") +
        L(50, 38, 50, 70, "s")
    ),
    junction_connected: S(
      L(16, 38, 84, 38, "s") +
        L(50, 14, 50, 62, "s") +
        D(50, 38)
    ),
    junction_unconnected: S(
      L(16, 38, 84, 38, "s") +
        L(50, 14, 50, 28, "s") +
        P("M50 28 A10 10 0 0 1 50 48", "s") +
        L(50, 48, 50, 62, "s")
    ),
    ballast: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-15-10 Auxiliary apparatus for discharge lamp, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(6, 38, 26, 38, "s") + R(26, 26, 48, 24, "s") + R(38, 32, 24, 12, "fill") + L(74, 38, 94, 38, "s")
    ),
    plug: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 03-03-03 Contact, male (phích cắm), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(2, 38, 34, 38, "s") + R(34, 33.2, 32, 9.6, "fill") + L(66, 38, 98, 38, "s")
    ),
    motor1: S(C(50, 34, 20, "s") + T(50, 32, "M", "t tag") + T(50, 46, "1~", "t small") + L(50, 6, 50, 14, "s") + L(50, 54, 50, 70, "s")),
    motor3: S(C(50, 34, 20, "s") + T(50, 32, "M", "t tag") + T(50, 46, "3~", "t small") + L(50, 6, 50, 14, "s") + L(50, 54, 50, 70, "s")),
    /* Động cơ 3 pha 6 chân (đối chiếu catalog motor.induction_3ph_6terminals).
       Giữ riêng key mới để bản vẽ cũ dùng motor3 (đơn tuyến 2 dây) không bị đứt dây. */
    motor3_6: S(C(50, 34, 19, "s") + T(50, 31, "M", "t tag") + T(50, 45, "3~", "t small") +
      L(30, 0, 30, 15, "s") + L(50, 0, 50, 15, "s") + L(70, 0, 70, 15, "s") +
      L(30, 53, 30, 76, "s") + L(50, 53, 50, 76, "s") + L(70, 53, 70, 76, "s") +
      T(28, 6, "U1", "t small") + T(48, 6, "V1", "t small") + T(68, 6, "W1", "t small") +
      T(28, 70, "U2", "t small") + T(48, 70, "V2", "t small") + T(68, 70, "W2", "t small")),
    transformer: S(
      L(18, 10, 18, 24, "s") +
        P("M18 24 a7 7 0 0 1 14 0 a7 7 0 0 1 14 0 a7 7 0 0 1 14 0 a7 7 0 0 1 14 0", "s") +
        L(74, 24, 74, 10, "s") +
        L(14, 36, 86, 36, "s thin") +
        L(14, 41, 86, 41, "s thin") +
        P("M18 52 a7 7 0 0 0 14 0 a7 7 0 0 0 14 0 a7 7 0 0 0 14 0 a7 7 0 0 0 14 0", "s") +
        L(18, 52, 18, 66, "s") +
        L(74, 52, 74, 66, "s")
    ),
    generator: S(C(50, 34, 20, "s") + T(50, 32, "G", "t tag") + P("M40 42 q5-8 10 0 q5 8 10 0", "s thin") + L(50, 6, 50, 14, "s") + L(50, 54, 50, 70, "s")),
    heater: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 04-01-12 Heating element, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 3, 50, 17, "s") + R(43, 17, 14, 42, "s") + L(43, 24, 57, 24, "s") + L(43, 38, 57, 38, "s") + L(43, 52, 57, 52, "s") + L(50, 59, 50, 73, "s")
    ),
    kwh: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 08-04-03 Watt-hour meter, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 0, 50, 6, "s") + R(28, 6, 44, 22, "s") + R(28, 28, 44, 44, "s") + T(50, 52, "Wh", "t tag") + L(50, 72, 50, 76, "s")
    ),
    res_schem: S(L(50, 6, 50, 20, "s") + R(38, 20, 24, 36, "s") + L(50, 56, 50, 70, "s")),
    capacitor_schem: S(
      L(50, 6, 50, 30, "s") +
        L(32, 30, 68, 30, "s") +
        L(32, 42, 68, 42, "s") +
        L(50, 42, 50, 70, "s")
    ),
    inductor: S(
      L(50, 6, 50, 18, "s") +
        P("M50 18 A7 7 0 0 1 50 32 A7 7 0 0 1 50 46 A7 7 0 0 1 50 60", "s") +
        L(50, 60, 50, 70, "s")
    ),
    ac_source: S(
      L(50, 6, 50, 18, "s") +
        C(50, 38, 20, "s") +
        P("M38 38 q6-9 12 0 q6 9 12 0", "s thin") +
        L(50, 58, 50, 70, "s")
    ),
    dc_source: S(
      L(50, 6, 50, 30, "s bold") +
        L(32, 30, 68, 30, "s bold") +
        L(42, 42, 58, 42, "s bold") +
        L(50, 42, 50, 70, "s") +
        T(74, 30, "+", "t small") +
        T(74, 42, "−", "t small")
    ),
    ammeter: S(L(8, 38, 31, 38, "s") + C(50, 38, 19, "s") + T(50, 38, "A", "t tag") + L(69, 38, 92, 38, "s")),
    voltmeter: S(L(8, 38, 31, 38, "s") + C(50, 38, 19, "s") + T(50, 38, "V", "t tag") + L(69, 38, 92, 38, "s")),

    /* v235 — Bo sung thiet bi cong nghiep/dieu khien/dien tu con thieu, ve theo quy uoc IEC 60617 doi chieu bang tra cua skill. */
    acb: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-05 Circuit breaker, 3 cực, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ [28, 50, 72].map((x) => L(x, 6, x, 28, "s") + P(`M${x - 2.2} 25.8 l4.4 4.4 M${x + 2.2} 25.8 l-4.4 4.4`, "s") + P(`M${x} 50 L${x - 8.8} 24.7`, "s") + L(x, 50, x, 72, "s")).join("") + L(24.2, 39, 68.2, 39, "s dash thin")
    ),
    timer_coil: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-15-08 Relay coil of a slow-operating relay (trễ đóng) (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(56, 2, 56, 27, "s") + R(34, 27, 44, 22, "s") + R(23, 27, 11, 22, "s") + P("M23 27 L34 49 M23 49 L34 27", "s") + L(56, 49, 56, 74, "s")
    ),
    contact_no: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-02-01 Make contact, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 6, 50, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 72, "s") + T(60, 10, "13", "t small") + T(60, 66, "14", "t small")
    ),
    contact_nc: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-02-03 Break contact, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 6, 50, 28, "s") + L(50, 28, 61, 28, "s") + P("M50 50 L58.8 24.7", "s") + L(50, 50, 50, 72, "s") + T(40, 10, "21", "t small") + T(40, 66, "22", "t small")
    ),
    vfd_schem: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 06-14-01 Converter (biến tần ~/~), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ [36, 50, 64].map((x) => L(x, 4, x, 16, "s") + L(x, 58, x, 72, "s")).join("") + R(22, 16, 56, 42, "s") + L(22, 58, 78, 16, "s") + T(34, 27, "~", "t tag") + T(66, 47, "~", "t tag")
    ),
    pv_panel: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 06-18-06 Photovoltaic generator, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(54, 2, 54, 14, "s") + R(30, 14, 48, 48, "s") + T(50, 28, "G", "t small") + L(46, 46, 54, 46, "s") + L(54, 42, 54, 50, "s") + L(58, 38, 58, 54, "s") + L(58, 46, 66, 46, "s") + L(54, 62, 54, 74, "s") + L(25.2, 49.2, 17.2, 41.2, "s thin") + L(21.2, 53.2, 13.2, 45.2, "s thin") + P("M22 48.4 L24.4 46 L26 50 Z M20.4 50 L18 52.4 L22 54 Z", "fill")
    ),
    diode_schem: S(
      L(50, 4, 50, 22, "s") +
        P("M35 22 L65 22 L50 41 Z", "s") +
        L(35, 45, 65, 45, "s") +
        L(50, 45, 50, 70, "s")
    ),
    transistor_npn: S(
      L(14, 38, 44, 38, "s") +
        D(44, 38) +
        L(44, 22, 44, 54, "s bold") +
        P("M44 28 L60 18", "s") +
        L(60, 18, 74, 6, "s") +
        P("M44 48 L60 58", "s") +
        P("M60 58 l-9 -1 l3 8", "s thin") +
        L(60, 58, 74, 70, "s") +
        C(50, 38, 21, "s thin")
    ),

    /* v240 — Dau cheo nhan dang day theo giao trinh tr.23 (TT23-25). */
    neutral_mark: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-11-01 Neutral conductor, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(8, 38, 92, 38, "s") + L(46, 54, 54, 22, "s thin") + C(54, 22.8, 2, "fill")
    ),
    pe_mark: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-11-02 Protective conductor, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(8, 38, 92, 38, "s") + L(46, 54, 54, 22, "s thin") + L(51, 22, 57.5, 22, "s thin")
    ),
    pen_mark: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-11-03 Combined protective and neutral conductor, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(8, 38, 92, 38, "s") + L(46, 54, 54, 22, "s thin") + C(52, 30, 2, "fill") + L(51, 22, 57.5, 22, "s thin")
    ),

    /* ---------------- Sơ đồ nối dây: vật dụng ---------------- */
    lamp_wire: loadBox("ĐÈN", [[26, "L"], [44, "N"]], [], lampGlyph, "220 V"),
    bell_wire: loadBox("CHUÔNG", [[26, "1"], [44, "2"]], [], bellGlyph),
    fan_wire: loadBox("QUẠT", [[20, "L"], [34, "N"], [48, "PE"]], [], fanGlyph, "trần"),
    motor3_wire: loadBox(
      "M 3~",
      [[20, "U1"], [34, "V1"], [48, "W1"], [62, "PE"]],
      [[20, "U2"], [34, "V2"], [48, "W2"]],
      motorGlyph("3~"),
      "PE"
    ),
    water_heater_wire: loadBox("B.NÓNG", [[22, "L"], [38, "N"], [52, "PE"]], [], heaterGlyph, "RCBO 30 mA"),
    ac_wire: loadBox("ĐIỀU HÒA", [[22, "L"], [38, "N"], [52, "PE"]], [], acGlyph),
    kwh_wire: loadBox("CÔNG TƠ", [[22, "1"], [42, "3"]], [[22, "2"], [42, "4"]], kwhGlyph),
    fluorescent_wire: loadBox("ĐÈN HQ", [[24, "L"], [40, "N"], [54, "PE"]], [], tubeGlyph),
    led_wire: loadBox("LED", [[26, "A"], [44, "K"]], [], ledGlyph),
    prox_wire: loadBox(
      "CẢM BIẾN",
      [[20, "+U"], [36, "0V"], [52, "OUT"]],
      [],
      R(38, 14, 24, 18, "s thin") + P("M66 19 q7 4 0 7 M66 29 q7 4 0 7", "s thin")
    ),
    /* v235 — Ky hieu tren mat bang theo bang ky hieu ho so thiet ke dien Viet Nam nguoi dung gui
       (doi chieu TCVN 7922:2008 / IEC 60617:2002), khong tu gan ma so TCVN tung hinh. */
    plan_chandelier: S(
      C(50, 36, 7, "s") +
        C(50, 36, 13, "s thin") +
        [0, 45, 90, 135, 180, 225, 270, 315]
          .map((a) => C(50 + 17 * Math.cos((a * Math.PI) / 180), 36 + 17 * Math.sin((a * Math.PI) / 180), 2.5, "s thin"))
          .join("")
    ),
    plan_pendant: S(C(50, 36, 15, "s") + C(50, 36, 9, "s thin") + C(50, 36, 3, "fill")),
    plan_led_strip: S(R(16, 32, 68, 8, "s") + L(16, 36, 84, 36, "s thin")),
    plan_downlight: S(
      R(28, 14, 44, 44, "s") +
        C(50, 36, 10, "s thin") +
        D(50, 36) +
        P("M28 22 h8 M28 22 v8 M72 22 h-8 M72 22 v8 M28 50 h8 M28 50 v-8 M72 50 h-8 M72 50 v-8", "s thin")
    ),
    plan_ceiling_led: S(
      R(28, 14, 44, 44, "s") +
        C(50, 36, 11, "s thin") +
        P("M43 29 L57 43 M57 29 L43 43", "s thin")
    ),
    plan_ceiling_led_wheel: S(
      C(50, 36, 17, "s") +
        [0, 60, 120, 180, 240, 300]
          .map((a) => L(50, 36, 50 + 17 * Math.cos((a * Math.PI) / 180), 36 + 17 * Math.sin((a * Math.PI) / 180), "s thin"))
          .join("") +
        C(50, 36, 4, "fill")
    ),
    plan_mirror_light: S(R(26, 28, 48, 9, "s") + L(34, 37, 34, 44, "s") + L(66, 37, 66, 44, "s")),
    plan_spotlight: S(
      C(50, 36, 7, "s") +
        D(50, 36) +
        L(50, 18, 50, 26, "s thin") +
        L(50, 46, 50, 54, "s thin") +
        L(32, 36, 40, 36, "s thin") +
        L(60, 36, 68, 36, "s thin")
    ),
    plan_floodlight: S(
      R(24, 22, 52, 28, "s") +
        L(24, 36, 76, 36, "s thin") +
        P("M24 50 L34 62 L66 62 L76 50", "s")
    ),
    plan_switch_single: S(P("M42 14 L52 40", "s") + D(42, 14) + C(54, 44, 5, "s")),
    plan_switch_double: S(P("M40 16 L48 40 M58 16 L54 40", "s") + D(40, 16) + D(58, 16) + C(50, 44, 5, "s")),
    plan_switch_triple: S(
      P("M34 16 L46 40 M50 14 L50 40 M66 16 L54 40", "s") + D(34, 16) + D(50, 14) + D(66, 16) + C(50, 44, 5, "s")
    ),
    plan_socket_double: S(
      L(20, 36, 80, 36, "s thin") + C(36, 36, 7, "s") + C(64, 36, 7, "s") + D(36, 36) + D(64, 36)
    ),
    plan_socket_single: S(P("M32 44 A18 18 0 0 1 68 44 Z", "fill") + L(32, 44, 68, 44, "s")),
    plan_exhaust_fan: S(
      R(26, 14, 48, 48, "s") +
        C(41, 29, 6, "s thin") +
        C(59, 29, 6, "s thin") +
        C(41, 47, 6, "s thin") +
        C(59, 47, 6, "s thin") +
        D(50, 38)
    ),
    plan_exhaust_louver: S(R(14, 26, 72, 24, "s") + L(14, 34, 86, 34, "s thin") + L(14, 42, 86, 42, "s thin")),
    plan_junction_box: S(R(32, 20, 36, 36, "s") + T(50, 44, "J", "t tag")),
    plan_ceiling_lamp: S(C(50, 36, 15, "s") + P("M40 26 L60 46 M60 26 L40 46", "s thin")),
    plan_fluorescent: S(
      R(14, 32, 72, 9, "s") +
        L(14, 36, 86, 36, "s thin") +
        L(21, 32, 21, 41, "s thin") +
        L(79, 32, 79, 41, "s thin")
    ),
    plan_ac_split: S(
      R(16, 24, 68, 26, "s") +
        L(16, 34, 84, 34, "s thin") +
        L(24, 42, 76, 42, "s thin") +
        L(24, 46, 76, 46, "s thin")
    ),
    plan_exit: S(R(20, 26, 60, 24, "s") + L(50, 26, 50, 14, "s") + T(50, 42, "EXIT", "t small")),
    plan_socket_switch: S(
      P("M36 48 A14 14 0 0 1 64 48 Z", "fill") +
        L(36, 48, 64, 48, "s") +
        P("M50 48 L42 26", "s") +
        D(42, 26)
    ),
    plan_socket_emergency: S(
      P("M34 48 A16 16 0 0 1 66 48", "s") +
        L(34, 48, 66, 48, "s") +
        T(50, 42, "E", "t tiny")
    ),
    plan_dimmer_switch: S(
      P("M42 14 L52 40", "s") +
        D(42, 14) +
        C(54, 44, 5, "s") +
        P("M36 36 L58 24", "s thin") +
        P("M58 24 l-8 0 M58 24 l-2 7", "s thin")
    ),
    plan_switch_intermediate: S(
      P("M36 16 L58 40 M64 16 L42 40", "s") +
        D(36, 16) +
        D(64, 16) +
        C(50, 46, 5, "s")
    ),
    plan_switch_twoway: S(
      P("M52 42 L40 20", "s") +
        D(38, 18) +
        D(50, 14) +
        C(52, 46, 5, "s")
    ),
    plan_wall_lamp: S(
      L(30, 14, 30, 62, "s") +
        P("M30 24 A14 14 0 0 1 30 52", "s")
    ),
    plan_garden_lamp: S(
      C(50, 36, 12, "s") +
        C(50, 36, 4, "fill") +
        L(50, 16, 50, 22, "s thin") +
        L(50, 50, 50, 56, "s thin") +
        L(30, 36, 36, 36, "s thin") +
        L(64, 36, 70, 36, "s thin")
    ),
    plan_tv: S(
      C(42, 42, 7, "s") +
        L(42, 35, 42, 20, "s") +
        P("M42 20 L29 9 M42 20 L55 9", "s thin") +
        D(29, 9) +
        D(55, 9)
    ),
    plan_telephone: S(
      C(50, 38, 13, "s thin") +
        P("M39 31 A13 13 0 0 1 61 31", "s") +
        D(50, 40)
    ),
    plan_meter_box: S(
      R(24, 16, 52, 44, "s") +
        C(50, 34, 11, "s thin") +
        D(50, 34) +
        T(50, 54, "kWh", "t tiny")
    ),
    plan_exhaust_lamp: S(
      R(18, 28, 64, 20, "s") +
        P("M24 32 L76 44 M76 32 L24 44", "s thin")
    ),
    plan_water_heater: S(
      R(18, 24, 64, 30, "s") +
        P("M26 39 l6-7 6 7 6-7 6 7 6-7 6 7", "s thin")
    ),
    plan_ac_outdoor: S(
      R(24, 18, 52, 40, "s") +
        C(50, 38, 13, "s thin") +
        D(50, 38) +
        L(50, 27, 50, 32, "s thin") +
        L(50, 44, 50, 49, "s thin") +
        L(39, 38, 44, 38, "s thin") +
        L(56, 38, 61, 38, "s thin")
    ),
    plan_db: S(
      R(12, 24, 76, 30, "s") +
        [20, 44, 68].map((x) => R(x, 29, 12, 10, "s thin") + L(x + 6, 39, x + 6, 48, "s thin")).join("")
    ),
    plan_emergency_light: S(
      C(50, 32, 13, "s") +
        P("M42 24 L58 40 M58 24 L42 40", "s thin") +
        L(50, 45, 50, 50, "s") +
        D(50, 54)
    ),
    plan_motion_sensor: S(
      R(28, 22, 34, 30, "s") +
        P("M62 27 A10 10 0 0 1 62 47", "s") +
        P("M74 30 q6 5 0 8 M74 42 q6 5 0 8", "s thin")
    ),
    plan_smoke_detector: S(C(50, 36, 15, "s") + C(50, 36, 8, "s thin") + D(50, 36)),
    plan_cctv: S(
      L(24, 16, 24, 34, "s") +
        P("M24 34 L58 30 L58 46 L24 42 Z", "s") +
        L(58, 30, 58, 46, "s")
    ),
    plan_fan_ceiling: S(
      C(50, 36, 18, "s thin") +
        bladeAt(50, 36, 0) +
        bladeAt(50, 36, 120) +
        bladeAt(50, 36, 240) +
        C(50, 36, 3, "fill")
    ),
  };

  window.DIEN_SYMBOLS = Object.assign(window.DIEN_SYMBOLS || {}, OBJ);
})();
