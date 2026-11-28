import Link from "next/link";
import DateNav from "@/components/admin/DateNav";
import { defaultAdminDate } from "@/lib/adminDate";
import { kitchenOrders } from "@/lib/orders";
import { kitchenSummary } from "@/lib/kitchen";
import { getMenu } from "@/lib/menu";

export default async function KitchenPage({ searchParams }: { searchParams: Promise<{ date?: string; pending?: string }> }) {
  const sp = await searchParams;
  const { date, today } = await defaultAdminDate(sp.date);
  const includePending = sp.pending === "1";
  const orders = await kitchenOrders(date, includePending);
  const pendingCount = includePending ? 0 : (await kitchenOrders(date, true)).length - orders.length;
  const menu = await getMenu({ includeHidden: true });
  const s = kitchenSummary(orders, new Map(menu.map((c) => [c.id, { name: c.name, emoji: c.emoji }])));
  const max = Math.max(1, ...s.categories.flatMap((c) => c.items.map(([, n]) => n)));

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">🍳 ملخص المطبخ</h1>
        <Link href={`?date=${date}${includePending ? "" : "&pending=1"}`} className={`chip px-3 py-1.5 text-sm ${includePending ? "bg-amber-100 text-amber-800 ring-amber-300" : "bg-white text-stone-600 ring-black/10"}`}>
          {includePending ? "☑" : "☐"} احسب الأوردرات اللي مستنية تأكيد الدفع
        </Link>
      </div>
      <div className="no-print"><DateNav date={date} today={today} /></div>

      {pendingCount > 0 && (
        <div className="rounded-2xl bg-amber-50 p-3 text-sm font-bold text-amber-800 ring-1 ring-amber-200">
          🟡 فيه {pendingCount} أوردر لسه مستني تأكيد الدفع ومش محسوب هنا.
        </div>
      )}

      <div className="card flex items-center justify-between p-5">
        <div>
          <div className="text-sm text-stone-500">إجمالي البوكسات</div>
          <div className="text-5xl font-black text-brand-600">{s.boxes}</div>
        </div>
        <span className="text-6xl">🍱</span>
      </div>

      {s.boxes === 0 && <div className="card p-10 text-center text-stone-400">مفيش أوردرات مؤكدة لليوم ده</div>}

      <div className="grid gap-3 md:grid-cols-2">
        {s.categories.map((c) => (
          <div key={c.name} className="card p-4">
            <h2 className="mb-3 text-lg font-black">{c.emoji} {c.name}</h2>
            <ul className="space-y-3">
              {c.items.map(([name, n]) => (
                <li key={name}>
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <span className="text-base font-bold leading-snug">{name.replace(/^ساندوتش\s+/, "")}</span>
                    <span className="shrink-0 text-2xl font-black text-brand-600">{n}</span>
                  </div>
                  <span className="relative block h-2.5 overflow-hidden rounded-full bg-stone-100">
                    <span className="absolute inset-y-0 start-0 rounded-full bg-brand-400" style={{ width: `${(n / max) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {s.allergies.length > 0 && (
        <div className="card p-4 ring-rose-200">
          <h2 className="mb-3 text-lg font-black text-rose-700">⚠️ حساسية</h2>
          <ul className="divide-y divide-stone-100">
            {s.allergies.map((a, i) => (
              <li key={i} className="flex justify-between py-2 text-sm">
                <span className="font-bold">{a.child} <span className="font-normal text-stone-500">· {a.cls} · #{a.id}</span></span>
                <span className="font-bold text-rose-700">{a.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
