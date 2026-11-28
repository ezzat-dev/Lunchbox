import "server-only";
import { q } from "./db";
import type { Category, Item } from "./types";

export async function getMenu({ includeHidden = false } = {}): Promise<Category[]> {
  const cats = await q<Omit<Category, "items">>(
    `SELECT id, name, emoji, min_select, max_select, sort, active FROM categories
     ${includeHidden ? "" : "WHERE active"} ORDER BY sort, id`
  );
  const items = await q<Item>(
    `SELECT id, category_id, name, description, image_id, image_url, available, sort FROM items
     ${includeHidden ? "" : "WHERE available"} ORDER BY sort, id`
  );
  return cats.map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id) }));
}

/** Categories that actually require a choice from the parent. */
export function orderableCategories(menu: Category[]) {
  return menu.filter((c) => c.active && c.items.length > 0 && c.max_select > 0);
}
