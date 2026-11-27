import { setStatus } from "@/lib/orders";
import { bad, ok } from "@/lib/http";
import { STATUS_LABEL, type OrderStatus } from "@/lib/types";

export async function PATCH(req: Request) {
  const { ids, status } = await req.json().catch(() => ({}));
  if (!Array.isArray(ids) || !(status in STATUS_LABEL)) return bad("invalid");
  await setStatus(ids.map(Number).filter(Boolean), status as OrderStatus);
  return ok();
}
