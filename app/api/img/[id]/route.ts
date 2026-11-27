import { q1 } from "@/lib/db";

// Public: menu item images only (payment screenshots are served from the admin API).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const img = await q1<{ mime: string; data: Uint8Array }>(`SELECT mime, data FROM images WHERE id = $1 AND kind = 'item'`, [
    Number(id) || 0,
  ]);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(img.data), {
    headers: { "Content-Type": img.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
