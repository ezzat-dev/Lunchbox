"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Order, OrderStatus } from "@/lib/types";
import { STATUS_DOT, STATUS_LABEL, STATUS_STYLE } from "@/lib/types";
import { formatDate } from "@/lib/time";

const FILTERS: (OrderStatus | "all")[] = ["all", "pending", "paid", "preparing", "delivered", "cancelled"];
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: "paid", label: "✓ أكد الدفع" },
  paid: { to: "preparing", label: "👩‍🍳 بيتحضر" },
  preparing: { to: "delivered", label: "🏫 وصل الريسيبشن" },
};

export default function AdminOrders({ orders, date }: { orders: Order[]; date: string | null }) {
  const router = useRouter();
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [shot, setShot] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [busyIds, setBusyIds] = useState<number[]>([]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const o of orders) c[o.status] = (c[o.status] || 0) + 1;
    return c;
  }, [orders]);
  const boxes = orders.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.boxes.length, 0);
  const revenue = orders.filter((o) => o.status !== "cancelled" && o.status !== "pending").reduce((n, o) => n + o.total, 0);
  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  async function setStatus(ids: number[], status: OrderStatus) {
    if (status === "cancelled" && !confirm("متأكد إنك عايز تلغي؟")) return;
    setBusyIds(ids);
    await fetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids, status }) });
    start(() => router.refresh());
    setBusyIds([]);
  }

  const bulk = filter !== "all" && NEXT[filter as OrderStatus] && shown.length > 1 ? NEXT[filter as OrderStatus] : null;

  return (
    <div className="space-y-4">
      {date && (
        <div className="grid grid-cols-3 gap-3">
          <Stat label="أوردرات" value={orders.filter((o) => o.status !== "cancelled").length} />
          <Stat label="بوكسات" value={boxes} />
          <Stat label="مدفوع (ج)" value={revenue} />
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ring-1 ${filter === f ? "bg-ink text-white ring-ink" : "bg-white ring-black/10"}`}
          >
            {f === "all" ? "الكل" : `${STATUS_DOT[f]} ${STATUS_LABEL[f]}`}
            <span className={`rounded-full px-1.5 text-xs ${filter === f ? "bg-white/20" : "bg-stone-100"}`}>{counts[f] || 0}</span>
          </button>
        ))}
        {date && (
          <a href={`/api/admin/export?date=${date}`} className="ms-auto flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">
            📥 Excel
          </a>
        )}
      </div>

      {bulk && (
        <button className="btn-primary w-full py-2" disabled={pending} onClick={() => setStatus(shown.map((o) => o.id), bulk.to)}>
          {bulk.label} للكل ({shown.length})
        </button>
      )}

      {shown.length === 0 && <div className="card p-10 text-center text-stone-400">مفيش أوردرات</div>}

      <div className="grid gap-3 md:grid-cols-2">
        {shown.map((o) => {
          const busy = busyIds.includes(o.id);
          const nx = NEXT[o.status];
          return (
            <div key={o.id} className={`card overflow-hidden ${busy ? "opacity-50" : ""}`}>
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black" dir="ltr">#{o.id}</span>
                  <span className={`chip ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                </div>
                <a href={`https://wa.me/2${o.phone}`} target="_blank" rel="noreferrer" className="text-sm font-bold text-emerald-700" dir="ltr">
                  {o.phone} 💬
                </a>
              </div>
              <div className="flex gap-3 p-3">
                <div className="flex-1 space-y-2.5">
                  {!date && <div className="text-xs font-bold text-brand-700">📅 {formatDate(o.delivery_date)}</div>}
                  {o.boxes.map((b, i) => (
                    <div key={i}>
                      <div className="font-bold">
                        {b.childName} <span className="text-sm font-normal text-stone-500">· {b.childClass}</span>
                      </div>
                      <div className="text-sm text-stone-600">{b.items.map((it) => it.name).join(" · ")}</div>
                      {b.allergies && <div className="text-xs font-bold text-rose-600">⚠️ {b.allergies}</div>}
                    </div>
                  ))}
                  <div className="text-xs text-stone-400">
                    {o.total} ج · اتطلب {new Date(o.created_at).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" })}
                  </div>
                </div>
                {o.payment_image_id && (
                  <button onClick={() => setShot(o.payment_image_id)} className="shrink-0" title="صورة التحويل">
                    <img src={`/api/admin/payment/${o.payment_image_id}`} alt="" className="h-24 w-16 rounded-lg object-cover ring-1 ring-black/10" loading="lazy" />
                  </button>
                )}
              </div>
              <div className="flex gap-2 bg-stone-50 p-2">
                {nx && (
                  <button className="btn-primary flex-1 py-2 text-sm" disabled={busy} onClick={() => setStatus([o.id], nx.to)}>
                    {nx.label}
                  </button>
                )}
                <select
                  className="rounded-xl bg-white px-2 text-sm ring-1 ring-black/10"
                  value=""
                  onChange={(e) => e.target.value && setStatus([o.id], e.target.value as OrderStatus)}
                >
                  <option value="">تغيير الحالة…</option>
                  {(Object.keys(STATUS_LABEL) as OrderStatus[])
                    .filter((s) => s !== o.status)
                    .map((s) => (
                      <option key={s} value={s}>
                        {STATUS_DOT[s]} {STATUS_LABEL[s]}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {shot && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setShot(null)}>
          <img src={`/api/admin/payment/${shot}`} alt="" className="max-h-[90vh] max-w-full rounded-2xl" />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-2xl font-black">{value}</div>
      <div className="text-xs text-stone-500">{label}</div>
    </div>
  );
}
