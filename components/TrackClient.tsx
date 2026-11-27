"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OrderWizard from "./OrderWizard";
import type { Box, Category, OrderStatus, Settings } from "@/lib/types";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/types";
import { formatCutoff, formatDate } from "@/lib/time";

type PublicOrder = {
  id: number;
  phone: string;
  delivery_date: string;
  status: OrderStatus;
  total: number;
  boxes: Box[];
  canModify: boolean;
};

const FLOW: OrderStatus[] = ["pending", "paid", "preparing", "delivered"];
const FLOW_ICON: Record<string, string> = { pending: "🧾", paid: "💳", preparing: "👩‍🍳", delivered: "🏫" };

export default function TrackClient(props: {
  settings: Settings;
  menu: Category[];
  dates: string[];
  initialId: string;
  initialPhone: string;
}) {
  const { settings } = props;
  const [id, setId] = useState(props.initialId);
  const [phone, setPhone] = useState(props.initialPhone);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function lookup(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrder(data);
    } catch (e: any) {
      setOrder(null);
      setError(e.message || "حصلت مشكلة");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (props.initialId && props.initialPhone) lookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cancel() {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order!.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: order!.phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrder(data);
      setConfirmCancel(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (order && editing) {
    return (
      <OrderWizard
        settings={settings}
        menu={props.menu}
        dates={props.dates}
        edit={{
          id: order.id,
          phone: order.phone,
          date: order.delivery_date,
          boxes: order.boxes,
          onSaved: (o) => {
            setOrder(o);
            setEditing(false);
          },
          onCancel: () => setEditing(false),
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 py-6">
      {!order && (
        <>
          <div>
            <h1 className="text-2xl font-black">تابع أوردرك</h1>
            <p className="mt-1 text-stone-500">اكتب رقم الأوردر ورقم الموبايل اللي طلبت بيه</p>
          </div>
          <form onSubmit={lookup} className="card space-y-4 p-5">
            <div>
              <label className="label">رقم الأوردر</label>
              <input className="input text-center text-xl font-bold" dir="ltr" inputMode="numeric" placeholder="#1001" value={id} onChange={(e) => setId(e.target.value)} />
            </div>
            <div>
              <label className="label">رقم الموبايل</label>
              <input className="input text-center text-xl font-bold" dir="ltr" inputMode="tel" placeholder="01X XXXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            {error && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</div>}
            <button className="btn-primary w-full" disabled={busy || !id || !phone}>
              {busy ? "بندور..." : "عرض الأوردر"}
            </button>
          </form>
        </>
      )}

      {order && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-stone-500">أوردر رقم</div>
              <div className="text-3xl font-black" dir="ltr">#{order.id}</div>
            </div>
            <span className={`chip px-3 py-1 text-sm ${STATUS_STYLE[order.status]}`}>{STATUS_LABEL[order.status]}</span>
          </div>

          {order.status !== "cancelled" ? (
            <ol className="card flex items-start justify-between p-4">
              {FLOW.map((s, i) => {
                const cur = FLOW.indexOf(order.status);
                const done = i <= cur;
                return (
                  <li key={s} className="relative flex flex-1 flex-col items-center gap-1 text-center">
                    {i > 0 && <span className={`absolute end-1/2 top-5 h-1 w-full -translate-y-1/2 ${i <= cur ? "bg-brand-400" : "bg-stone-100"}`} style={{ insetInlineEnd: "50%" }} />}
                    <span className={`relative z-10 grid size-10 place-items-center rounded-full text-lg ${done ? "bg-brand-500" : "bg-stone-100 grayscale opacity-60"}`}>
                      {FLOW_ICON[s]}
                    </span>
                    <span className={`text-[11px] font-bold ${done ? "text-ink" : "text-stone-400"}`}>{STATUS_LABEL[s]}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="card p-4 text-center font-bold text-rose-700">الأوردر ده اتلغى</div>
          )}

          <div className="card divide-y divide-stone-100">
            <div className="flex justify-between p-4 text-sm">
              <span className="text-stone-500">📅 يوم التسليم</span>
              <span className="font-bold">{formatDate(order.delivery_date)}</span>
            </div>
            {order.boxes.map((b, i) => (
              <div key={i} className="p-4">
                <div className="mb-2 font-black">
                  🍱 {b.childName} <span className="font-normal text-stone-500">· {b.childClass}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {b.items.map((it) => (
                    <span key={it.itemId} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold">
                      {it.emoji} {it.name}
                    </span>
                  ))}
                </div>
                {b.allergies && <div className="mt-2 text-xs font-bold text-rose-600">⚠️ حساسية: {b.allergies}</div>}
              </div>
            ))}
            <div className="flex justify-between p-4">
              <span className="font-bold">الإجمالي</span>
              <span className="font-black text-brand-600">{order.total} جنيه</span>
            </div>
          </div>

          {order.canModify ? (
            <div className="space-y-3">
              <p className="text-center text-sm text-stone-500">تقدر تعدل أو تلغي لحد {formatCutoff(settings.cutoff)} اليوم اللي قبل التسليم</p>
              <button className="btn-primary w-full" onClick={() => setEditing(true)}>
                ✏️ تعديل الأوردر
              </button>
              {!confirmCancel ? (
                <button className="btn-danger w-full" onClick={() => setConfirmCancel(true)}>
                  إلغاء الأوردر
                </button>
              ) : (
                <div className="card space-y-3 p-4 text-center ring-rose-200">
                  <div className="font-bold">متأكد إنك عايز تلغي الأوردر؟</div>
                  <p className="text-sm text-stone-500">هنتواصل معاك بخصوص استرجاع المبلغ.</p>
                  <div className="flex gap-2">
                    <button className="btn-danger flex-1" onClick={cancel} disabled={busy}>
                      أيوه، ألغي
                    </button>
                    <button className="btn-ghost flex-1" onClick={() => setConfirmCancel(false)}>
                      لأ
                    </button>
                  </div>
                </div>
              )}
              {error && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</div>}
            </div>
          ) : (
            order.status !== "cancelled" && order.status !== "delivered" && (
              <p className="text-center text-sm text-stone-500">معاد التعديل خلص، الأوردر بيتجهز 👩‍🍳</p>
            )
          )}

          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => { setOrder(null); setError(""); }}>
              أوردر تاني
            </button>
            <Link href="/order" className="btn-ghost flex-1">
              اطلب جديد
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
