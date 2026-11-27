import type { Box } from "./types";
import { formatDate } from "./time";

export function orderSummaryText(o: { id: number; brand: string; date: string; boxes: Box[]; total: number }) {
  const lines = [`طلب ${o.brand} رقم #${o.id}`, `يوم التسليم: ${formatDate(o.date)}`, ""];
  for (const b of o.boxes) {
    lines.push(`📦 ${b.childName} — ${b.childClass}`);
    lines.push(b.items.map((i) => `${i.emoji} ${i.name}`).join("، "));
    if (b.allergies) lines.push(`⚠️ حساسية: ${b.allergies}`);
    lines.push("");
  }
  lines.push(`الإجمالي: ${o.total} جنيه`);
  return lines.join("\n");
}

export function whatsappLink(text: string, number?: string) {
  const n = (number || "").replace(/\D/g, "").replace(/^0/, "20");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
