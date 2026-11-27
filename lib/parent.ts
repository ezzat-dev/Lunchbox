import "server-only";
import { getOrder } from "./orders";
import { normalizePhone } from "./phone";
import { getSettings } from "./settings";
import { isOpenFor } from "./time";

/** Loads an order only if the phone matches (no accounts: phone + order number = access). */
export async function getParentOrder(rawId: unknown, rawPhone: unknown) {
  const phone = normalizePhone(String(rawPhone ?? ""));
  const id = Number(String(rawId ?? "").replace(/\D/g, ""));
  if (!phone || !id) return null;
  const order = await getOrder(id);
  if (!order || order.phone !== phone) return null;
  const { cutoff } = await getSettings();
  const canModify = order.status !== "cancelled" && order.status !== "delivered" && isOpenFor(order.delivery_date, cutoff);
  return { order, canModify };
}

export function publicOrder(o: NonNullable<Awaited<ReturnType<typeof getParentOrder>>>) {
  const { payment_image_id, admin_note, ...rest } = o.order;
  return { ...rest, canModify: o.canModify };
}
