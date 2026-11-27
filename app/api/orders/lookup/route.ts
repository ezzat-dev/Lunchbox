import { getParentOrder, publicOrder } from "@/lib/parent";
import { bad, ok } from "@/lib/http";

export async function POST(req: Request) {
  const { id, phone } = await req.json().catch(() => ({}));
  const r = await getParentOrder(id, phone);
  if (!r) return bad("مفيش أوردر بالرقم ده على الموبايل ده", 404);
  return ok(publicOrder(r));
}
