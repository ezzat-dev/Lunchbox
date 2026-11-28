import type { Order } from "./types";

export function kitchenSummary(orders: Order[], current?: Map<number, { name: string; emoji: string }>) {
  const cats = new Map<number, { name: string; emoji: string; items: Map<string, number> }>();
  const allergies: { child: string; cls: string; note: string; id: number }[] = [];
  let boxes = 0;
  for (const o of orders) {
    for (const b of o.boxes) {
      boxes++;
      if (b.allergies) allergies.push({ child: b.childName, cls: b.childClass, note: b.allergies, id: o.id });
      for (const it of b.items) {
        if (!cats.has(it.categoryId)) {
          const cur = current?.get(it.categoryId);
          cats.set(it.categoryId, { name: cur?.name ?? it.category, emoji: cur?.emoji ?? it.emoji, items: new Map() });
        }
        const c = cats.get(it.categoryId)!;
        c.items.set(it.name, (c.items.get(it.name) || 0) + 1);
      }
    }
  }
  return {
    boxes,
    allergies,
    categories: [...cats.values()].map((c) => ({
      ...c,
      items: [...c.items.entries()].sort((a, b) => b[1] - a[1]),
    })),
  };
}
