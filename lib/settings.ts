import "server-only";
import { q } from "./db";
import type { Settings } from "./types";

export async function getRawSettings(): Promise<Record<string, string>> {
  const rows = await q<{ key: string; value: string }>(`SELECT key, value FROM settings`);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function getSettings(): Promise<Settings> {
  const s = await getRawSettings();
  return {
    brandName: s.brand_name || "LunchBox",
    schoolName: s.school_name || "",
    price: Number(s.price) || 0,
    cutoff: /^\d{1,2}:\d{2}$/.test(s.cutoff) ? s.cutoff : "19:00",
    closedWeekdays: (s.closed_weekdays || "")
      .split(",")
      .filter((x) => x !== "")
      .map(Number),
    instapayHandle: s.instapay_handle || "",
    instapayLink: s.instapay_link || "",
    businessWhatsapp: s.business_whatsapp || "",
    classes: (s.classes || "")
      .split(/\n|,|،/)
      .map((x) => x.trim())
      .filter(Boolean),
  };
}

export async function getHolidays(): Promise<{ day: string; note: string }[]> {
  return q(`SELECT day, note FROM holidays ORDER BY day`);
}
