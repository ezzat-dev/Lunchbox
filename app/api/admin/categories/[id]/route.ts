import { q } from "@/lib/db";
import { bad, ok } from "@/lib/http";
import { parseCategory } from "@/lib/admin";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  const body = await req.json().catch(() => ({}));
  if (body.move === "up" || body.move === "down") {
    const rows = await q<{ id: number }>(`SELECT id FROM categories ORDER BY sort, id`);
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(id);
    const j = body.move === "up" ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j], ids[i]];
    for (const [k, cid] of ids.entries()) await q(`UPDATE categories SET sort = $2 WHERE id = $1`, [cid, k]);
    return ok();
  }
  const c = parseCategory(body);
  if (typeof c === "string") return bad(c);
  await q(`UPDATE categories SET name=$2, emoji=$3, min_select=$4, max_select=$5, active=$6 WHERE id=$1`, [
    id, c.name, c.emoji, c.min, c.max, c.active,
  ]);
  return ok();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  await q(`DELETE FROM images WHERE id IN (SELECT image_id FROM items WHERE category_id = $1)`, [id]);
  await q(`DELETE FROM categories WHERE id = $1`, [id]);
  return ok();
}
