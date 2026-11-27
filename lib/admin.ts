import "server-only";
import { q1 } from "./db";
import { readImage } from "./http";

export function parseCategory(b: any) {
  const name = String(b?.name ?? "").trim().slice(0, 50);
  const emoji = String(b?.emoji ?? "").trim().slice(0, 8) || "🍽️";
  const min = Math.max(0, Math.floor(Number(b?.min_select)));
  const max = Math.max(1, Math.floor(Number(b?.max_select)));
  if (!name) return "اكتب اسم القسم";
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) return "عدد الاختيارات غير صحيح";
  return { name, emoji, min, max, active: b?.active !== false };
}

export async function saveItemImage(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const img = await readImage(file);
  if (typeof img === "string") return img;
  const row = await q1<{ id: number }>(`INSERT INTO images(kind, mime, data) VALUES ('item', $1, $2) RETURNING id`, [
    img.mime,
    Buffer.from(img.data),
  ]);
  return row!.id;
}

export function parseItem(f: FormData) {
  const name = String(f.get("name") ?? "").trim().slice(0, 80);
  const description = String(f.get("description") ?? "").trim().slice(0, 200);
  const available = f.get("available") !== "false";
  if (!name) return "اكتب اسم الصنف";
  return { name, description, available };
}
