import { getParentOrder, publicOrder } from "@/lib/parent";
import { updateOrderBoxes, validateBoxes, validateDate } from "@/lib/orders";
import { bad, ok } from "@/lib/http";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const r = await getParentOrder(id, body.phone);
  if (!r) return bad("الأوردر مش موجود", 404);
  if (!r.canModify) return bad("معاد التعديل خلص");
  if (!Array.isArray(body.boxes) || body.boxes.length !== r.order.boxes.length)
    return bad("مينفعش تغير عدد البوكسات، اعمل أوردر جديد لو محتاج بوكس زيادة");
  const date = body.date === r.order.delivery_date ? r.order.delivery_date : await validateDate(body.date);
  if (!date) return bad("اليوم ده مبقاش متاح");
  const v = await validateBoxes(body.boxes);
  if ("error" in v) return bad(v.error);
  await updateOrderBoxes(r.order.id, date, v.boxes);
  const fresh = await getParentOrder(id, body.phone);
  return ok(publicOrder(fresh!));
}
