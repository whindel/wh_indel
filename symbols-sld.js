/* ===== Ký hiệu sơ đồ đơn tuyến =====
   Một nét đại diện cho cả hệ ba pha; thiết bị vẽ gộp trong một khối. */
(() => {
  "use strict";
  const { S, P, L, C, R, T, D, A } = window.__SYM;

  const box = (code, extra = "", sub = "") =>
    S(
      L(50, 4, 50, 16, "s bold") +
        R(34, 16, 32, 30, "s") +
        P("M36 44 L64 18", "s thin") +
        L(50, 46, 50, 72, "s bold") +
        T(82, 24, code, "t small") +
        (sub ? T(82, 34, sub, "t tiny") : "") +
        extra
    );

  const load = (code, glyph, sub = "") =>
    S(
      L(50, 4, 50, 16, "s") +
        glyph +
        L(50, 52, 50, 72, "s") +
        T(82, 34, code, "t small") +
        (sub ? T(82, 44, sub, "t tiny") : "")
    );

  const OBJ = {
    /* ---------------- Dụng cụ ---------------- */
    mcb_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-05 + 03-01-02 (một nét, 3 cực), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + P("M47.8 25.8 l4.4 4.4 M52.2 25.8 l-4.4 4.4", "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "QF", "t small") + T(82, 34, "3P", "t tiny")
    ),
    mccb_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-05 + 03-01-02 (một nét, 3 cực), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + P("M47.8 25.8 l4.4 4.4 M52.2 25.8 l-4.4 4.4", "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "QF", "t small") + T(82, 34, "MCCB", "t tiny")
    ),
    rcd_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-05 + xuyến dòng rò (QET ddr) + 03-01-02, 4 cực, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + P("M47.8 25.8 l4.4 4.4 M52.2 25.8 l-4.4 4.4", "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + `<ellipse cx="50" cy="55" rx="10" ry="3"/>` + P("M44.9 39 H30 V55 H40", "s dash thin") + T(24, 48, "IΔ", "t tiny") + P("M40 72 L45 63 M45 72 L50 63 M50 72 L55 63 M55 72 L60 63", "s thin") + T(82, 24, "RCD", "t small") + T(82, 34, "IΔn", "t tiny")
    ),
    contactor_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-02 Contactor + 03-01-02, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + A(50, 25.8, 2.75, 90, 270, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "KM", "t small")
    ),
    thermal_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-15-21 Operating device of a thermal relay, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + R(34, 28, 32, 20, "s") + P("M50 28 V31 H58 V45 H50 V48", "s") + L(50, 48, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "FR", "t small")
    ),
    fuse_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-21-01 Fuse + 03-01-02, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 74, "s") + R(44, 18, 12, 32, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "FU", "t small")
    ),
    ct_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 06-09-10 Current transformer, dạng 1, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 72, "s") + C(50, 38, 11, "s") + L(61, 38, 94, 38, "s") + L(72, 49, 83, 27, "s thin") + L(77.5, 49, 88.5, 27, "s thin") + T(82, 60, "TA", "t small")
    ),
    pt_sld: S(
      L(50, 4, 50, 18, "s") +
        C(43, 30, 10, "s") +
        C(57, 30, 10, "s") +
        L(50, 40, 50, 72, "s") +
        T(82, 30, "TV", "t small")
    ),
    spd_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-22-03 Surge diverter + 02-15-01 nối đất, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 22, "s") + R(44, 18, 12, 24, "s") + P("M47.6 20.4 L52.4 20.4 L50 27.6 Z", "fill") + L(50, 42, 50, 56, "s") + L(40, 56, 60, 56, "s") + L(43.5, 61, 56.5, 61, "s") + L(47, 66, 53, 66, "s") + T(82, 24, "SPD", "t small")
    ),
    busbar_sld: S(
      L(8, 38, 92, 38, "s bold") +
        [22, 50, 78]
          .map((x) => L(x, 30, x, 46, "s thin") + D(x, 38))
          .join("") +
        T(50, 62, "Thanh cái", "t tiny")
    ),
    db_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-12-07 Distribution centre, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ [33.5, 44.5, 55.5, 66.5].map((x) => L(x, 5, x, 27, "s")).join("") + R(22.5, 27, 55, 22, "s") + L(50, 49, 50, 71, "s")
    ),
    cable_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 03-01-02 Group of connections (3 dây), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 74, "s") + P("M42.5 46 L47.5 30 M47.5 46 L52.5 30 M52.5 46 L57.5 30", "s") + T(82, 38, "3×", "t small")
    ),

    qs_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-06 Disconnector + 03-01-02, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + L(46.7, 28, 53.3, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "QS", "t small")
    ),
    vfd_sld: box("VFD", P("M40 28 q5-7 10 0 q5 7 10 0", "s thin"), "3~"),

    msb_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-12-07 Distribution centre (tủ tổng), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ [33.5, 44.5, 55.5, 66.5].map((x) => L(x, 5, x, 27, "s")).join("") + R(22.5, 27, 55, 22, "s", 0) + R(25, 29.5, 50, 17, "s thin") + L(50, 49, 50, 71, "s") + T(88, 20, "MSB", "t small")
    ),

    /* ---------------- Phụ tải ---------------- */
    motor3_sld: load("M", C(50, 34, 18, "s") + T(50, 32, "M", "t tag") + T(50, 45, "3~", "t tiny"), "kW"),
    transformer_sld: S(
      L(50, 4, 50, 20, "s") +
        C(43, 31, 12, "s") +
        C(57, 31, 12, "s") +
        L(50, 42, 50, 72, "s") +
        T(82, 34, "T", "t small") +
        T(82, 44, "kVA", "t tiny")
    ),
    generator_sld: load("G", C(50, 34, 18, "s") + T(50, 32, "G", "t tag"), "kVA"),
    lamp_sld: load("Đ", C(50, 34, 17, "s") + P("M41 25 l18 18 M59 25 l-18 18", "s thin"), "W"),
    heater_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 04-01-12 Heating element, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 3, 50, 17, "s") + R(43, 17, 14, 42, "s") + L(43, 24, 57, 24, "s") + L(43, 38, 57, 38, "s") + L(43, 52, 57, 52, "s") + L(50, 59, 50, 73, "s") + T(82, 24, "R", "t small") + T(82, 34, "kW", "t tiny")
    ),
    capacitor_sld: load("C", L(38, 30, 62, 30, "s") + L(38, 40, 62, 40, "s") + L(50, 16, 50, 30, "s") + L(50, 40, 50, 52, "s"), "kvar"),
    socket_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 11-13-02 Multiple socket outlet (power), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 32, "s") + A(50, 46, 14, 180, 360, "s") + L(45, 22, 55, 12, "s thin") + T(62, 14, "n", "t small") + T(82, 24, "Ổ", "t small") + T(82, 34, "A", "t tiny")
    ),
    kwh_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 08-04-03 Watt-hour meter, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 2, 50, 10, "s") + R(36, 10, 28, 14, "s") + R(36, 24, 28, 28, "s") + T(50, 38, "Wh", "t small") + L(50, 52, 50, 74, "s") + T(82, 24, "kWh", "t small")
    ),
    acb_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-05 + 03-01-02 (một nét, 3 cực), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 4, 50, 28, "s") + P("M47.8 25.8 l4.4 4.4 M52.2 25.8 l-4.4 4.4", "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 74, "s") + P("M42.5 67 L47.5 57 M47.5 67 L52.5 57 M52.5 67 L57.5 57", "s thin") + T(82, 24, "ACB", "t small") + T(82, 34, "kA", "t tiny")
    ),
    pv_sld: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 06-18-06 Photovoltaic generator, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(54, 2, 54, 14, "s") + R(30, 14, 48, 48, "s") + T(50, 28, "G", "t small") + L(46, 46, 54, 46, "s") + L(54, 42, 54, 50, "s") + L(58, 38, 58, 54, "s") + L(58, 46, 66, 46, "s") + L(54, 62, 54, 74, "s") + L(25.2, 49.2, 17.2, 41.2, "s thin") + L(21.2, 53.2, 13.2, 45.2, "s thin") + P("M22 48.4 L24.4 46 L26 50 Z M20.4 50 L18 52.4 L22 54 Z", "fill") + T(90, 24, "PV", "t small")
    ),
    battery_sld: load(
      "Ắc quy",
      L(50, 16, 50, 28, "s") + L(36, 28, 64, 28, "s bold") + L(42, 38, 58, 38, "s") + L(50, 38, 50, 52, "s"),
      "DC"
    ),
  };

  window.DIEN_SYMBOLS = Object.assign(window.DIEN_SYMBOLS || {}, OBJ);
})();
