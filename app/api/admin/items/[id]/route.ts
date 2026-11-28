import { q, q1 } from "@/lib/db";
import { bad, ok } from "@/lib/http";
import { parseItem, saveItemImage } from "@/lib/admin";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  const current = await q1<{ image_id: number | null; category_id: number }>(`SELECT image_id, category_id FROM items WHERE id = $1`, [id]);
  if (!current) return bad("مش موجود", 404);

  // Quick toggle (JSON) or full edit (multipart)
  if (req.headers.get("content-type")?.includes("application/json")) {
    const body = await req.json();
    if (body.move === "up" || body.move === "down") {
      const rows = await q<{ id: number }>(
        `SELECT id FROM items WHERE category_id = (SELECT category_id FROM items WHERE id = $1) ORDER BY sort, id`,
        [id]
      );
      const ids = rows.map((r) => r.id);
      const i = ids.indexOf(id);
      const j = body.move === "up" ? i - 1 : i + 1;
      if (i >= 0 && j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j], ids[i]];
      for (const [k, iid] of ids.entries()) await q(`UPDATE items SET sort = $2 WHERE id = $1`, [iid, k]);
      return ok();
    }
    await q(`UPDATE items SET available = $2 WHERE id = $1`, [id, !!body.available]);
    return ok();
  }
  const f = await req.formData();
  const it = parseItem(f);
  if (typeof it === "string") return bad(it);
  let imageId = current.image_id;
  const removeImage = f.get("remove_image") === "true";
  const newImage = await saveItemImage(f.get("image"));
  if (typeof newImage === "string") return bad(newImage);
  if (newImage || removeImage) {
    if (current.image_id) await q(`DELETE FROM images WHERE id = $1`, [current.image_id]);
    imageId = newImage;
  }
  const newCat = Number(f.get("category_id")) || current.category_id;
  const moved = newCat !== current.category_id;
  await q(
    `UPDATE items SET name=$2, description=$3, available=$4, image_id=$5, category_id=$6${removeImage ? ", image_url=''" : ""}${
      moved ? ", sort = (SELECT coalesce(max(sort), -1) + 1 FROM items WHERE category_id = $6)" : ""
    } WHERE id=$1`,
    [id, it.name, it.description, it.available, imageId, newCat]
  );
  return ok();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  const cur = await q1<{ image_id: number | null }>(`DELETE FROM items WHERE id = $1 RETURNING image_id`, [id]);
  if (cur?.image_id) await q(`DELETE FROM images WHERE id = $1`, [cur.image_id]);
  return ok();
}
