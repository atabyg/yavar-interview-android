// Scoring of the 15 questions exactly as the form describes it (sum 0-30, unresolved zeros, level matrix).
export const MAX_TOTAL = 30, COUNT = 15;
export const LEVELS = {
  A: { key: "A", fa: "الف", title: "آماده", action: "ارجاع مستقیم به شغل متناسب" },
  B: { key: "B", fa: "ب", title: "مشروط", action: "ارجاع مشروط با شغل کم‌ریسک" },
  C: { key: "C", fa: "ج", title: "نیازمند پل", action: "تعویق همراه با فعالیت پل و مصاحبه مجدد" },
  D: { key: "D", fa: "د", title: "تعویق ارجاع", action: "تعویق ارجاع و بازبینی" }
};
export const isScore = (s) => s === 0 || s === 1 || s === 2;

// answers: { "1": { text, score, action }, ... }
export function summarize(answers) {
  const a = answers || {};
  let total = 0, scored = 0, answered = 0;
  const zeros = [], unresolved = [], actions = [];
  for (let n = 1; n <= COUNT; n++) {
    const x = a[n] || a[String(n)] || {};
    if (String(x.text || "").trim()) answered++;
    if (isScore(x.score)) {
      scored++; total += x.score;
      if (x.score === 0) {
        zeros.push(n);
        if (String(x.action || "").trim()) actions.push({ n, action: String(x.action).trim() }); else unresolved.push(n);
      }
    }
  }
  const q4 = (a[4] || a["4"] || {}).score;
  const q4Red = q4 === 0;
  const complete = scored === COUNT;
  return { total, scored, answered, zeros, unresolved, actions, q4Red, complete, level: complete ? preliminaryLevel(total, unresolved.length, q4Red) : null };
}
// Preliminary level from the interview sum only (behaviour deduction and barrier review are done by the expert later).
export function preliminaryLevel(total, unresolvedCount, q4Red) {
  if (q4Red || total < 13) return "D";
  if (unresolvedCount > 0 || total <= 18) return "C";
  if (total <= 24) return "B";
  return "A";
}
