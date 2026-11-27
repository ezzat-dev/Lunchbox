import { createOrder, validateBoxes, validateDate } from "@/lib/orders";
import { normalizePhone } from "@/lib/phone";
import { bad, ok, readImage } from "@/lib/http";

export async function POST(req: Request) {
  const form = await req.formData();
  let payload: any;
  try {
    payload = JSON.parse(String(form.get("payload") || "{}"));
  } catch {
    return bad("بيانات غير صحيحة");
  }
  const phone = normalizePhone(payload.phone);
  if (!phone) return bad("رقم الموبايل غير صحيح");
  const date = await validateDate(payload.date);
  if (!date) return bad("اليوم ده مبقاش متاح، اختار يوم تاني");
  const v = await validateBoxes(payload.boxes);
  if ("error" in v) return bad(v.error);
  const image = await readImage(form.get("screenshot"));
  if (typeof image === "string") return bad(image === "ارفع صورة" ? "ارفع صورة تحويل Instapay" : image);
  const id = await createOrder({ phone, date, boxes: v.boxes, image });
  return ok({ id });
}
