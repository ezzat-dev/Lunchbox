import { listOrders } from "@/lib/orders";
import { STATUS_LABEL } from "@/lib/types";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date") || undefined;
  const orders = await listOrders({ date });
  const header = ["رقم الأوردر", "يوم التسليم", "الموبايل", "الحالة", "اسم الطفل", "الفصل", "حساسية", "الأصناف", "سعر البوكس", "تاريخ الطلب"];
  const lines = [header.map(cell).join(",")];
  for (const o of orders) {
    for (const b of o.boxes) {
      lines.push(
        [o.id, o.delivery_date, o.phone, STATUS_LABEL[o.status], b.childName, b.childClass, b.allergies,
         b.items.map((i) => i.name).join(" + "), o.unit_price, new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" })]
          .map(cell)
          .join(",")
      );
    }
  }
  // BOM so Excel opens Arabic correctly
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${date || "all"}.csv"`,
    },
  });
}
