import { q, q1 } from "@/lib/db";
import { bad, ok } from "@/lib/http";
import { parseItem, saveItemImage } from "@/lib/admin";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  const current = await q1<{ image_id: number | null }>(`SELECT image_id FROM items WHERE id = $1`, [id]);
  if (!current) return bad("مش موجود", 404);

  // Quick toggle (JSON) or full edit (multipart)
  if (req.headers.get("content-type")?.includes("application/json")) {
    const { available } = await req.json();
    await q(`UPDATE items SET available = $2 WHERE id = $1`, [id, !!available]);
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
  await q(`UPDATE items SET name=$2, description=$3, available=$4, image_id=$5${removeImage ? ", image_url=''" : ""} WHERE id=$1`, [
    id, it.name, it.description, it.available, imageId,
  ]);
  return ok();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const id = Number((await ctx.params).id);
  const cur = await q1<{ image_id: number | null }>(`DELETE FROM items WHERE id = $1 RETURNING image_id`, [id]);
  if (cur?.image_id) await q(`DELETE FROM images WHERE id = $1`, [cur.image_id]);
  return ok();
}
