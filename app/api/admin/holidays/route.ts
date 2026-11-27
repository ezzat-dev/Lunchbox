import { q } from "@/lib/db";
import { bad, ok } from "@/lib/http";

export async function POST(req: Request) {
  const { day, note } = await req.json().catch(() => ({}));
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return bad("اختار تاريخ");
  await q(`INSERT INTO holidays(day, note) VALUES ($1,$2) ON CONFLICT (day) DO UPDATE SET note = EXCLUDED.note`, [
    day,
    String(note || "").slice(0, 100),
  ]);
  return ok();
}

export async function DELETE(req: Request) {
  const day = new URL(req.url).searchParams.get("day");
  await q(`DELETE FROM holidays WHERE day = $1`, [day]);
  return ok();
}
