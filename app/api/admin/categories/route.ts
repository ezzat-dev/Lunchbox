import { q, q1 } from "@/lib/db";
import { bad, ok } from "@/lib/http";
import { parseCategory } from "@/lib/admin";


export async function POST(req: Request) {
  const c = parseCategory(await req.json().catch(() => ({})));
  if (typeof c === "string") return bad(c);
  const { s } = (await q1<{ s: number }>(`SELECT coalesce(max(sort), -1) + 1 AS s FROM categories`))!;
  await q(`INSERT INTO categories(name, emoji, min_select, max_select, sort, active) VALUES ($1,$2,$3,$4,$5,$6)`, [
    c.name, c.emoji, c.min, c.max, s, c.active,
  ]);
  return ok();
}
