// Unique 6-digit case number (100000-999999). Numbers are remembered so deleted cases never reuse one.
export function newCaseNumber(used) {
  const taken = new Set((used || []).map(String));
  for (let i = 0; i < 200; i++) {
    let n;
    try { const a = new Uint32Array(1); crypto.getRandomValues(a); n = 100000 + (a[0] % 900000); }
    catch (e) { n = 100000 + Math.floor(Math.random() * 900000); }
    if (!taken.has(String(n))) return String(n);
  }
  for (let n = 100000; n <= 999999; n++) if (!taken.has(String(n))) return String(n);
  throw new Error("تمام شماره‌های ۶ رقمی پرونده استفاده شده‌اند.");
}
