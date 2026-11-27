// All business dates are "YYYY-MM-DD" strings in Africa/Cairo time.
const TZ = "Africa/Cairo";

export function cairoNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekday(date: string) {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function cutoffMinutes(cutoff: string) {
  const [h, m] = cutoff.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** True while orders for `date` can still be placed/edited/cancelled. */
export function isOpenFor(date: string, cutoff: string, now = new Date()) {
  const { date: today, minutes } = cairoNow(now);
  const dayBefore = addDays(date, -1);
  if (dayBefore > today) return true;
  if (dayBefore === today) return minutes < cutoffMinutes(cutoff);
  return false;
}

export function availableDates(
  opts: { cutoff: string; closedWeekdays: number[]; holidays: string[] },
  count = 7,
  now = new Date()
) {
  const { date: today } = cairoNow(now);
  const out: string[] = [];
  for (let i = 1; i <= 30 && out.length < count; i++) {
    const d = addDays(today, i);
    if (!isOpenFor(d, opts.cutoff, now)) continue;
    if (opts.closedWeekdays.includes(weekday(d))) continue;
    if (opts.holidays.includes(d)) continue;
    out.push(d);
  }
  return out;
}

const fmtLong = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const fmtDay = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", timeZone: "UTC" });
const fmtShort = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", timeZone: "UTC" });

export const formatDate = (d: string) => fmtLong.format(new Date(d + "T00:00:00Z"));
export const formatWeekday = (d: string) => fmtDay.format(new Date(d + "T00:00:00Z"));
export const formatShort = (d: string) => fmtShort.format(new Date(d + "T00:00:00Z"));

export function formatCutoff(cutoff: string) {
  const [h, m] = cutoff.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? "الصبح" : h < 17 ? "الضهر" : "بالليل";
  return `${h12}${m ? ":" + String(m).padStart(2, "0") : ""} ${suffix}`;
}
