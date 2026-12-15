// Jalali (Shamsi) calendar helpers, Tehran time. Pure functions (unit-tested in Node).
const TEHRAN_OFFSET_MS = 3.5 * 3600 * 1000; // Iran has no DST since 2022
export const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
export const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
export const pad2 = (n) => String(n).padStart(2, "0");

export function g2j(gy, gm, gd) {
  const g = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export function j2g(jy, jm, jd) {
  let gy;
  if (jy > 979) { gy = 1600; jy -= 979; } else { gy = 621; }
  let days = 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + 78 + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  gy += 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const sal = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 13 && gd > sal[gm]) { gd -= sal[gm]; gm++; }
  return [gy, gm, gd];
}

// ms timestamp -> Jalali parts in Tehran time (independent of the phone's time-zone setting).
export function jalaliParts(ms = Date.now()) {
  const d = new Date(ms + TEHRAN_OFFSET_MS);
  const [jy, jm, jd] = g2j(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return { jy, jm, jd, hh: d.getUTCHours(), mi: d.getUTCMinutes(), weekday: WEEKDAYS[d.getUTCDay()], monthName: MONTHS[jm - 1] };
}
export const todayJ = (ms = Date.now()) => { const p = jalaliParts(ms); return { y: String(p.jy), m: pad2(p.jm), d: pad2(p.jd) }; };
export const timeLabel = (ms) => { const p = jalaliParts(ms); return `${pad2(p.hh)}:${pad2(p.mi)}`; };
export const dayLabel = (ms) => { const p = jalaliParts(ms); return `${p.weekday} ${p.jd} ${p.monthName} ${p.jy}`; };

export const isLeapJ = (y) => daysInMonthJ(y, 12) === 30;
export function daysInMonthJ(y, m) { if (m <= 6) return 31; if (m <= 11) return 30; const [gy, gm, gd] = j2g(y + 1, 1, 1); const prev = new Date(Date.UTC(gy, gm - 1, gd) - 86400000); const [, , d] = g2j(prev.getUTCFullYear(), prev.getUTCMonth() + 1, prev.getUTCDate()); return d; }
export function isValidJ(y, m, d) {
  y = Number(y); m = Number(m); d = Number(d);
  if (![y, m, d].every(Number.isInteger)) return false;
  return y >= 1200 && y <= 1600 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonthJ(y, m);
}
export function jToMs(y, m, d) { const [gy, gm, gd] = j2g(Number(y), Number(m), Number(d)); return Date.UTC(gy, gm - 1, gd); }
export function diffDaysJ(a, b) { return Math.round((jToMs(b.y, b.m, b.d) - jToMs(a.y, a.m, a.d)) / 86400000); }
export function addDaysJ(a, n) { const t = new Date(jToMs(a.y, a.m, a.d) + n * 86400000); const [y, m, d] = g2j(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); return { y: String(y), m: pad2(m), d: pad2(d) }; }
export function ageFromJ(birth, today) {
  const by = Number(birth.y), bm = Number(birth.m), bd = Number(birth.d), ty = Number(today.y), tm = Number(today.m), td = Number(today.d);
  let a = ty - by; if (tm < bm || (tm === bm && td < bd)) a -= 1; return a;
}
export const fmtJ = (d) => (d && d.y ? `${d.y}/${pad2(d.m || "")}/${pad2(d.d || "")}` : "");
