import "server-only";
import { NextResponse } from "next/server";

export const ok = (data: unknown = { ok: true }) => NextResponse.json(data);
export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function readImage(file: FormDataEntryValue | null): Promise<{ mime: string; data: Uint8Array } | string> {
  if (!file || typeof file === "string") return "ارفع صورة";
  if (!IMAGE_TYPES.includes(file.type)) return "الصورة لازم تكون JPG أو PNG";
  if (file.size > MAX_IMAGE_BYTES) return "الصورة كبيرة، جرب صورة أصغر";
  return { mime: file.type, data: new Uint8Array(await file.arrayBuffer()) };
}
