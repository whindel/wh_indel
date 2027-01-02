/* v335 — Âm lịch Việt Nam (múi giờ UTC+7), tính bằng thiên văn: điểm Sóc (trăng mới) và kinh độ Mặt Trời
   theo thuật toán Meeus/“Astronomical Algorithms”. Tháng âm bắt đầu từ ngày có Sóc; tháng 11 âm chứa Đông chí;
   năm có 13 tháng thì tháng nhuận là tháng đầu tiên không chứa trung khí.
   Không phụ thuộc mạng; chạy được cả trong Node để kiểm thử (module.exports). */
(function (root) {
  "use strict";
  const PI = Math.PI;
  const TZ = 7;
  const INT = Math.floor;

  function jdFromDate(dd, mm, yy) {
    const a = INT((14 - mm) / 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;
    let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }
  function jdToDate(jd) {
    let a, b, c;
    if (jd > 2299160) {
      a = jd + 32044;
      b = INT((4 * a + 3) / 146097);
      c = a - INT((b * 146097) / 4);
    } else {
      b = 0;
      c = jd + 32082;
    }
    const d = INT((4 * c + 3) / 1461);
    const e = c - INT((1461 * d) / 4);
    const m = INT((5 * e + 2) / 153);
    const day = e - INT((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * INT(m / 10);
    const year = b * 100 + d - 4800 + INT(m / 10);
    return [day, month, year];
  }
  /* Thời điểm Sóc thứ k (tính từ 1/1/1900), trả về số ngày Julius (thực). */
  function newMoon(k) {
    const T = k / 1236.85;
    const T2 = T * T, T3 = T2 * T;
    const dr = PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    let deltat;
    if (T < -11) deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    else deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - deltat;
  }
  /* Kinh độ Mặt Trời (radian, 0..2π) tại ngày Julius jdn (thực, giờ UT). */
  function sunLongitude(jdn) {
    const T = (jdn - 2451545.0) / 36525;
    const T2 = T * T;
    const dr = PI / 180;
    const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L = L - PI * 2 * INT(L / (PI * 2));
    return L;
  }
  const newMoonDay = (k) => INT(newMoon(k) + 0.5 + TZ / 24);
  /* Cung kinh độ Mặt Trời 0..11 (mỗi cung 30°) lúc 0h ngày dayNumber giờ VN. */
  const sunSector = (dayNumber) => INT((sunLongitude(dayNumber - 0.5 - TZ / 24) / PI) * 6);
  function lunarMonth11(yy) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = INT(off / 29.530588853);
    let nm = newMoonDay(k);
    if (sunSector(nm) >= 9) nm = newMoonDay(k - 1);
    return nm;
  }
  function leapMonthOffset(a11) {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0;
    let i = 1;
    let arc = sunSector(newMoonDay(k + i));
    do {
      last = arc;
      i++;
      arc = sunSector(newMoonDay(k + i));
    } while (arc !== last && i < 14);
    return i - 1;
  }
  /* Dương → âm: trả về {d, m, y, leap, jd}. */
  function solar2lunar(dd, mm, yy) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    let monthStart = newMoonDay(k + 1);
    if (monthStart > dayNumber) monthStart = newMoonDay(k);
    let a11 = lunarMonth11(yy);
    let b11 = a11;
    let lunarYear;
    if (a11 >= monthStart) {
      lunarYear = yy;
      a11 = lunarMonth11(yy - 1);
    } else {
      lunarYear = yy + 1;
      b11 = lunarMonth11(yy + 1);
    }
    const lunarDay = dayNumber - monthStart + 1;
    const diff = INT((monthStart - a11) / 29);
    let leap = false;
    let lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      const leapDiff = leapMonthOffset(a11);
      if (diff >= leapDiff) {
        lunarMonth = diff + 10;
        if (diff === leapDiff) leap = true;
      }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return { d: lunarDay, m: lunarMonth, y: lunarYear, leap, jd: dayNumber };
  }
  /* Âm → dương: trả về [d, m, y] hoặc null nếu ngày âm không tồn tại (vd. tháng nhuận không có). */
  function lunar2solar(ld, lm, ly, leap) {
    let a11, b11;
    if (lm < 11) {
      a11 = lunarMonth11(ly - 1);
      b11 = lunarMonth11(ly);
    } else {
      a11 = lunarMonth11(ly);
      b11 = lunarMonth11(ly + 1);
    }
    const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    let off = lm - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      const leapOff = leapMonthOffset(a11);
      let leapMonth = leapOff - 2;
      if (leapMonth < 0) leapMonth += 12;
      if (leap && lm !== leapMonth) return null;
      if (leap || off >= leapOff) off += 1;
    } else if (leap) return null;
    const monthStart = newMoonDay(k + off);
    const nextStart = newMoonDay(k + off + 1);
    if (ld < 1 || ld > nextStart - monthStart) return null;
    return jdToDate(monthStart + ld - 1);
  }
  /* Số ngày của tháng âm chứa ngày dương này (29 hoặc 30). */
  function lunarMonthLength(dd, mm, yy) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    let s = newMoonDay(k + 1);
    if (s > dayNumber) s = newMoonDay(k);
    let e = newMoonDay(k + 2);
    if (e - s > 31) e = newMoonDay(k + 1);
    if (e <= s) e = newMoonDay(k + 2);
    return e - s;
  }
  /* Tháng nhuận của năm âm ly (0 nếu không có). */
  function leapMonthOf(ly) {
    const a11 = lunarMonth11(ly - 1);
    const b11 = lunarMonth11(ly);
    if (b11 - a11 <= 365) return 0;
    let lm = leapMonthOffset(a11) - 2;
    if (lm <= 0) lm += 12;
    return lm;
  }

  const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
  const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  const yearName = (ly) => CAN[(ly + 6) % 10] + " " + CHI[(ly + 8) % 12];
  const monthName = (lm, ly) => CAN[(ly * 12 + lm + 3) % 10] + " " + CHI[(lm + 1) % 12];
  const dayName = (jd) => CAN[(jd + 9) % 10] + " " + CHI[(jd + 1) % 12];
  /* 24 tiết khí, bắt đầu từ Xuân phân (kinh độ 0°), mỗi tiết 15°. */
  const TIET = ["Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng", "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ", "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết", "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"];
  /* Tiết khí đang hiệu lực ở ngày jd, và có phải ngày bắt đầu tiết không. */
  function tietKhi(jd) {
    const idx = (j) => INT((sunLongitude(j + 0.5 - TZ / 24) / PI) * 12);
    const i = idx(jd);
    return { name: TIET[i], start: idx(jd - 1) !== i };
  }
  const LUNAR_MONTH = ["", "Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười Một", "Chạp"];

  const API = { jdFromDate, jdToDate, solar2lunar, lunar2solar, lunarMonthLength, leapMonthOf, yearName, monthName, dayName, tietKhi, CAN, CHI, LUNAR_MONTH };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.AMLICH = API;
})(typeof window !== "undefined" ? window : this);
