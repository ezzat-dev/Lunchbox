import { getParentOrder, publicOrder } from "@/lib/parent";
import { setStatus } from "@/lib/orders";
import { bad, ok } from "@/lib/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const r = await getParentOrder(id, body.phone);
  if (!r) return bad("الأوردر مش موجود", 404);
  if (!r.canModify) return bad("معاد الإلغاء خلص");
  await setStatus([r.order.id], "cancelled");
  const fresh = await getParentOrder(id, body.phone);
  return ok(publicOrder(fresh!));
}
