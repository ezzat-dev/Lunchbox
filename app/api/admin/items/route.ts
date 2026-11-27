import { q, q1 } from "@/lib/db";
import { bad, ok } from "@/lib/http";
import { parseItem, saveItemImage } from "@/lib/admin";



export async function POST(req: Request) {
  const f = await req.formData();
  const categoryId = Number(f.get("category_id"));
  const it = parseItem(f);
  if (typeof it === "string") return bad(it);
  if (!categoryId) return bad("اختار القسم");
  const imageId = await saveItemImage(f.get("image"));
  if (typeof imageId === "string") return bad(imageId);
  const { s } = (await q1<{ s: number }>(`SELECT coalesce(max(sort), -1) + 1 AS s FROM items WHERE category_id = $1`, [categoryId]))!;
  await q(`INSERT INTO items(category_id, name, description, image_id, available, sort) VALUES ($1,$2,$3,$4,$5,$6)`, [
    categoryId, it.name, it.description, imageId, it.available, s,
  ]);
  return ok();
}
