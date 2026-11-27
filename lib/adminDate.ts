import "server-only";
import { q1 } from "./db";
import { cairoNow } from "./time";

/** Default date for admin screens: the next delivery day that has orders (today included). */
export async function defaultAdminDate(param?: string) {
  const today = cairoNow().date;
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) return { date: param, today };
  const row = await q1<{ d: string }>(
    `SELECT min(delivery_date) AS d FROM orders WHERE delivery_date >= $1 AND status <> 'cancelled'`,
    [today]
  );
  return { date: row?.d || today, today };
}
