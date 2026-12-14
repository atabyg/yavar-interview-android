// Digits, text normalisation and Iranian national-ID validation. Pure.
const FA = "۰۱۲۳۴۵۶۷۸۹", AR = "٠١٢٣٤٥٦٧٨٩";
export const toLatin = (s) => String(s == null ? "" : s).replace(/[۰-۹]/g, (c) => String(FA.indexOf(c))).replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)));
export const toFa = (s) => String(s == null ? "" : s).replace(/\d/g, (c) => FA[+c]);
export const digitsOnly = (s, max = 99) => toLatin(s).replace(/\D/g, "").slice(0, max);
// Arabic Yeh/Kaf -> Persian (keyboards, speech engines)
export const fixLetters = (s) => String(s == null ? "" : s).replace(/ي/g, "ی").replace(/ك/g, "ک");
export function isValidNationalId(v) {
  const s = toLatin(v);
  if (!/^\d{10}$/.test(s) || /^(\d)\1{9}$/.test(s)) return false;
  let sum = 0; for (let i = 0; i < 9; i++) sum += +s[i] * (10 - i);
  const r = sum % 11, c = +s[9];
  return r < 2 ? c === r : c === 11 - r;
}
export const isValidPhone = (v) => /^0?9\d{9}$/.test(toLatin(v).replace(/[\s-]/g, "")) || /^0\d{10}$/.test(toLatin(v).replace(/[\s-]/g, ""));
