import { todayJ } from "./jalali.js";
import { isValidNationalId, toLatin } from "./persian.js";
import { COUNT, isScore, summarize } from "./scoring.js";

export const ORIGIN_TYPES = [["yavarshahr", "یاورشهر"], ["maddsara", "مددسرا"], ["other", "مرکز درمانی یا اقامتی دیگر"], ["self", "خودمعرف یا سایر گروه‌های آسیب‌دیده اجتماعی"]];
export const REFERRAL_MODES = [["self", "درخواست شخصی مددجو (داوطلبانه)"], ["center", "پیشنهاد مرکز، با موافقت مددجو"]];
const d0 = () => ({ y: "", m: "", d: "" });
export const emptyProfile = () => ({
  fullName: "", fatherName: "", nationalId: "", idNumber: "", birthDate: d0(), age: "", gender: "",
  phone: "", originCenter: "", originType: "", daysToDischarge: "", dischargeDate: d0(), referralMode: "", filledBy: "expert",
  expertName: "", caseworkerName: "", interviewDate: d0()
});
export const uid = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function newCase(prefs = {}) {
  const now = Date.now(), p = emptyProfile();
  p.expertName = prefs.expertName || ""; p.interviewDate = todayJ(now);
  return normalizeCase({ id: uid(), createdAt: now, updatedAt: now, profile: p });
}
const str = (x) => (x == null ? "" : String(x));
const dateOf = (x) => ({ y: str(x && x.y), m: str(x && x.m), d: str(x && x.d) });
// Fill defaults / repair anything imported or stored by an older build.
export function normalizeCase(raw) {
  const r = raw && typeof raw === "object" ? raw : {}, base = emptyProfile(), rp = r.profile || {}, profile = {};
  for (const k of Object.keys(base)) profile[k] = typeof base[k] === "object" ? dateOf(rp[k]) : str(rp[k] != null ? rp[k] : base[k]);
  const answers = {};
  for (let n = 1; n <= COUNT; n++) {
    const x = (r.answers && (r.answers[n] || r.answers[String(n)])) || {};
    answers[n] = { text: str(x.text), score: isScore(x.score) ? x.score : null, action: str(x.action) };
  }
  const now = Date.now();
  return { id: str(r.id) || uid(), v: 2, createdAt: +r.createdAt || now, updatedAt: +r.updatedAt || now, caseNumber: str(r.caseNumber), faceDone: !!r.faceDone, faceSkipped: !!r.faceSkipped, profile, answers, pos: Math.max(0, Math.min(COUNT - 1, +r.pos || 0)) };
}
export const displayName = (c) => (c.profile.fullName || "").trim() || "بدون نام";
export function isPristine(c) {
  const p = c.profile, b = emptyProfile();
  const touched = Object.keys(b).some((k) => !["expertName", "interviewDate", "filledBy"].includes(k) && JSON.stringify(p[k]) !== JSON.stringify(b[k]));
  return !touched && !c.caseNumber && !Object.values(c.answers).some((a) => a && (String(a.text).trim() || isScore(a.score) || String(a.action).trim()));
}
// Problems that must be fixed before the profile can be saved ("" = fine).
export function profileErrors(p) {
  const e = {};
  if (!p.fullName.trim()) e.fullName = "نام و نام‌خانوادگی را وارد کنید.";
  if (p.nationalId && !isValidNationalId(p.nationalId)) e.nationalId = "شمارهٔ ملی معتبر نیست (۱۰ رقم).";
  if (p.age && !(+toLatin(p.age) > 0 && +toLatin(p.age) < 120)) e.age = "سن معتبر نیست.";
  return e;
}
export function stepStates(c) {
  const s = summarize(c.answers);
  return {
    profile: c.profile.fullName.trim() ? "done" : "todo",
    face: c.faceDone ? "done" : c.faceSkipped ? "skipped" : "todo",
    interview: s.scored === COUNT && s.answered === COUNT ? "done" : s.answered || s.scored ? "part" : "todo",
    answered: s.answered, scored: s.scored,
    forms: c.profile.fullName.trim() && (s.answered || s.scored) ? "ready" : "wait"
  };
}
export function nextStep(c) {
  const t = stepStates(c);
  if (t.profile !== "done") return "profile";
  if (t.face === "todo") return "scan";
  if (t.interview !== "done") return "interview";
  return "forms";
}
// First question that still needs an answer or a score (resume point).
export function firstOpen(c) {
  for (let n = 1; n <= COUNT; n++) { const a = c.answers[n]; if (!String(a.text).trim() || !isScore(a.score)) return n - 1; }
  return COUNT - 1;
}
