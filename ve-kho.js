/* ===========================================================================
   ve-kho.js — KHO CỦA BÀN VẼ ĐIỆN DNTEC (005)
   Ký tự SVG tự vẽ + bộ giải DC + logic + ladder + máy tính + bài tập.
   Thuần JS, không thư viện, chạy offline. Quy ước nét: 100x76, stroke 1.6, đen.
   =========================================================================== */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const EDIT = "fill='none' stroke='#111111' stroke-width='1.5' stroke-linecap='square' stroke-linejoin='miter'";
  const THIN = "fill='none' stroke='#111111' stroke-width='0.75' stroke-linecap='square'";

  function wrap(body, label) {
    const txt = label
      ? `<text x='50' y='72' text-anchor='middle' font-family='Arial, sans-serif' font-size='9' fill='#111'>${label}</text>`
      : "";
    return `<svg viewBox='0 0 100 76' xmlns='${NS}' class='sym-svg'><g ${EDIT}>${String(body).replace(/<text /g, "<text stroke='none' ")}</g>${txt}</svg>`;
  }
  function inner(svg) {
    return String(svg || "").replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  }
  const box = (x1, y1, x2, y2) => `M${x1} ${y1}H${x2}V${y2}H${x1}Z`;
  const dot = (x, y, r) => `<circle cx='${x}' cy='${y}' r='${r || 3}' fill='#111' stroke='none'/>`;

  /* Terminal: [x, y, dx, dy, tên] trong toạ độ local 100x76. */
  const T2 = [[0, 38, -1, 0, "a"], [100, 38, 1, 0, "b"]];
  const T1 = [[50, 0, 0, -1, "g"]];
  const TL = [[0, 38, -1, 0, "L"], [100, 38, 1, 0, "R"]];

  /* ---------- 1. Palette mô phỏng DC ---------- */
  const DC = [
    {
      key: "dc_source", label: "Nguồn DC", terms: T2, kind: "source", def: "12",
      svg: wrap(`<path d='M0 38H42M54 38H100M42 20V56M54 30V46' ${EDIT}/><text x='33' y='30' text-anchor='middle' font-family='Arial' font-size='12' fill='#111'>+</text><text x='63' y='30' text-anchor='middle' font-family='Arial' font-size='12' fill='#111'>−</text>`)
    },
    {
      key: "dc_r", label: "Điện trở R", terms: T2, kind: "r", def: "100",
      svg: wrap(`<path d='M0 38H24M76 38H100' ${THIN}/><rect x='24' y='27' width='52' height='22' rx='1' ${EDIT}/>`)
    },
    {
      key: "dc_switch", label: "Công tắc", terms: T2, kind: "switch", def: "closed",
      svg: wrap(`<path d='M0 38H24M76 38H100' ${THIN}/>${dot(24, 38)}${dot(76, 38)}<path d='M24 38 72 16' ${EDIT}/>`),
      body: (s) => (s && s.value === "open"
        ? `<path d='M0 38H24M76 38H100' ${THIN}/>${dot(24, 38)}${dot(76, 38)}<path d='M24 38 72 16' ${EDIT}/>`
        : `<path d='M0 38H100' ${EDIT}/>${dot(50, 38, 2.5)}`)
    },
    {
      key: "dc_led", label: "Đèn LED", terms: T2, kind: "led", def: "10",
      svg: wrap(`<path d='M0 38H24M72 38H100' ${THIN}/><path d='M24 22 24 54 54 38Z' ${EDIT}/><path d='M58 22V54M72 22V54M58 38H72' ${EDIT}/><path d='M60 14l8-8M70 16l8-8' ${THIN}/>`)
    },
    {
      key: "dc_lamp", label: "Bóng đèn", terms: T2, kind: "lamp", def: "240",
      svg: wrap(`<path d='M0 38H24M76 38H100' ${THIN}/><circle cx='50' cy='38' r='22' ${EDIT}/><path d='M36 24 64 52M64 24 36 52' ${THIN}/>`)
    },
    {
      key: "dc_ammeter", label: "Ampe kế", terms: T2, kind: "ammeter", def: "0",
      svg: wrap(`<path d='M0 38H24M76 38H100' ${THIN}/><circle cx='50' cy='38' r='20' ${EDIT}/><text x='50' y='43' text-anchor='middle' font-family='Arial' font-size='13' fill='#111'>A</text>`)
    },
    {
      key: "dc_voltmeter", label: "Vôn kế", terms: T2, kind: "voltmeter", def: "0",
      svg: wrap(`<path d='M0 38H24M76 38H100' ${THIN}/><circle cx='50' cy='38' r='20' ${EDIT}/><text x='50' y='43' text-anchor='middle' font-family='Arial' font-size='13' fill='#111'>V</text>`)
    },
    {
      key: "dc_ground", label: "Nối đất (tham chiếu)", terms: T1, kind: "ground", def: "0",
      svg: wrap(`<path d='M50 0V26M30 26H70M36 34H64M42 42H58' ${EDIT}/>`)
    }
  ];

  /* ---------- 2. Palette logic — IEC 60617: khung chữ nhật ---------- */
  const iecGate = (mark, invert, oneInput) => {
    const inLead = oneInput ? `<path d='M0 38H28' ${THIN}/>` : `<path d='M0 22H28M0 54H28' ${THIN}/>`;
    const outLead = invert
      ? `<circle cx='80' cy='38' r='4.5' ${EDIT}/><path d='M84.5 38H100' ${THIN}/>`
      : `<path d='M74 38H100' ${THIN}/>`;
    return wrap(`${inLead}${outLead}<rect x='28' y='14' width='46' height='48' ${EDIT}/><text x='51' y='43' text-anchor='middle' font-family='Arial' font-size='13' fill='#111'>${mark}</text>`);
  };
  const inputBody = (s) => `<path d='M0 38H24M76 38H100' ${THIN}/><rect x='24' y='18' width='52' height='40' ${EDIT}/><text x='50' y='45' text-anchor='middle' font-family='Arial' font-size='16' font-weight='bold' fill='#111'>${s && num(s.value, 0) ? "1" : "0"}</text>`;
  const TERM2 = [[0, 22, -1, 0, "A"], [0, 54, -1, 0, "B"], [100, 38, 1, 0, "Y"]];
  const LOGIC = [
    { key: "in", label: "Vào 0/1", terms: [[100, 38, 1, 0, "Q"]], kind: "input", def: "0", svg: wrap(inputBody({ value: "0" })), body: inputBody },
    { key: "out", label: "Đèn ra", terms: [[0, 38, -1, 0, "D"]], kind: "output", def: "0", svg: wrap(`<path d='M0 38H26' ${THIN}/><circle cx='52' cy='38' r='22' ${EDIT}/><path d='M38 24 66 52M66 24 38 52' ${THIN}/>`) },
    { key: "and", label: "AND", terms: TERM2, kind: "gate", ins: 2, op: (a) => a[0] & a[1], svg: iecGate("&", false) },
    { key: "or", label: "OR", terms: TERM2, kind: "gate", ins: 2, op: (a) => a[0] | a[1], svg: iecGate("≥1", false) },
    { key: "not", label: "NOT", terms: [[0, 38, -1, 0, "A"], [100, 38, 1, 0, "Y"]], kind: "gate", ins: 1, op: (a) => (a[0] ? 0 : 1), svg: iecGate("1", true, true) },
    { key: "nand", label: "NAND", terms: TERM2, kind: "gate", ins: 2, op: (a) => (a[0] & a[1]) ? 0 : 1, svg: iecGate("&", true) },
    { key: "nor", label: "NOR", terms: TERM2, kind: "gate", ins: 2, op: (a) => (a[0] | a[1]) ? 0 : 1, svg: iecGate("≥1", true) },
    { key: "xor", label: "XOR", terms: TERM2, kind: "gate", ins: 2, op: (a) => a[0] ^ a[1], svg: iecGate("=1", false) }
  ];
  /* Cổng nâng cao: nhớ trạng thái (SR, DFF) và cộng 1 bit — vẫn khung IEC. */
  const iecBox = (txt) => wrap(`<path d='M0 22H28M0 54H28M72 22H100M72 54H100' ${THIN}/><rect x='28' y='12' width='44' height='52' ${EDIT}/><text x='50' y='43' text-anchor='middle' font-family='Arial' font-size='11' fill='#111'>${txt}</text>`);
  const TERM4 = [[0, 22, -1, 0, "A"], [0, 54, -1, 0, "B"], [100, 22, 1, 0, "Q"], [100, 54, 1, 0, "Q2"]];
  [
    { key: "sr", label: "SR latch", seq: "sr", svg: iecBox("SR") },
    { key: "dff", label: "D flip-flop", seq: "dff", svg: iecBox("DFF") },
    { key: "hadd", label: "Cộng 1 bit", seq: "hadd", svg: iecBox("Σ") }
  ].forEach((p) => LOGIC.push(Object.assign({ terms: TERM4, kind: "logicseq", def: "0" }, p)));

  /* ---------- 3. Palette Ladder ---------- */
  const ladder = (body) => wrap(`<path d='M0 38H28M72 38H100' ${THIN}/>${body}`);
  const ladderBox = (txt) => `<path d='${box(28, 20, 72, 56)}'/><text x='50' y='41' text-anchor='middle' font-family='Arial' font-size='9' fill='#111'>${txt}</text>`;
  const LADDER = [
    { key: "l_no", label: "Tiếp điểm NO", terms: TL, kind: "contact", def: "I0.0", svg: ladder(`<path d='M38 18V58M62 18V58' ${EDIT}/>`) },
    { key: "l_nc", label: "Tiếp điểm NC", terms: TL, kind: "contact", def: "I0.1", svg: ladder(`<path d='M38 18V58M62 18V58M34 56 66 20' ${EDIT}/>`) },
    { key: "l_coil", label: "Cuộn ( )", terms: TL, kind: "coil", def: "Q0.0", svg: ladder(`<path d='M40 18A20 20 0 0 0 40 58M60 18A20 20 0 0 1 60 58' ${EDIT}/>`) },
    { key: "l_ton", label: "Hẹn giờ TON", terms: TL, kind: "ton", def: "T0:3", svg: ladder(ladderBox("TON")) },
    { key: "l_tof", label: "Hẹn giờ TOF", terms: TL, kind: "tof", def: "T1:3", svg: ladder(ladderBox("TOF")) },
    { key: "l_ctu", label: "Đếm lên CTU", terms: TL, kind: "ctu", def: "C0:3", svg: ladder(ladderBox("CTU")) },
    { key: "l_ctd", label: "Đếm xuống CTD", terms: TL, kind: "ctd", def: "C1:3", svg: ladder(ladderBox("CTD")) }
  ];

  /* ---------- 3b. Palette MẶT BẰNG (kiến trúc + điện mặt bằng) ----------
     Quy ước: tường = nét đậm gấp đôi, thiết bị = nét mảnh, cung cửa mở 90°.
     Không gắn mã chuẩn cụ thể vì chưa đối chiếu được catalog. */
  const WALL = "fill='none' stroke='#111111' stroke-width='2.4' stroke-linecap='square'";
  const gear = (body, label) => wrap(`<g ${EDIT}>${body}</g><g ${THIN}>${label || ""}</g>`);
  const PLAN = [
    { key: "p_door1", label: "Cửa 1 cánh", terms: T2, kind: "plan", svg: wrap(`<path d='M0 60H22M78 60H100' ${WALL}/><path d='M22 60V4' ${EDIT}/><path d='M22 4A56 56 0 0 1 78 60' ${THIN}/>`) },
    { key: "p_door2", label: "Cửa 2 cánh", terms: T2, kind: "plan", svg: wrap(`<path d='M0 60H8M92 60H100' ${WALL}/><path d='M8 60V18M92 60V18' ${EDIT}/><path d='M8 18A42 42 0 0 1 50 60M92 18A42 42 0 0 0 50 60' ${THIN}/>`) },
    { key: "p_window", label: "Cửa sổ", terms: T2, kind: "plan", svg: wrap(`<path d='M0 32H100M0 44H100' ${EDIT}/><path d='M0 32V44M50 32V44M100 32V44' ${THIN}/>`) },
    { key: "p_wall", label: "Tường (đoạn)", terms: T2, kind: "plan", svg: wrap(`<path d='M0 34H100M0 42H100' ${WALL}/>`) },
    { key: "p_socket", label: "Ổ cắm", terms: [[50, 76, 0, 1, "N"]], kind: "plan", svg: gear(`<path d='M28 34a22 22 0 0 1 44 0' /><path d='M28 34H72'/><path d='M42 34V24M58 34V24'/>`, "") },
    { key: "p_switch", label: "Công tắc", terms: [[50, 76, 0, 1, "N"]], kind: "plan", svg: gear(`<circle cx='50' cy='40' r='9'/><path d='M50 31 34 12'/>`, "") },
    { key: "p_2switch", label: "Công tắc đôi", terms: [[50, 76, 0, 1, "N"]], kind: "plan", svg: gear(`<circle cx='46' cy='40' r='8'/><circle cx='58' cy='40' r='8'/><path d='M46 32 32 12M58 32 66 12'/>`, "") },
    { key: "p_light", label: "Đèn trần", terms: T1, kind: "plan", svg: gear(`<circle cx='50' cy='38' r='16'/><path d='M34 38H66M50 22V54'/>`, "") },
    { key: "p_walllight", label: "Đèn tường", terms: [[0, 38, -1, 0, "N"]], kind: "plan", svg: gear(`<path d='M22 20a14 14 0 0 1 0 28z'/><path d='M22 20 8 20M22 48 8 48'/><path d='M30 30 18 18M30 38H16M30 46 18 58'/>`, "") },
    { key: "p_fan", label: "Quạt trần", terms: T1, kind: "plan", svg: gear(`<circle cx='50' cy='38' r='6'/><path d='M50 32C38 14 54 10 50 32M56 40C70 30 76 46 56 40M46 42C42 58 30 52 46 42'/>`, "") },
    { key: "p_exfan", label: "Quạt hút", terms: [[50, 0, 0, -1, "N"]], kind: "plan", svg: wrap(`<path d='M24 62H76V30H24Z' ${EDIT}/><circle cx='50' cy='46' r='6' ${THIN}/><path d='M50 40C40 28 56 24 50 40M56 48C68 40 72 54 56 48' ${THIN}/>`) },
    { key: "p_ac", label: "Máy lạnh", terms: [[100, 38, 1, 0, "N"]], kind: "plan", svg: wrap(`<rect x='14' y='22' width='72' height='30' rx='3' ${EDIT}/><path d='M20 36H80M20 42H68' ${THIN}/><path d='M30 54c0 6-8 6-8 12M50 54c0 6-8 6-8 12M70 54c0 6-8 6-8 12' ${THIN}/>`) },
    { key: "p_stove", label: "Bếp", terms: [[100, 38, 1, 0, "N"]], kind: "plan", svg: wrap(`<rect x='16' y='16' width='68' height='46' rx='3' ${EDIT}/><circle cx='34' cy='30' r='8' ${THIN}/><circle cx='58' cy='30' r='8' ${THIN}/><circle cx='34' cy='48' r='6' ${THIN}/><circle cx='58' cy='48' r='6' ${THIN}/>`) },
    { key: "p_fridge", label: "Tủ lạnh", terms: [[100, 38, 1, 0, "N"]], kind: "plan", svg: wrap(`<rect x='22' y='8' width='56' height='60' rx='3' ${EDIT}/><path d='M22 34H78M30 20v8M30 44v10' ${THIN}/>`) },
    { key: "p_washer", label: "Máy giặt", terms: [[100, 38, 1, 0, "N"]], kind: "plan", svg: wrap(`<rect x='16' y='14' width='68' height='48' rx='3' ${EDIT}/><circle cx='50' cy='38' r='15' ${THIN}/><path d='M24 22h8' ${THIN}/>`) },
    { key: "p_wc", label: "WC", terms: [[50, 0, 0, -1, "N"]], kind: "plan", svg: wrap(`<rect x='30' y='6' width='40' height='16' rx='2' ${EDIT}/><ellipse cx='50' cy='44' rx='17' ry='22' ${EDIT}/><ellipse cx='50' cy='44' rx='10' ry='14' ${THIN}/>`) },
    { key: "p_sink", label: "Lavabo", terms: [[50, 0, 0, -1, "N"]], kind: "plan", svg: wrap(`<ellipse cx='50' cy='40' rx='28' ry='20' ${EDIT}/><ellipse cx='50' cy='40' rx='18' ry='12' ${THIN}/><circle cx='50' cy='18' r='4' ${EDIT}/>`) },
    { key: "p_shower", label: "Sen tắm", terms: [[0, 38, -1, 0, "N"]], kind: "plan", svg: wrap(`<rect x='14' y='10' width='64' height='56' ${EDIT}/><path d='M14 10 78 66M78 10 14 66' ${THIN}/><circle cx='32' cy='28' r='3' ${THIN}/>`) },
    { key: "p_stairs", label: "Cầu thang", terms: T2, kind: "plan", svg: wrap(`<rect x='20' y='10' width='60' height='56' ${EDIT}/>${[1,2,3,4,5,6].map((i)=>`<path d='M20 ${10+i*8}H80' ${THIN}/>`).join("")}<path d='M50 62V16M46 22l4-6 4 6' ${THIN}/>`) }
  ];

  const PALETTES = { dc: DC, logic: LOGIC, ladder: LADDER, "mat-bang": PLAN };
  const ALL = {};
  [DC, LOGIC, LADDER, PLAN].forEach((arr) => arr.forEach((p) => { ALL[p.key] = p; }));
  /* v336 — điểm nối dây (chỗ rẽ nhánh / đầu dây tự do): một chân ở giữa, không hướng. Hình do studio vẽ. */
  ALL.jct = { key: "jct", label: "Điểm nối", terms: [[50, 38, 0, 0, ""]], kind: "jct", def: "", svg: "" };

  /* ---------- 4. Tiện ích chung ---------- */
  /* v336 — chân nối THẬT của ký hiệu sơ đồ (đầu dây trên hình trong symbols-*.js), thay 4 chân
     giả trên/phải/dưới/trái của bản cũ. [x, y, hướng x, hướng y, tên chân].
     TERMS_CU giữ lại để chuyển bản vẽ cũ (studio đổi số chân cũ sang chân thật gần nhất). */
  const cuc = (xs, y1, y2, ten) => xs.reduce((a, x, i) => a.concat([[x, y1, 0, -1, ten ? ten[i * 2] : String(i * 2 + 1)], [x, y2, 0, 1, ten ? ten[i * 2 + 1] : String(i * 2 + 2)]]), []);
  const ngang = (x1, x2, a, b) => [[x1, 38, -1, 0, a || "1"], [x2, 38, 1, 0, b || "2"]];
  const TERMS_CU = [[50, 0, 0, -1, "0"], [100, 38, 1, 0, "1"], [50, 76, 0, 1, "2"], [0, 38, -1, 0, "3"]];
  const TERMS = {
    mcb: cuc([50], 6, 72), mccb: cuc([28, 50, 72], 6, 72), rcd: cuc([44, 66], 6, 72, ["1", "2", "N", "N"]),
    contactor: cuc([22, 44, 66], 6, 72), thermal: cuc([18, 36, 54], 6, 72).concat([[82, 6, 0, -1, "NC/NO"], [93, 28, 1, 0, "NC/NO"], [82, 72, 0, 1, "chung"]]),
    relay: [[20, 2, 0, -1, "A1"], [20, 74, 0, 1, "A2"], [58, 6, 0, -1, "13"], [58, 72, 0, 1, "14"], [82, 6, 0, -1, "NC/NO"], [93, 28, 1, 0, "NC/NO"], [82, 72, 0, 1, "chung"]],
    fuse: ngang(6, 94), switch: ngang(6, 94), two_way_switch: [[50, 6, 0, -1, "1"], [28, 6, 0, -1, "2"], [50, 72, 0, 1, "chung"]],
    intermediate_switch: [[8, 26, -1, 0, "1"], [8, 50, -1, 0, "2"], [92, 26, 1, 0, "3"], [92, 50, 1, 0, "4"]],
    button_no: cuc([62], 6, 72, ["13", "14"]), button_nc: cuc([52], 6, 72, ["11", "12"]),
    contact_no: cuc([50], 6, 72, ["13", "14"]), contact_nc: cuc([50], 6, 72, ["21", "22"]), timer_contact: cuc([62], 6, 72),
    timer_coil: cuc([56], 2, 74, ["A1", "A2"]), limit_switch: cuc([50], 6, 72), disconnector: cuc([50], 6, 72), disconnector_3p: cuc([28, 50, 72], 6, 72),
    socket: [[50, 4, 0, -1, "L/N/PE"]], lamp: ngang(8, 92), fluorescent: ngang(6, 94), bell: [[34, 72, 0, 1, "1"], [66, 72, 0, 1, "2"]],
    ceiling_fan: [[2, 38, -1, 0, "L/N"]], heater: cuc([50], 3, 73), motor1: cuc([50], 6, 70, ["L", "N"]), motor3: cuc([50], 6, 70, ["U1 V1 W1", "U2 V2 W2"]),
    motor3_6: [[30, 0, 0, -1, "U1"], [50, 0, 0, -1, "V1"], [70, 0, 0, -1, "W1"], [30, 76, 0, 1, "U2"], [50, 76, 0, 1, "V2"], [70, 76, 0, 1, "W2"]],
    led: cuc([50], 4, 70, ["A", "K"]), transformer: [[18, 10, 0, -1, "sơ cấp 1"], [74, 10, 0, -1, "sơ cấp 2"], [18, 66, 0, 1, "thứ cấp 1"], [74, 66, 0, 1, "thứ cấp 2"]],
    ac_source: cuc([50], 6, 70), ground: [[50, 8, 0, -1, "PE"]], spd: cuc([50], 6, 72, ["L", "PE"]),
    plc: [[8, 26, -1, 0, "I0"], [8, 38, -1, 0, "I1"], [8, 50, -1, 0, "I2"], [92, 26, 1, 0, "Q0"], [92, 38, 1, 0, "Q1"], [92, 50, 1, 0, "Q2"]],
    ammeter: ngang(8, 92), voltmeter: ngang(8, 92), wattmeter: ngang(8, 92), kwh: cuc([50], 0, 76),
    capacitor_schem: cuc([50], 6, 70), res_schem: cuc([50], 6, 70), inductor: cuc([50], 6, 70),
    vfd_schem: cuc([36, 50, 64], 4, 72, ["R", "U", "S", "V", "T", "W"])
  };
  function termsOf(sym) {
    const p = ALL[sym.kind];
    if (p) return p.terms.map((t) => ({ x: t[0], y: t[1], dx: t[2], dy: t[3], name: t[4] }));
    const t = TERMS[sym.kind] || TERMS_CU;
    return t.map((q) => ({ x: q[0], y: q[1], dx: q[2], dy: q[3], name: q[4] }));
  }
  /* Cỡ ký hiệu (sym.k, 1 = cỡ gốc). Cửa sổ chỉ dài ra theo tường, bề dày giữ nguyên. */
  function tiLe(sym) { const k = Number(sym.k) > 0 ? Number(sym.k) : 1; return [k, sym.kind === "p_window" ? 1 : k]; }
  function termPos(sym, idx) {
    const t = termsOf(sym)[idx];
    if (!t) return { x: sym.x, y: sym.y, dx: 1, dy: 0 };
    const r = ((sym.rot || 0) * Math.PI) / 180;
    const k = tiLe(sym), ox = (t.x - 50) * k[0], oy = (t.y - 38) * k[1];
    return {
      x: sym.x + ox * Math.cos(r) - oy * Math.sin(r),
      y: sym.y + ox * Math.sin(r) + oy * Math.cos(r),
      dx: Math.round(t.dx * Math.cos(r) - t.dy * Math.sin(r)),
      dy: Math.round(t.dx * Math.sin(r) + t.dy * Math.cos(r)),
      name: t.name
    };
  }
  function num(v, dflt) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : (dflt || 0);
  }
  function fmt(v, unit, digits) {
    if (!Number.isFinite(v)) return "—";
    const d = digits == null ? 3 : digits;
    const a = Math.abs(v);
    const scale = a >= 1000 ? 1 / 1000 : a > 0 && a < 0.01 ? 1000 : 1;
    const pre = a >= 1000 ? "k" : a > 0 && a < 0.01 ? "m" : "";
    return (v * scale).toFixed(d).replace(/\.?0+$/, "") + " " + pre + (unit || "");
  }

  /* ---------- 5. Bộ giải DC (nodal analysis rút gọn) ---------- */
  function solveDC(st) {
    const syms = st.syms || [], wires = st.wires || [];
    const byId = Object.fromEntries(syms.map((s) => [s.id, s]));
    const out = { voltages: {}, currents: {}, flows: new Set(), warning: null, parts: [] };
    if (!syms.some((s) => ALL[s.kind] && ALL[s.kind].kind === "source")) {
      out.warning = "Chưa có nguồn DC — thêm nguồn rồi nối thành vòng.";
      return out;
    }
    /* Union-find terminal theo dây. */
    const parent = new Map();
    syms.forEach((s) => termsOf(s).forEach((_, i) => parent.set(s.id + ":" + i, s.id + ":" + i)));
    const rank = new Map();
    function find(x) { let r = x; while (parent.has(r) && parent.get(r) !== r) r = parent.get(r); return r; }
    function union(a, b) {
      a = find(a); b = find(b); if (a === b) return;
      const ra = rank.get(a) || 0, rb = rank.get(b) || 0;
      if (ra < rb) parent.set(a, b); else if (ra > rb) parent.set(b, a); else { parent.set(b, a); rank.set(a, ra + 1); }
    }
    wires.forEach((w) => { if (byId[w.a[0]] && byId[w.b[0]]) union(w.a[0] + ":" + w.a[1], w.b[0] + ":" + w.b[1]); });
    const netIndex = new Map();
    function net(k) { if (!netIndex.has(k)) netIndex.set(k, netIndex.size); return netIndex.get(k); }
    /* Ground = net của chân ground hoặc cực âm nguồn. */
    let gnd = null;
    const g = syms.find((s) => ALL[s.kind] && ALL[s.kind].kind === "ground");
    if (g && termsOf(g).length) gnd = find(g.id + ":0");
    const srcSym = syms.find((s) => ALL[s.kind] && ALL[s.kind].kind === "source");
    if (gnd == null && srcSym) {
      const t = termsOf(srcSym);
      if (t.length > 1) gnd = find(srcSym.id + ":1");
    }
    syms.forEach((s) => termsOf(s).forEach((_, i) => net(find(s.id + ":" + i))));
    const nNet = netIndex.size;
    const sources = [];
    const elems = [];
    syms.forEach((s) => {
      const meta = ALL[s.kind]; if (!meta) return;
      const t = termsOf(s); if (t.length < 2) return;
      const na = net(find(s.id + ":0")), nb = net(find(s.id + ":1"));
      const v = num(s.value, 0);
      if (meta.kind === "source") sources.push({ na, nb, v: v || 12, id: s.id });
      else if (meta.kind === "switch") { if (s.value !== "open") elems.push({ na, nb, r: 1e-6, id: s.id, kind: "switch" }); }
      else if (meta.kind === "ammeter") elems.push({ na, nb, r: 1e-6, id: s.id, kind: "ammeter" });
      else if (meta.kind === "voltmeter") elems.push({ na, nb, r: 1e8, id: s.id, kind: "voltmeter" }); /* điện trở trong rất lớn: có số đo, gần như không ăn dòng */
      else if (meta.kind === "led") elems.push({ na, nb, r: Math.max(1, v || 10), vf: 2, on: true, id: s.id, kind: "led" }); /* anôt = chân 0 */
      else elems.push({ na, nb, r: Math.max(0.01, v || 100), id: s.id, kind: meta.kind });
    });
    const n = Math.min(nNet + sources.length, 200);
    if (n <= 1 || !sources.length) { out.warning = "Mạch hở — không có đường dẫn từ nguồn."; return out; }
    const gndIdx = gnd != null ? netIndex.get(gnd) : -1;
    const pIdx = (i) => (i === gndIdx ? -1 : i);
    const nodeV = new Array(nNet).fill(0);
    /* LED: dẫn thì sụt vf rồi mới tới điện trở động, ngược cực hoặc thiếu áp thì khoá. Giải lặp tới khi trạng thái đứng yên. */
    for (let lap = 0; lap < 8; lap++) {
      const A = Array.from({ length: n }, () => new Array(n).fill(0));
      const b = new Array(n).fill(0);
      elems.forEach((e) => {
        const khoa = e.kind === "led" && !e.on, g = khoa ? 1e-9 : 1 / e.r;
        [e.na, e.nb].forEach((a, k) => {
          const ia = pIdx(a); if (ia < 0 || ia >= n) return;
          A[ia][ia] += g;
          if (e.vf && !khoa) b[ia] += (k === 0 ? 1 : -1) * g * e.vf;
          const other = pIdx(k === 0 ? e.nb : e.na);
          if (other >= 0 && other < n) A[ia][other] -= g;
        });
      });
      sources.forEach((s, k) => {
        const row = nNet + k; if (row >= n) return;
        const a = pIdx(s.na), bb = pIdx(s.nb);
        if (a >= 0) { A[a][row] += 1; A[row][a] += 1; }
        if (bb >= 0) { A[bb][row] -= 1; A[row][bb] -= 1; }
        b[row] = s.v;
      });
      const x = gauss(A, b, n);
      for (let i = 0; i < nNet; i++) nodeV[i] = gndIdx === i ? 0 : (x[i] || 0);
      let doi = false;
      elems.forEach((e) => {
        if (e.kind !== "led") return;
        const on = nodeV[e.na] - nodeV[e.nb] > e.vf - 1e-6;
        if (on !== e.on) { e.on = on; doi = true; }
      });
      if (!doi) break;
    }
    out.voltages = Object.fromEntries([...netIndex.entries()].map(([k, i]) => [k, nodeV[i]]));
    elems.forEach((e) => {
      const va = pIdx(e.na) >= 0 ? nodeV[e.na] : 0;
      const vb = pIdx(e.nb) >= 0 ? nodeV[e.nb] : 0;
      const drop = va - vb;
      const I = e.r < 1e-3 ? 0 : e.kind === "led" ? (e.on ? (drop - e.vf) / e.r : 0) : Math.abs(drop) / e.r;
      out.currents[e.id] = Number.isFinite(I) ? Math.max(0, I) : 0;
      out.parts.push({ id: e.id, v: Math.abs(drop), i: out.currents[e.id], kind: e.kind, na: e.na, nb: e.nb });
    });
    /* Công tắc đóng / ampe kế có R≈0: mượn dòng của nhánh điện trở cùng nút
       để học sinh không thấy con số 0,05 mA khó hiểu. */
    out.parts.forEach((p) => {
      if (p.kind !== "switch" && p.kind !== "ammeter") return;
      const same = out.parts.filter((q) => q.kind !== "switch" && q.kind !== "ammeter" && q.i > 1e-9 &&
        (q.na === p.na || q.na === p.nb || q.nb === p.na || q.nb === p.nb));
      p.i = same.length ? Math.max(...same.map((q) => q.i)) : 0;
      out.currents[p.id] = p.i;
    });
    sources.forEach((s) => {
      const same = out.parts.filter((q) => q.i > 1e-9);
      const i = same.length ? Math.max(...same.map((q) => q.i)) : 0;
      out.currents[s.id] = i;
      out.parts.push({ id: s.id, v: s.v, i, kind: "source", na: s.na, nb: s.nb });
    });
    wires.forEach((w) => {
      const ka = byId[w.a[0]] ? find(w.a[0] + ":" + w.a[1]) : "";
      const kb = byId[w.b[0]] ? find(w.b[0] + ":" + w.b[1]) : "";
      const active = out.parts.some((p) => p.i > 1e-6 && (p.id === w.a[0] || p.id === w.b[0] || ka === find(p.id + ":0") || kb === find(p.id + ":1")));
      if (active) out.flows.add(w.id);
    });
    if (!out.parts.some((p) => p.i > 1e-6)) out.warning = "Mạch hở — không có dòng chạy. Kiểm tra dây nối và công tắc.";
    return out;
  }
  function gauss(A, b, n) {
    const x = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      if (Math.abs(A[p][i]) < 1e-12) continue;
      if (p !== i) { const t = A[i]; A[i] = A[p]; A[p] = t; const q = b[i]; b[i] = b[p]; b[p] = q; }
      for (let k = i + 1; k < n; k++) {
        const f = A[k][i] / A[i][i]; if (!f) continue;
        for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
        b[k] -= f * b[i];
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = Math.abs(A[i][i]) > 1e-12 ? s / A[i][i] : 0;
    }
    return x;
  }

  /* ---------- 6. Logic realtime ---------- */
  function evalLogic(st, rt) {
    const syms = st.syms || [], wires = st.wires || [];
    rt = rt || {}; rt.logic = rt.logic || {};
    const bits = {}, out = {}, gateOut = {};
    const put = (id, idx, v) => { gateOut[id + ":" + idx] = v; };
    const inputAt = (s, i) => {
      const w = wires.find((w) => (w.b[0] === s.id && w.b[1] === i) || (w.a[0] === s.id && w.a[1] === i));
      if (!w) return 0;
      const src = w.b[0] === s.id ? w.a : w.b;
      return gateOut[src[0] + ":" + src[1]] || 0;
    };
    syms.forEach((s) => {
      const p = ALL[s.kind]; if (!p || p.kind !== "input") return;
      const v = num(s.value, 0) ? 1 : 0; gateOut[s.id] = v; put(s.id, 0, v);
    });
    for (let pass = 0; pass < 32; pass++) {
      syms.forEach((s) => {
        const p = ALL[s.kind]; if (!p || (p.kind !== "gate" && p.kind !== "logicseq")) return;
        if (p.kind === "gate") {
          const ins = []; for (let i = 0; i < (p.ins || 2); i++) ins.push(inputAt(s, i));
          const v = p.op ? p.op(ins) : 0, last = p.terms.length - 1;
          gateOut[s.id] = v; put(s.id, last, v);
        } else if (p.seq === "sr") {
          const S = inputAt(s, 0), R = inputAt(s, 1);
          const m = rt.logic[s.id] || (rt.logic[s.id] = { q: 0 });
          if (S) m.q = 1; else if (R) m.q = 0;
          gateOut[s.id] = m.q; put(s.id, 2, m.q); put(s.id, 3, m.q ? 0 : 1);
        } else if (p.seq === "dff") {
          const D = inputAt(s, 0), C = inputAt(s, 1);
          const m = rt.logic[s.id] || (rt.logic[s.id] = { q: 0, prevC: 0 });
          if (!m.prevC && C) m.q = D; m.prevC = C;
          gateOut[s.id] = m.q; put(s.id, 2, m.q); put(s.id, 3, m.q ? 0 : 1);
        } else if (p.seq === "hadd") {
          const A = inputAt(s, 0), B = inputAt(s, 1);
          gateOut[s.id] = A ^ B; put(s.id, 2, A ^ B); put(s.id, 3, A & B);
        }
      });
    }
    /* Dây mang tín hiệu từ đầu a tới đầu b. */
    wires.forEach((w) => { const a = gateOut[w.a[0] + ":" + w.a[1]], b = gateOut[w.b[0] + ":" + w.b[1]]; bits[w.id] = (a != null ? a : b) || 0; });
    syms.forEach((s) => {
      const p = ALL[s.kind]; if (!p || p.kind !== "output") return;
      const w = wires.find((w) => w.b[0] === s.id || w.a[0] === s.id);
      out[s.id] = w ? bits[w.id] : 0;
    });
    return { bits, outputs: out, gates: gateOut };
  }
  function truthTable(key) {
    const p = ALL[key]; if (!p || p.kind !== "gate") return null;
    const n = p.ins || 2, rows = [];
    for (let mask = 0; mask < 2 ** n; mask++) {
      const a = [];
      for (let i = 0; i < n; i++) a.push((mask >> (n - 1 - i)) & 1);
      rows.push({ in: a, out: p.op(a) });
    }
    return rows;
  }

  /* ---------- 7. Ladder quét rung ---------- */
  function evalLadder(st, rt) {
    const syms = st.syms || [];
    rt.coils = rt.coils || {}; rt.timers = rt.timers || {}; rt.counters = rt.counters || {};
    const named = {};
    syms.forEach((s) => { if (s.label) named[s.label] = s; });
    const rungs = {};
    syms.forEach((s) => { const k = Math.round((s.y - 20) / 60); (rungs[k] = rungs[k] || []).push(s); });
    const order = Object.keys(rungs).map(Number).sort((a, b) => a - b);
    const state = (name) => {
      if (rt.inputs && name in rt.inputs) return rt.inputs[name] ? 1 : 0;
      if (rt.coils && name in rt.coils) return rt.coils[name] ? 1 : 0;
      if (rt.timers && name in rt.timers) return rt.timers[name].done ? 1 : 0;
      if (rt.counters && name in rt.counters) return rt.counters[name].done ? 1 : 0;
      return 0;
    };
    for (let pass = 0; pass < 8; pass++) {
      /* Nhiều rung cùng điều khiển một cuộn = OR các điều kiện (tự giữ). */
      const cond = {};
      order.forEach((k) => {
        const row = rungs[k].slice().sort((a, b) => a.x - b.x);
        let cont = 1, coil = null;
        row.forEach((s) => {
          const p = ALL[s.kind]; if (!p) return;
          const name = s.label || String(p.def).split(":")[0];
          if (p.kind === "contact") cont &= (p.key === "l_nc" ? (state(name) ? 0 : 1) : state(name));
          else if (["coil", "ton", "tof", "ctu", "ctd"].includes(p.kind)) coil = { s, p, name, cont };
        });
        if (!coil) return;
        const { s, p, name, cont: ok } = coil;
        if (p.kind === "coil") cond[name] = (cond[name] || 0) || (ok ? 1 : 0);
        else if (p.kind === "ton" || p.kind === "tof") {
          const parts = String(s.value || p.def).split(":");
          const preset = num(parts[1], 3);
          const tm = rt.timers[name] || (rt.timers[name] = { elapsed: 0, done: false });
          tm.preset = preset;
          tm.elapsed = ok ? Math.min(preset, tm.elapsed + (rt.dt || 0.12)) : 0;
          tm.done = p.kind === "ton" ? tm.elapsed >= preset : !ok;
        } else {
          const parts = String(s.value || p.def).split(":");
          const limit = num(parts[1], 3);
          const cm = rt.counters[name] || (rt.counters[name] = { value: 0, prev: 0, done: false });
          if (ok && !cm.prev) cm.value = p.kind === "ctd" ? cm.value - 1 : cm.value + 1;
          cm.prev = ok; cm.limit = limit; cm.done = p.kind === "ctd" ? cm.value <= 0 : cm.value >= limit;
        }
      });
      Object.keys(cond).forEach((n) => { rt.coils[n] = cond[n]; });
    }
    return rt;
  }

  /* ---------- 8. Máy tính điện tử ---------- */
  const CALCS = [
    {
      id: "ohm", label: "Định luật Ohm", hint: "V = I·R, P = V·I", example: "V=12 V, R=100 Ω → I=0,12 A",
      fields: [{ k: "v", l: "Điện áp V", u: "V", def: "12" }, { k: "r", l: "Điện trở R", u: "Ω", def: "100" }],
      run(v) {
        const V = num(v.v), R = num(v.r); if (R <= 0 || V < 0) return { error: "R phải > 0 và V ≥ 0." };
        const I = V / R; return { out: [["I", fmt(I, "A")], ["P", fmt(V * I, "W")]] };
      }
    },
    {
      id: "color", label: "Mã màu điện trở", hint: "4 vòng: nâu đen đỏ = 1 kΩ", example: "Nâu–Đen–Đỏ → 1000 Ω",
      fields: [{ k: "a", l: "Vòng 1", u: "", type: "select", options: ["đen", "nâu", "đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím", "xám", "trắng"] },
        { k: "b", l: "Vòng 2", u: "", type: "select", options: ["đen", "nâu", "đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím", "xám", "trắng"] },
        { k: "c", l: "Vòng 3 (nhân)", u: "", type: "select", options: ["đen", "nâu", "đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím", "xám", "trắng"] },
        { k: "d", l: "Vòng 4 (sai số)", u: "", type: "select", options: ["vàng ±5%", "nâu ±1%", "đỏ ±2%", "xanh lá ±0.5%", "không ±20%"] }],
      run(v) {
        const C = ["đen", "nâu", "đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím", "xám", "trắng"];
        const i1 = C.indexOf(v.a), i2 = C.indexOf(v.b), i3 = C.indexOf(v.c);
        if (i1 < 0 || i2 < 0 || i3 < 0) return { error: "Chọn đủ 3 vòng đầu." };
        const base = (i1 * 10 + i2) * (10 ** i3);
        return { out: [["R", fmt(base, "Ω", 2)], ["Sai số", String(v.d || "vàng ±5%")]] };
      }
    },
    {
      id: "divider", label: "Chia áp", hint: "Vout = Vin·R2/(R1+R2)", example: "12 V, 100 Ω, 200 Ω → 8 V",
      fields: [{ k: "vin", l: "Vin", u: "V" }, { k: "r1", l: "R1", u: "Ω" }, { k: "r2", l: "R2", u: "Ω" }],
      run(v) {
        const Vin = num(v.vin), R1 = num(v.r1), R2 = num(v.r2);
        if (R1 + R2 <= 0) return { error: "R1 + R2 phải > 0." };
        return { out: [["Vout", fmt(Vin * R2 / (R1 + R2), "V")], ["I", fmt(Vin / (R1 + R2), "A")]] };
      }
    },
    {
      id: "led", label: "Điện trở cho LED", hint: "R = (Vcc − Vf)/I", example: "12 V, Vf=2 V, I=20 mA → 500 Ω",
      fields: [{ k: "vcc", l: "Vcc", u: "V" }, { k: "vf", l: "Vf LED", u: "V" }, { k: "i", l: "Dòng LED", u: "mA" }],
      run(v) {
        const Vcc = num(v.vcc), Vf = num(v.vf), I = num(v.i) / 1000;
        if (I <= 0 || Vcc <= Vf) return { error: "Cần Vcc > Vf và dòng > 0." };
        return { out: [["R", fmt((Vcc - Vf) / I, "Ω", 2)], ["P_R", fmt((Vcc - Vf) * I, "W")]] };
      }
    },
    {
      id: "rc", label: "Hằng số RC", hint: "τ = R·C", example: "10 kΩ × 100 µF = 1 s",
      fields: [{ k: "r", l: "R", u: "kΩ" }, { k: "c", l: "C", u: "µF" }],
      run(v) {
        const R = num(v.r) * 1000, C = num(v.c) / 1e6;
        if (R <= 0 || C <= 0) return { error: "R và C phải > 0." };
        return { out: [["τ", fmt(R * C, "s")], ["5τ", fmt(5 * R * C, "s")]] };
      }
    },
    {
      id: "parallel", label: "Điện trở song song", hint: "1/R = 1/R1 + 1/R2", example: "100 ∥ 100 = 50 Ω",
      fields: [{ k: "r1", l: "R1", u: "Ω" }, { k: "r2", l: "R2", u: "Ω" }],
      run(v) {
        const R1 = num(v.r1), R2 = num(v.r2);
        if (R1 <= 0 || R2 <= 0) return { error: "R1 và R2 phải > 0." };
        return { out: [["R_tương đương", fmt(1 / (1 / R1 + 1 / R2), "Ω")]] };
      }
    }
  ];

  /* ---------- 9. Bài tập tìm lỗi ---------- */
  const EXERCISES = [
    {
      id: "ex1", title: "Đèn không sáng", mode: "dc", level: "Cao đẳng năm 1",
      setup: [
        { id: "s1", kind: "dc_source", x: 340, y: 320, value: "12", label: "Nguồn 12 V" },
        { id: "s2", kind: "dc_switch", x: 220, y: 160, value: "closed", label: "Công tắc" },
        { id: "s3", kind: "dc_lamp", x: 460, y: 160, value: "240", label: "Đèn" }
      ],
      wires: [{ id: "w1", a: ["s1", 0], b: ["s2", 0], color: "#d92d20" }, { id: "w2", a: ["s2", 1], b: ["s3", 0], color: "#d92d20" }, { id: "w3", a: ["s3", 1], b: ["s1", 1], color: "#2563eb" }],
      fault: { type: "wire", id: "w2" },
      hint: "Đo áp ở hai đầu dây giữa công tắc và đèn.",
      explain: "Dây w2 bị đứt nên mạch không khép kín: dòng = 0, đèn không sáng. Nối lại dây là đèn sáng."
    },
    {
      id: "ex2", title: "LED cháy vì sai điện trở", mode: "dc", level: "Cao đẳng năm 1",
      setup: [
        { id: "s1", kind: "dc_source", x: 340, y: 320, value: "12", label: "Nguồn 12 V" },
        { id: "s2", kind: "dc_r", x: 220, y: 160, value: "10", label: "R" },
        { id: "s3", kind: "dc_led", x: 460, y: 160, value: "10", label: "LED" }
      ],
      wires: [{ id: "w1", a: ["s1", 0], b: ["s2", 0], color: "#d92d20" }, { id: "w2", a: ["s2", 1], b: ["s3", 0], color: "#d92d20" }, { id: "w3", a: ["s3", 1], b: ["s1", 1], color: "#2563eb" }],
      fault: { type: "sym", id: "s2", fix: "500" },
      hint: "Với Vf ≈ 2 V và I ≈ 20 mA, R phải khoảng 500 Ω.",
      explain: "R = 10 Ω cho dòng khoảng 0,5 A, gấp 25 lần mức 20 mA nên LED cháy. Thay R = 500 Ω: dòng còn khoảng 20 mA."
    },
    {
      id: "ex3", title: "Rung PLC không tự giữ", mode: "ladder", level: "Cao đẳng năm 2",
      setup: [
        { id: "s1", kind: "l_no", x: 170, y: 80, label: "I0.0" },
        { id: "s2", kind: "l_coil", x: 560, y: 80, label: "Q0.0" },
        { id: "s3", kind: "l_nc", x: 170, y: 140, label: "Q0.0" },
        { id: "s4", kind: "l_coil", x: 560, y: 140, label: "Q0.0" }
      ],
      wires: [],
      fault: { type: "sym", id: "s3", fix: "l_no", expectedKind: "l_no" },
      hint: "Rung tự giữ dùng tiếp điểm NO của chính cuộn Q0.0 song song với nút khởi động.",
      explain: "Rung 2 đang dùng tiếp điểm thường đóng (NC) Q0.0 nên cuộn vừa có điện là tự ngắt nhánh giữ. Phải đổi thành tiếp điểm thường mở (NO) Q0.0 thì nhả nút cuộn vẫn giữ."
    }
  ];

  window.VE_KHO = {
    DC, LOGIC, LADDER, PLAN, PALETTES, ALL, TERMS, TERMS_CU, termsOf, tiLe, termPos, inner, wrap, num, fmt,
    solveDC, evalLogic, evalLadder, truthTable, CALCS, EXERCISES
  };
})();
