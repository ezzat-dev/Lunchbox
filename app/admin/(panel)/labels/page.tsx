import Link from "next/link";
import DateNav from "@/components/admin/DateNav";
import PrintButton from "@/components/admin/PrintButton";
import { defaultAdminDate } from "@/lib/adminDate";
import { kitchenOrders } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/time";

export default async function LabelsPage({ searchParams }: { searchParams: Promise<{ date?: string; pending?: string }> }) {
  const sp = await searchParams;
  const { date, today } = await defaultAdminDate(sp.date);
  const includePending = sp.pending === "1";
  const [orders, settings] = await Promise.all([kitchenOrders(date, includePending), getSettings()]);
  const order = settings.classes;
  const labels = orders
    .flatMap((o) => o.boxes.map((b) => ({ ...b, id: o.id })))
    .sort((a, b) => {
      const ia = order.indexOf(a.childClass), ib = order.indexOf(b.childClass);
      if (ia !== ib && ia >= 0 && ib >= 0) return ia - ib;
      return a.childClass.localeCompare(b.childClass, "ar") || a.childName.localeCompare(b.childName, "ar");
    });

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">🏷️ ليبلز البوكسات</h1>
        <div className="flex items-center gap-2">
          <Link href={`?date=${date}${includePending ? "" : "&pending=1"}`} className="text-sm font-bold text-stone-500">
            {includePending ? "☑" : "☐"} شامل غير المؤكد
          </Link>
          <PrintButton />
        </div>
      </div>
      <div className="no-print"><DateNav date={date} today={today} /></div>
      <div className="no-print text-sm text-stone-500">{labels.length} ليبل · مترتبين بالفصل</div>

      {labels.length === 0 && <div className="card p-10 text-center text-stone-400">مفيش بوكسات مؤكدة لليوم ده</div>}

      <div className="grid grid-cols-2 gap-3 print:grid-cols-3 print:gap-2 md:grid-cols-3">
        {labels.map((l, i) => (
          <div key={i} className="break-inside-avoid rounded-2xl border-2 border-dashed border-stone-300 bg-white p-3 print:rounded-lg print:p-2">
            <div className="flex items-start justify-between gap-2">
              <div className="text-lg font-black leading-tight">{l.childName}</div>
              <span className="shrink-0 rounded-lg bg-ink px-2 py-0.5 text-sm font-black text-white">{l.childClass}</span>
            </div>
            <div className="mt-1 text-[11px] text-stone-500">{formatDate(date)} · #{l.id}</div>
            <ul className="mt-2 space-y-0.5 text-sm">
              {l.items.map((it) => (
                <li key={it.itemId}>{it.emoji} {it.name}</li>
              ))}
            </ul>
            {l.allergies && (
              <div className="mt-2 rounded-lg bg-rose-600 px-2 py-1 text-xs font-black text-white">⚠️ حساسية: {l.allergies}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
