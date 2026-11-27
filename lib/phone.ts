const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toLatinDigits(s: string) {
  return s.replace(/[٠-٩۰-۹]/g, (c) => String(Math.max(AR_DIGITS.indexOf(c), FA_DIGITS.indexOf(c))));
}

/** Returns a normalized Egyptian mobile number (01XXXXXXXXX) or null. */
export function normalizePhone(input: string): string | null {
  let p = toLatinDigits(input || "").replace(/[^\d]/g, "");
  if (p.startsWith("0020")) p = p.slice(4);
  else if (p.startsWith("20") && p.length === 12) p = p.slice(2);
  if (p.length === 10 && p.startsWith("1")) p = "0" + p;
  return /^01[0125]\d{8}$/.test(p) ? p : null;
}
