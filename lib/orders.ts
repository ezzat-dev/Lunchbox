import "server-only";
import { q, q1 } from "./db";
import { getMenu, orderableCategories } from "./menu";
import { getHolidays, getSettings } from "./settings";
import { availableDates } from "./time";
import type { Box, BoxItem, Order, OrderStatus } from "./types";

export const MAX_BOXES = 6;

export type BoxInput = {
  childName?: unknown;
  childClass?: unknown;
  allergies?: unknown;
  picks?: Record<string, unknown>;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function validateBoxes(input: unknown): Promise<{ boxes: Box[] } | { error: string }> {
  if (!Array.isArray(input) || input.length === 0) return { error: "لازم بوكس واحد على الأقل" };
  if (input.length > MAX_BOXES) return { error: `أقصى عدد ${MAX_BOXES} بوكسات في الأوردر` };
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  const cats = orderableCategories(menu);
  const boxes: Box[] = [];

  for (const [bi, raw] of (input as BoxInput[]).entries()) {
    const n = bi + 1;
    const childName = str(raw?.childName, 60);
    const childClass = str(raw?.childClass, 40);
    const allergies = str(raw?.allergies, 200);
    if (childName.length < 2) return { error: `اكتب اسم الطفل في بوكس ${n}` };
    if (!childClass) return { error: `اختار الفصل في بوكس ${n}` };
    if (settings.classes.length && !settings.classes.includes(childClass))
      return { error: `الفصل في بوكس ${n} مش موجود في القائمة` };

    const picks = raw?.picks ?? {};
    const items: BoxItem[] = [];
    for (const c of cats) {
      const chosen = picks[String(c.id)];
      const ids = Array.isArray(chosen) ? [...new Set(chosen.map(Number))] : [];
      const min = Math.min(c.min_select, c.items.length);
      if (ids.length < min || ids.length > c.max_select)
        return { error: `بوكس ${n}: اختار ${c.min_select === c.max_select ? c.max_select : `من ${min} لـ ${c.max_select}`} من ${c.name}` };
      for (const id of ids) {
        const it = c.items.find((x) => x.id === id);
        if (!it) return { error: `بوكس ${n}: صنف في ${c.name} مش متاح دلوقتي، اختار غيره` };
        items.push({ categoryId: c.id, category: c.name, emoji: c.emoji, itemId: it.id, name: it.name });
      }
    }
    boxes.push({ childName, childClass, allergies, items });
  }
  return { boxes };
}

export async function validateDate(date: unknown): Promise<string | null> {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [s, h] = await Promise.all([getSettings(), getHolidays()]);
  const allowed = availableDates({ cutoff: s.cutoff, closedWeekdays: s.closedWeekdays, holidays: h.map((x) => x.day) }, 30);
  return allowed.includes(date) ? date : null;
}

async function insertBoxes(orderId: number, boxes: Box[]) {
  for (const b of boxes) {
    await q(`INSERT INTO order_boxes(order_id, child_name, child_class, allergies, items) VALUES ($1,$2,$3,$4,$5::jsonb)`, [
      orderId,
      b.childName,
      b.childClass,
      b.allergies,
      JSON.stringify(b.items),
    ]);
  }
}

export async function createOrder(p: { phone: string; date: string; boxes: Box[]; image: { mime: string; data: Uint8Array } }) {
  const { price } = await getSettings();
  const img = await q1<{ id: number }>(`INSERT INTO images(kind, mime, data) VALUES ('payment', $1, $2) RETURNING id`, [
    p.image.mime,
    Buffer.from(p.image.data),
  ]);
  const order = await q1<{ id: number }>(
    `INSERT INTO orders(phone, delivery_date, unit_price, total, payment_image_id) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [p.phone, p.date, price, price * p.boxes.length, img!.id]
  );
  await insertBoxes(order!.id, p.boxes);
  return order!.id;
}

/** Parent edit: same number of boxes (already paid for), new picks / date / child data. */
export async function updateOrderBoxes(id: number, date: string, boxes: Box[]) {
  await q(`DELETE FROM order_boxes WHERE order_id = $1`, [id]);
  await insertBoxes(id, boxes);
  await q(`UPDATE orders SET delivery_date = $2, updated_at = now() WHERE id = $1`, [id, date]);
}

export async function setStatus(ids: number[], status: OrderStatus) {
  if (!ids.length) return;
  await q(`UPDATE orders SET status = $2, updated_at = now() WHERE id = ANY($1::int[])`, [ids, status]);
}

type OrderRow = Omit<Order, "boxes">;
type BoxRow = { order_id: number; child_name: string; child_class: string; allergies: string; items: BoxItem[] | string };

async function attachBoxes(rows: OrderRow[]): Promise<Order[]> {
  if (!rows.length) return [];
  const boxes = await q<BoxRow>(
    `SELECT order_id, child_name, child_class, allergies, items FROM order_boxes WHERE order_id = ANY($1::int[]) ORDER BY id`,
    [rows.map((r) => r.id)]
  );
  return rows.map((r) => ({
    ...r,
    created_at: new Date(r.created_at).toISOString(),
    boxes: boxes
      .filter((b) => b.order_id === r.id)
      .map((b) => ({
        childName: b.child_name,
        childClass: b.child_class,
        allergies: b.allergies,
        items: typeof b.items === "string" ? JSON.parse(b.items) : b.items,
      })),
  }));
}

const ORDER_COLS = `id, phone, delivery_date, status, unit_price, total, payment_image_id, admin_note, created_at`;

export async function getOrder(id: number): Promise<Order | null> {
  const rows = await q<OrderRow>(`SELECT ${ORDER_COLS} FROM orders WHERE id = $1`, [id]);
  return (await attachBoxes(rows))[0] ?? null;
}

export async function listOrders(f: { date?: string; status?: string; search?: string }): Promise<Order[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.date) {
    params.push(f.date);
    where.push(`delivery_date = $${params.length}`);
  }
  if (f.status && f.status !== "all") {
    params.push(f.status);
    where.push(`status = $${params.length}`);
  }
  if (f.search) {
    params.push(`%${f.search}%`);
    where.push(
      `(phone LIKE $${params.length} OR id::text = $${params.length + 1} OR id IN (SELECT order_id FROM order_boxes WHERE child_name ILIKE $${params.length}))`
    );
    params.push(f.search.replace(/\D/g, "") || "-1");
  }
  const rows = await q<OrderRow>(
    `SELECT ${ORDER_COLS} FROM orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT 500`,
    params
  );
  return attachBoxes(rows);
}

/** Orders that the kitchen must prepare (paid onwards, or pending too if asked). */
export async function kitchenOrders(date: string, includePending: boolean) {
  const statuses = includePending ? ["pending", "paid", "preparing", "delivered"] : ["paid", "preparing", "delivered"];
  const rows = await q<OrderRow>(`SELECT ${ORDER_COLS} FROM orders WHERE delivery_date = $1 AND status = ANY($2::text[])`, [
    date,
    statuses,
  ]);
  return attachBoxes(rows);
}

export async function countsForDate(date: string) {
  const rows = await q<{ status: OrderStatus; n: number; boxes: number }>(
    `SELECT o.status, count(DISTINCT o.id)::int AS n, count(b.id)::int AS boxes
     FROM orders o LEFT JOIN order_boxes b ON b.order_id = o.id
     WHERE o.delivery_date = $1 GROUP BY o.status`,
    [date]
  );
  return rows;
}
