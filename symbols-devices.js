/* ===== Ký hiệu thiết bị: sơ đồ nguyên lí + sơ đồ nối dây ===== */
(() => {
  "use strict";
  const { S, P, L, C, R, T, D, A, term } = window.__SYM;

  /* Khối thiết bị trong sơ đồ nối dây: nhãn + đầu cực hai bên. */
  const box = (label, left, right, extra = "", sub = "") =>
    S(
      R(26, 10, 48, 56, "s") +
        T(50, 30, label, "t tag") +
        (sub ? T(50, 44, sub, "t small") : "") +
        left.map(([y, n]) => term(26, y, n, "left")).join("") +
        right.map(([y, n]) => term(74, y, n, "right")).join("") +
        extra
    );

  const OBJ = {
    /* ---------------- Sơ đồ nguyên lí: dụng cụ ---------------- */
    /* v233 — MCB/MCCB vẽ lại đúng chuẩn (IEC 60617: tiếp điểm cắt có dấu ×,
       liên kết cơ khí nét đứt; bộ lưỡng kim I> nối nét đứt tới lưỡi dao, đọc rõ).
       Bản trước hộp I> chồng lên lưỡi dao, chữ quá nhỏ, và ở bản 3 cực hộp I>
       bay riêng không nối gì. */
    mcb: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-13-05 Circuit breaker (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(50, 6, 50, 28, "s") +
      P("M47.8 25.8 l4.4 4.4 M52.2 25.8 l-4.4 4.4", "s") +
      P("M50 50 L41.2 24.7", "s") +
      L(50, 50, 50, 72, "s")
    ),
    mccb: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-13-05 Circuit breaker, 3 cực (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      [28, 50, 72]
        .map((x) => L(x, 6, x, 28, "s") + P(`M${x - 2.2} 25.8 l4.4 4.4 M${x + 2.2} 25.8 l-4.4 4.4`, "s") + P(`M${x} 50 L${x - 8.8} 24.7`, "s") + L(x, 50, x, 72, "s"))
        .join("") +
      L(24.2, 39, 68.2, 39, "s dash thin")
    ),
    rcd: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục QET ddr2 (RCD 2 cực: tiếp điểm CB 07-13-05 + xuyến dòng rò) (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      [44, 66]
        .map((x) => L(x, 6, x, 28, "s") + P(`M${x - 2.2} 25.8 l4.4 4.4 M${x + 2.2} 25.8 l-4.4 4.4`, "s") + P(`M${x} 50 L${x - 8.8} 24.7`, "s") + L(x, 50, x, 72, "s"))
        .join("") +
      `<ellipse cx="55" cy="60" rx="16" ry="3"/>` +
      P("M62.2 39 H22 V60 H39", "s dash thin") +
      T(14, 50, "IΔ", "t small")
    ),
    contactor: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-13-02 Contactor (tiếp điểm chính thường mở) + 07-15-03 cuộn hút nối nét đứt (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      [22, 44, 66]
        .map((x, i) => L(x, 6, x, 28, "s") + A(x, 25.8, 2.75, 90, 270, "s") + P(`M${x} 50 L${x - 8.8} 24.7`, "s") + L(x, 50, x, 72, "s") +
          T(x - 7, 10, String(2 * i + 1), "t tiny") + T(x - 7, 66, String(2 * i + 2), "t tiny"))
        .join("") +
      P("M18.2 39 H87 V52", "s dash thin") +
      R(77, 52, 20, 10, "s") +
      L(87, 62, 87, 72, "s")
    ),
    thermal: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-15-21 phần tử rơ-le nhiệt (mỗi cực) + 07-02-03 tiếp điểm thường đóng 95–96 (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      [18, 36, 54]
        .map((x, i) => L(x, 6, x, 30, "s") + P(`M${x} 30 V33.2 H${x + 8} V42.8 H${x} V46`, "s") + L(x, 46, x, 72, "s") +
          T(x - 6, 10, String(2 * i + 1), "t tiny") + T(x - 6, 66, String(2 * i + 2), "t tiny"))
        .join("") +
      R(12, 30, 54, 16, "s") +
      L(66, 38, 86.2, 38, "s dash thin") +
      L(82, 6, 82, 28, "s") + L(82, 28, 93, 28, "s") + P("M82 50 L90.8 24.7", "s") + L(82, 50, 82, 72, "s") +
      T(94, 10, "95", "t tiny") + T(94, 66, "96", "t tiny")
    ),
    relay: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-15-01 cuộn rơ-le + 07-02-01/07-02-03 tiếp điểm 13–14, 21–22 (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(20, 2, 20, 30, "s") + R(4, 30, 32, 16, "s") + L(20, 46, 20, 74, "s") +
      T(12, 10, "A1", "t tiny") + T(12, 66, "A2", "t tiny") +
      L(58, 6, 58, 28, "s") + P("M58 50 L49.2 24.7", "s") + L(58, 50, 58, 72, "s") +
      T(65, 10, "13", "t tiny") + T(65, 66, "14", "t tiny") +
      L(82, 6, 82, 28, "s") + L(82, 28, 93, 28, "s") + P("M82 50 L90.8 24.7", "s") + L(82, 50, 82, 72, "s") +
      T(95, 10, "21", "t tiny") + T(95, 66, "22", "t tiny") +
      L(36, 38, 86.2, 38, "s dash thin")
    ),
    fuse: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-21-01 Fuse (đặt nằm ngang) (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(6, 38, 94, 38, "s") + R(32, 32, 36, 12, "s")
    ),
    switch: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-02-01 Make contact (đặt nằm ngang) (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(6, 38, 39, 38, "s") + P("M39 38 L64.3 29.2", "s") + L(61, 38, 94, 38, "s")
    ),
    button_no: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-07-02 Push-button switch, make contact (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(62, 6, 62, 28, "s") + P("M62 50 L53.2 24.7", "s") + L(62, 50, 62, 72, "s") +
      L(23.5, 39, 57.6, 39, "s dash thin") +
      P("M29 33.5 H23.5 V44.5 H29", "s")
    ),
    socket: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 11-13-01 Socket outlet (power), general symbol (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(50, 4, 50, 32, "s") + A(50, 46, 14, 180, 360, "s")
    ),
    spd: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-22-03 Surge diverter; Lightning arrester (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(50, 6, 50, 30, "s") + R(42, 22, 16, 32, "s") + P("M46.8 25.2 L53.2 25.2 L50 34.8 Z", "fill") + L(50, 54, 50, 72, "s")
    ),
    ground: S(
      L(50, 8, 50, 38, "s") +
        L(36, 38, 64, 38, "s") +
        L(41, 46, 59, 46, "s") +
        L(46, 54, 54, 54, "s")
    ),

    /* v234 — Bo sung thiet bi con thieu theo doi chieu IEC 60617 / bang doi chieu cua skill ve-va-doc-mach-dien. */
    disconnector: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-06 Disconnector, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 6, 50, 28, "s") + L(46.7, 28, 53.3, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 72, "s")
    ),
    timer_contact: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-05-01 Make contact, delayed closing, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(62, 6, 62, 28, "s") + P("M62 50 L53.2 24.7", "s") + L(62, 50, 62, 72, "s") + A(45.5, 39, 11, 90, 270, "s") + L(35.6, 37.9, 57.6, 37.9, "s thin") + L(35.6, 40.1, 57.6, 40.1, "s thin")
    ),
    limit_switch: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-08-01 Position switch, make contact, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 6, 50, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 72, "s") + P("M44.5 35.7 L42.3 36.8 L46.7 41.2", "s")
    ),
    proximity_sensor: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-20-02 Proximity switch, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(66, 5, 66, 27, "s") + P("M66 49 L60.5 27", "s") + L(66, 49, 66, 71, "s") + L(44, 38, 62.7, 38, "s dash thin") + P("M33 27 L22 38 L33 49 L44 38 Z", "s") + L(28.6, 31.4, 28.6, 44.6, "s thin") + L(37.4, 31.4, 37.4, 44.6, "s thin")
    ),
    solenoid_valve: S(
      R(38, 10, 24, 12, "s") +
        L(50, 22, 50, 30, "s") +
        R(16, 30, 68, 22, "s") +
        L(39, 30, 39, 52, "s thin") +
        L(61, 30, 61, 52, "s thin") +
        P("M24 41 l10-5 M24 41 l10 5 M34 41 h-9", "s thin") +
        P("M56 41 l10-5 M56 41 l10 5 M66 41 h-9", "s thin") +
        L(28, 52, 28, 62, "s") +
        L(50, 52, 50, 62, "s") +
        L(72, 52, 72, 62, "s") +
        D(28, 52) +
        D(50, 52) +
        D(72, 52)
    ),
    led: S(
      L(50, 4, 50, 22, "s") +
        P("M35 22 L65 22 L50 42 Z", "s") +
        L(35, 46, 65, 46, "s") +
        L(50, 46, 50, 70, "s") +
        P("M57 29 l10-10 M67 19 l-7 1 M67 19 l-1 7", "s thin") +
        P("M50 25 l10-10 M60 15 l-7 1 M60 15 l-1 7", "s thin")
    ),
    pump: S(
      L(50, 4, 50, 14, "s") +
        C(50, 32, 18, "s") +
        P("M66 27 L66 37 L80 32 Z", "s thin") +
        L(80, 32, 88, 32, "s") +
        L(50, 50, 50, 70, "s")
    ),
    two_way_switch: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-02-04 Change-over break before make contact (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(50, 6, 50, 28, "s") + L(28, 6, 28, 28, "s") + L(28, 28, 44.5, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 72, "s")
    ),
    wattmeter: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 08-02 dụng cụ đo (vòng tròn + chữ W), hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(8, 38, 31, 38, "s") + C(50, 38, 19, "s") + T(50, 38, "W", "t tag") + L(69, 38, 92, 38, "s")
    ),
    ct_schem: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 06-09-10 Current transformer, dạng 1, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(50, 2, 50, 74, "s") + C(50, 38, 11, "s") + L(61, 38, 94, 38, "s") + L(72, 49, 83, 27, "s thin") + L(77.5, 49, 88.5, 27, "s thin") + T(42, 8, "P1", "t small") + T(42, 68, "P2", "t small") + T(96, 30, "S1", "t tiny") + T(96, 46, "S2", "t tiny")
    ),
    pt_schem: S(
      L(42, 12, 42, 21, "s") +
        L(42, 43, 42, 54, "s") +
        L(58, 12, 58, 21, "s") +
        L(58, 43, 58, 54, "s") +
        C(42, 32, 11, "s") +
        C(58, 32, 11, "s") +
        T(42, 9, "P1", "t tiny") +
        T(42, 62, "P2", "t tiny") +
        T(58, 9, "S1", "t tiny") +
        T(58, 62, "S2", "t tiny")
    ),
    plc: S(
      R(24, 14, 52, 48, "s") +
        [26, 38, 50].map((y) => D(24, y) + L(8, y, 24, y, "s")).join("") +
        [26, 38, 50].map((y) => D(76, y) + L(76, y, 92, y, "s")).join("") +
        T(50, 36, "PLC", "t tag") +
        T(50, 50, "I / O", "t small")
    ),

    button_nc: S(
      /* v327 — chép đúng hình học bộ EN 60617 (= IEC 60617) của QElectroTech, mục 07-07-02 cơ cấu nhấn + 07-02-03 Break contact (CC BY 3.0, QElectroTech Elements collection), phóng 1,1 lần. */
      L(52, 6, 52, 28, "s") + L(52, 28, 63, 28, "s") + P("M52 50 L60.8 24.7", "s") + L(52, 50, 52, 72, "s") +
      L(23.5, 39, 55.8, 39, "s dash thin") +
      P("M29 33.5 H23.5 V44.5 H29", "s")
    ),
    wall_lamp: S(
      L(28, 6, 28, 66, "s bold") +
        L(28, 30, 46, 30, "s") +
        C(56, 38, 12, "s") +
        P("M48 31 L64 45 M64 31 L48 45", "s thin")
    ),

    /* v239 — Bo sung theo cac bang tham chieu nguoi dung gui: cau dao hai/ba cuc
       (cum luoi dao song song), cong tac trung gian, dimmer, den EXIT. */
    disconnector_2p: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-06 Disconnector, 2 cực, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(39, 6, 39, 28, "s") + L(35.7, 28, 42.3, 28, "s") + P("M39 50 L30.2 24.7", "s") + L(39, 50, 39, 72, "s") + L(61, 6, 61, 28, "s") + L(57.7, 28, 64.3, 28, "s") + P("M61 50 L52.2 24.7", "s") + L(61, 50, 61, 72, "s") + L(35.2, 39, 57.2, 39, "s dash thin")
    ),
    disconnector_3p: S(
      /* v328 — theo EN 60617 (= IEC 60617) mục 07-13-06 Disconnector, 3 cực, hình học bộ QElectroTech Elements collection (CC BY 3.0). */ L(28, 6, 28, 28, "s") + L(24.7, 28, 31.3, 28, "s") + P("M28 50 L19.2 24.7", "s") + L(28, 50, 28, 72, "s") + L(50, 6, 50, 28, "s") + L(46.7, 28, 53.3, 28, "s") + P("M50 50 L41.2 24.7", "s") + L(50, 50, 50, 72, "s") + L(72, 6, 72, 28, "s") + L(68.7, 28, 75.3, 28, "s") + P("M72 50 L63.2 24.7", "s") + L(72, 50, 72, 72, "s") + L(24.2, 39, 68.2, 39, "s dash thin")
    ),
    intermediate_switch: S(
      L(8, 26, 30, 26, "s") +
        L(8, 50, 30, 50, "s") +
        D(30, 26) +
        D(30, 50) +
        P("M30 26 L70 50", "s") +
        P("M30 50 L70 26", "s") +
        D(70, 26) +
        D(70, 50) +
        L(70, 26, 92, 26, "s") +
        L(70, 50, 92, 50, "s")
    ),
    dimmer_switch: S(
      L(8, 30, 32, 30, "s") +
        D(32, 30) +
        P("M32 30 L54 20", "s") +
        D(66, 30) +
        L(66, 30, 92, 30, "s") +
        P("M30 54 l6-7 6 7 6-7 6 7 6-7", "s thin") +
        P("M28 60 L68 46", "s thin") +
        P("M68 46 l-9 0 M68 46 l-2 8", "s thin")
    ),
    exit_lamp: S(
      R(14, 26, 72, 24, "s") +
        T(50, 42, "EXIT", "t small")
    ),

    /* ---------------- Sơ đồ nối dây: dụng cụ ---------------- */
    mcb_wire: box("MCB", [[22, "1"], [42, "3"]], [[22, "2"], [42, "4"]], "", "L / N"),
    rcd_wire: box("RCBO", [[22, "L"], [42, "N"]], [[22, "L"], [42, "N"]], T(50, 56, "TEST", "t tiny"), "30 mA"),
    contactor_wire: box(
      "KM",
      [[18, "1"], [32, "3"], [46, "5"]],
      [[18, "2"], [32, "4"], [46, "6"]],
      R(41, 47, 18, 9, "s thin") + T(50, 63, "A1 A2", "t tiny")
    ),
    thermal_wire: box(
      "FR",
      [[18, "1"], [32, "3"], [46, "5"]],
      [[18, "2"], [32, "4"], [46, "6"]],
      T(50, 56, "95  96", "t tiny")
    ),
    terminal_wire: S(
      R(10, 24, 80, 30, "s") +
        [30, 50, 70].map((x) => L(x, 24, x, 54, "s") + D(x, 39)).join("") +
        [20, 40, 60, 80].map((x, i) => T(x, 16, String(i + 1), "t small")).join("") +
        L(20, 39, 80, 39, "s dash thin")
    ),
    socket_wire: S(
      R(20, 12, 56, 52, "s") +
        term(20, 26, "L", "left") +
        term(20, 40, "N", "left") +
        term(20, 54, "PE", "left") +
        P("M48 40 A12 12 0 0 1 72 40", "s thin") +
        L(48, 40, 72, 40, "s thin") +
        L(55, 33, 55, 40, "s thin") +
        L(65, 33, 65, 40, "s thin") +
        L(60, 40, 60, 48, "s thin")
    ),
    switch_wire: box("CT", [[26, "L"]], [[26, "L1"]], T(50, 50, "1P", "t tiny")),
    button_wire: box("NÚT", [[26, "1"]], [[26, "2"]], T(50, 50, "NO", "t tiny")),
    spd_wire: box(
      "SPD",
      [[20, "L"], [34, "N"], [48, "PE"]],
      [],
      P("M50 40 v10 M44 46 l6 6 6-6", "s thin")
    ),
    disc_wire: box("QS", [[26, "1"]], [[26, "2"]], T(50, 50, "1P", "t tiny")),
    timer_wire: box(
      "KT",
      [[20, "13"], [36, "14"]],
      [],
      R(41, 47, 18, 9, "s thin") + T(50, 63, "A1 A2", "t tiny")
    ),
    limit_wire: box(
      "SQ",
      [[26, "1"]],
      [[26, "2"]],
      P("M38 52 L56 44", "s thin") + C(60, 42, 4, "s thin")
    ),
    ct_wire: box("TI", [[20, "P1"], [44, "P2"]], [[20, "S1"], [44, "S2"]], "", "5 A"),
    acb_wire: box("ACB", [[20, "1"], [36, "3"], [52, "5"]], [[20, "2"], [36, "4"], [52, "6"]]),
    vfd_wire: box("VFD", [[20, "L1"], [36, "L2"], [52, "L3"]], [[20, "U"], [36, "V"], [52, "W"]], "", "kW"),
    plc_wire: box("PLC", [[24, "I0"], [42, "I1"]], [[24, "O0"], [42, "O1"]], "", "I/O"),
    relay_wire: box(
      "KA",
      [[20, "13"], [36, "14"]],
      [[20, "21"], [36, "22"]],
      R(41, 47, 18, 9, "s thin") + T(50, 63, "A1 A2", "t tiny")
    ),
    ground_wire: S(
      L(50, 6, 50, 40, "s") +
        L(34, 40, 66, 40, "s") +
        L(41, 48, 59, 48, "s") +
        L(47, 56, 53, 56, "s") +
        T(64, 24, "PE", "t small")
    ),
  };

  window.DIEN_SYMBOLS = Object.assign(window.DIEN_SYMBOLS || {}, OBJ);
})();
