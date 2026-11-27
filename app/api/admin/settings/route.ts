import { q } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/db";
import { bad, ok } from "@/lib/http";

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("invalid");
  if ("price" in body && !(Number(body.price) > 0)) return bad("السعر لازم يكون رقم أكبر من صفر");
  if ("cutoff" in body && !/^\d{1,2}:\d{2}$/.test(String(body.cutoff))) return bad("الميعاد غير صحيح");
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (key in body) {
      await q(`INSERT INTO settings(key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [
        key,
        String(body[key]).slice(0, 2000),
      ]);
    }
  }
  return ok();
}
