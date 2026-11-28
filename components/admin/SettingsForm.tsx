"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/time";

const DAYS = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];

export default function SettingsForm({ initial, holidays }: { initial: Record<string, string>; holidays: { day: string; note: string }[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [hDay, setHDay] = useState("");
  const [hNote, setHNote] = useState("");
  const closed = (s.closed_weekdays || "").split(",").filter(Boolean).map(Number);
  const set = (k: string, v: string) => setS((x) => ({ ...x, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    setBusy(false);
    setMsg(res.ok ? "✓ اتحفظ" : (await res.json()).error || "حصلت مشكلة");
    if (res.ok) start(() => router.refresh());
  }

  async function addHoliday() {
    if (!hDay) return;
    await fetch("/api/admin/holidays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: hDay, note: hNote }) });
    setHDay("");
    setHNote("");
    start(() => router.refresh());
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <form onSubmit={save} className="space-y-4">
        <h1 className="text-2xl font-black">⚙️ الإعدادات</h1>

        <Section title="🏷️ الأساسي">
          <Field label="اسم البراند"><input className="input" value={s.brand_name} onChange={(e) => set("brand_name", e.target.value)} /></Field>
          <Field label="اسم المدرسة"><input className="input" value={s.school_name} onChange={(e) => set("school_name", e.target.value)} /></Field>
          <Field label="سعر البوكس (جنيه)"><input type="number" min={1} className="input" value={s.price} onChange={(e) => set("price", e.target.value)} /></Field>
        </Section>

        <Section title="💳 Instapay">
          <Field label="عنوان الدفع / الرقم" hint="مثال: lunchbox@instapay أو رقم الموبايل">
            <input className="input" dir="ltr" value={s.instapay_handle} onChange={(e) => set("instapay_handle", e.target.value)} />
          </Field>
          <Field label="لينك الدفع (اختياري)" hint="لينك Instapay المباشر لو عندك">
            <input className="input" dir="ltr" value={s.instapay_link} onChange={(e) => set("instapay_link", e.target.value)} placeholder="https://ipn.eg/..." />
          </Field>
          <Field label="رقم واتساب البيزنس (اختياري)" hint="ولي الأمر يبعتلك ملخص الأوردر عليه">
            <input className="input" dir="ltr" value={s.business_whatsapp} onChange={(e) => set("business_whatsapp", e.target.value)} placeholder="01XXXXXXXXX" />
          </Field>
        </Section>

        <Section title="⏰ المواعيد">
          <Field label="آخر ميعاد للطلب (اليوم اللي قبل التسليم)">
            <input type="time" className="input" value={s.cutoff} onChange={(e) => set("cutoff", e.target.value)} />
          </Field>
          <Field label="أيام مفيش فيها تسليم">
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d, i) => {
                const on = closed.includes(i);
                return (
                  <button
                    type="button"
                    key={i}
                    onClick={() => set("closed_weekdays", (on ? closed.filter((x) => x !== i) : [...closed, i]).sort().join(","))}
                    className={`rounded-xl px-3 py-1.5 text-sm font-bold ring-1 ${on ? "bg-rose-100 text-rose-700 ring-rose-300" : "bg-white ring-black/10"}`}
                  >
                    {on ? "✕ " : ""}{d}
                  </button>
                );
              })}
            </div>
          </Field>
        </Section>

        <Section title="🏫 الفصول">
          <Field label="قائمة الفصول (فصل في كل سطر)" hint="لو سبتها فاضية ولي الأمر هيكتب الفصل بإيده. القائمة بتخلي الليبلز مترتبة صح.">
            <textarea className="input min-h-32" value={s.classes} onChange={(e) => set("classes", e.target.value)} placeholder={"KG1 - A\nKG1 - B\nKG2 - A"} />
          </Field>
        </Section>

        <div className="sticky bottom-24 flex sm:bottom-3 items-center gap-3">
          <button className="btn-primary flex-1" disabled={busy}>حفظ الإعدادات</button>
          {msg && <span className="rounded-xl bg-white px-3 py-2 text-sm font-bold shadow">{msg}</span>}
        </div>
      </form>

      <div className="space-y-4 lg:pt-12">
        <Section title="📅 الإجازات">
          <p className="text-xs text-stone-500">الأيام دي هتتقفل ومحدش هيقدر يطلب فيها.</p>
          <div className="flex gap-2">
            <input type="date" className="input py-2" value={hDay} onChange={(e) => setHDay(e.target.value)} />
          </div>
          <input className="input py-2" placeholder="السبب (اختياري)" value={hNote} onChange={(e) => setHNote(e.target.value)} />
          <button type="button" className="btn-ghost w-full py-2" onClick={addHoliday} disabled={!hDay}>➕ أضف إجازة</button>
          <ul className="divide-y divide-stone-100">
            {holidays.map((h) => (
              <li key={h.day} className="flex items-center justify-between py-2 text-sm">
                <span><b>{formatDate(h.day)}</b> {h.note && <span className="text-stone-500">· {h.note}</span>}</span>
                <button
                  className="text-rose-600"
                  onClick={async () => {
                    await fetch(`/api/admin/holidays?day=${h.day}`, { method: "DELETE" });
                    start(() => router.refresh());
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
            {holidays.length === 0 && <li className="py-2 text-sm text-stone-400">مفيش إجازات</li>}
          </ul>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card space-y-3 p-4">
      <h2 className="font-black">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </div>
  );
}
