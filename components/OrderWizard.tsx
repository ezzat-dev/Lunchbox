"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Box, BoxItem, Category, Settings } from "@/lib/types";
import { itemImage } from "@/lib/types";
import { formatCutoff, formatShort, formatWeekday, formatDate } from "@/lib/time";
import { normalizePhone } from "@/lib/phone";
import { resizeImage } from "@/lib/resize";
import { orderSummaryText, whatsappLink } from "@/lib/summary";

type DraftBox = { childName: string; childClass: string; allergies: string; picks: Record<string, number[]> };
type Props = {
  settings: Settings;
  menu: Category[];
  dates: string[];
  /** Edit mode: modify an existing (paid) order. */
  edit?: { id: number; phone: string; date: string; boxes: Box[]; onSaved: (o: any) => void; onCancel: () => void };
};

const STORAGE_KEY = "lb_last_order";
const STEPS = [
  { key: "phone", icon: "📱", label: "الموبايل" },
  { key: "kids", icon: "👧", label: "الطفل" },
  { key: "date", icon: "📅", label: "اليوم" },
  { key: "build", icon: "🍱", label: "البوكس" },
  { key: "pay", icon: "💳", label: "الدفع" },
] as const;
type StepKey = (typeof STEPS)[number]["key"];

const emptyBox = (): DraftBox => ({ childName: "", childClass: "", allergies: "", picks: {} });
const fromBox = (b: Box): DraftBox => ({
  childName: b.childName,
  childClass: b.childClass,
  allergies: b.allergies,
  picks: b.items.reduce<Record<string, number[]>>((acc, i) => {
    (acc[i.categoryId] ||= []).push(i.itemId);
    return acc;
  }, {}),
});

/** Drop picks that are no longer on the menu (removed/hidden items, changed limits). */
function cleanPicks(menu: Category[], picks: Record<string, number[]>) {
  const out: Record<string, number[]> = {};
  for (const c of menu) {
    const ids = new Set(c.items.map((i) => i.id));
    out[c.id] = (picks[c.id] || []).filter((id) => ids.has(id)).slice(0, c.max_select);
  }
  return out;
}

function loadSaved(): { phone: string; boxes: DraftBox[] } | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return v && v.phone && Array.isArray(v.boxes) ? v : null;
  } catch {
    return null;
  }
}

export default function OrderWizard({ settings, menu, dates, edit }: Props) {
  const steps = edit ? STEPS.filter((s) => s.key !== "phone" && s.key !== "pay") : STEPS;
  const [step, setStep] = useState<StepKey>(edit ? "kids" : "phone");
  const [phone, setPhone] = useState(edit?.phone ?? "");
  const [boxes, setBoxes] = useState<DraftBox[]>(() =>
    edit ? edit.boxes.map(fromBox).map((b) => ({ ...b, picks: cleanPicks(menu, b.picks) })) : [emptyBox()]
  );
  const [date, setDate] = useState(edit?.date ?? "");
  const [active, setActive] = useState(0);
  const [shot, setShot] = useState<File | null>(null);
  const [shotUrl, setShotUrl] = useState<string>("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: number; boxes: Box[]; date: string } | null>(null);
  const [saved, setSaved] = useState<ReturnType<typeof loadSaved>>(null);
  const [copied, setCopied] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const dateOptions = useMemo(() => (edit && !dates.includes(edit.date) ? [edit.date, ...dates] : dates), [dates, edit]);

  useEffect(() => {
    if (edit) return;
    const s = loadSaved();
    setSaved(s);
    if (s) setPhone(s.phone);
  }, [edit]);

  const stepIndex = steps.findIndex((s) => s.key === step);
  const go = (k: StepKey) => {
    setError("");
    setStep(k);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateBox = (i: number, patch: Partial<DraftBox>) =>
    setBoxes((bs) => bs.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  const boxMissing = (b: DraftBox) =>
    menu.filter((c) => (b.picks[c.id]?.length ?? 0) < Math.min(c.min_select, c.items.length));
  const boxComplete = (b: DraftBox) => boxMissing(b).length === 0;

  const toBoxItems = (b: DraftBox): BoxItem[] =>
    menu.flatMap((c) =>
      (b.picks[c.id] || [])
        .map((id) => c.items.find((i) => i.id === id))
        .filter(Boolean)
        .map((i) => ({ categoryId: c.id, category: c.name, emoji: c.emoji, itemId: i!.id, name: i!.name }))
    );

  const total = settings.price * boxes.length;

  // ---- step validation ----
  function next() {
    setError("");
    if (step === "phone") {
      const p = normalizePhone(phone);
      if (!p) return setError("اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)");
      setPhone(p);
      return go("kids");
    }
    if (step === "kids") {
      const bad = boxes.findIndex((b) => b.childName.trim().length < 2 || !b.childClass.trim());
      if (bad >= 0) return setError(`كمل بيانات ${boxes.length > 1 ? `الطفل رقم ${bad + 1}` : "الطفل"}`);
      return go("date");
    }
    if (step === "date") {
      if (!date || !dateOptions.includes(date)) return setError("اختار يوم التسليم");
      setActive(0);
      return go("build");
    }
    if (step === "build") {
      if (!boxComplete(boxes[active])) {
        const m = boxMissing(boxes[active])[0];
        return setError(`اختار ${m.min_select} من ${m.name}`);
      }
      const nextIncomplete = boxes.findIndex((b) => !boxComplete(b));
      if (nextIncomplete >= 0) {
        setActive(nextIncomplete);
        topRef.current?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (edit) return saveEdit();
      return go("pay");
    }
    if (step === "pay") return submit();
  }

  function back() {
    if (stepIndex > 0) go(steps[stepIndex - 1].key);
    else if (edit) edit.onCancel();
  }

  const payloadBoxes = () =>
    boxes.map((b) => ({ childName: b.childName, childClass: b.childClass, allergies: b.allergies, picks: b.picks }));

  async function submit() {
    if (!shot) return setError("ارفع صورة تحويل Instapay");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("payload", JSON.stringify({ phone, date, boxes: payloadBoxes() }));
      fd.append("screenshot", shot);
      const res = await fetch("/api/orders", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصلت مشكلة");
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ phone, boxes }));
      } catch {}
      setDone({ id: data.id, date, boxes: boxes.map((b) => ({ ...b, items: toBoxItems(b) })) });
      topRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit() {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${edit!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: edit!.phone, date, boxes: payloadBoxes() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصلت مشكلة");
      edit!.onSaved(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function repeatLast() {
    if (!saved) return;
    setBoxes(saved.boxes.map((b) => ({ ...b, picks: cleanPicks(menu, b.picks || {}) })));
    setPhone(saved.phone);
    go("date");
  }

  async function pickShot(f: File | undefined) {
    if (!f) return;
    const small = await resizeImage(f, 1400, 0.85);
    setShot(small);
    if (shotUrl) URL.revokeObjectURL(shotUrl);
    setShotUrl(URL.createObjectURL(small));
  }

  // ---------------- DONE ----------------
  if (done) {
    const text = orderSummaryText({ id: done.id, brand: settings.brandName, date: done.date, boxes: done.boxes, total });
    return (
      <div ref={topRef} className="mx-auto max-w-lg px-4 py-10 text-center">
        <div className="mx-auto mb-5 grid size-24 place-items-center rounded-full bg-emerald-100 text-5xl">✅</div>
        <h1 className="text-2xl font-black">الأوردر وصلنا!</h1>
        <p className="mt-2 text-stone-600">هنراجع التحويل ونأكد الأوردر.</p>
        <p className="mt-1 text-stone-600">🏫 البوكس هيبقى في <b>ريسيبشن المدرسة</b> باسم الطفل يوم التسليم.</p>
        <div className="card mt-6 p-5">
          <div className="text-sm text-stone-500">رقم الأوردر</div>
          <div className="text-5xl font-black tracking-wider text-brand-600" dir="ltr">
            #{done.id}
          </div>
          <div className="mt-3 font-bold">📅 {formatDate(done.date)}</div>
          <div className="mt-1 text-sm text-stone-500">
            {done.boxes.length} بوكس · {total} جنيه
          </div>
        </div>
        <p className="mt-4 text-sm text-stone-500">احتفظ برقم الأوردر عشان تتابعه أو تعدله لحد {formatCutoff(settings.cutoff)} اليوم اللي قبله.</p>
        <div className="mt-6 grid gap-3">
          {settings.businessWhatsapp && (
            <a className="btn bg-[#25D366] text-white" href={whatsappLink(text, settings.businessWhatsapp)} target="_blank" rel="noreferrer">
              ابعتلنا الأوردر على واتساب
            </a>
          )}
          <Link className="btn-ghost" href={`/track?id=${done.id}&phone=${phone}`}>
            تابع الأوردر
          </Link>
          <Link className="btn-ghost" href="/">
            الرئيسية
          </Link>
        </div>
      </div>
    );
  }

  // ---------------- WIZARD ----------------
  return (
    <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-4 px-4 pb-40 pt-4">
      {/* Progress */}
      <ol className="mb-6 flex items-center justify-between gap-1">
        {steps.map((s, i) => {
          const state = i < stepIndex ? "done" : i === stepIndex ? "now" : "todo";
          return (
            <li key={s.key} className="flex flex-1 flex-col items-center gap-1">
              <button
                type="button"
                disabled={state === "todo"}
                onClick={() => go(s.key)}
                className={`grid size-11 place-items-center rounded-2xl text-xl transition ${
                  state === "now"
                    ? "bg-brand-500 shadow-lg shadow-brand-500/30 ring-4 ring-brand-200"
                    : state === "done"
                      ? "bg-brand-100"
                      : "bg-stone-100 grayscale opacity-60"
                }`}
              >
                {state === "done" ? "✓" : s.icon}
              </button>
              <span className={`text-[11px] font-bold ${state === "now" ? "text-brand-700" : "text-stone-400"}`}>{s.label}</span>
            </li>
          );
        })}
      </ol>

      {/* ① PHONE */}
      {step === "phone" && (
        <section className="space-y-5">
          <Header title="رقم موبايلك إيه؟" sub="هنستخدمه نتواصل معاك بخصوص الأوردر. مفيش تسجيل ولا باسورد." />
          <div className="card p-5">
            <label className="label" htmlFor="phone">رقم الموبايل</label>
            <input
              id="phone"
              className="input text-center text-2xl font-bold tracking-widest"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01X XXXX XXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && next()}
            />
          </div>
          {saved && (
            <button type="button" onClick={repeatLast} className="card flex w-full items-center gap-4 p-4 text-start hover:ring-brand-300">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-2xl">🔁</span>
              <span className="flex-1">
                <span className="block font-black">كرر آخر أوردر</span>
                <span className="block text-sm text-stone-500">
                  {saved.boxes.map((b) => b.childName).join("، ")} · نفس الاختيارات، تختار اليوم بس
                </span>
              </span>
              <span className="text-brand-500">←</span>
            </button>
          )}
        </section>
      )}

      {/* ② KIDS */}
      {step === "kids" && (
        <section className="space-y-4">
          <Header title="البوكس لمين؟" sub={edit ? "تقدر تعدل بيانات الطفل" : "لو عندك أكتر من طفل ضيف بوكس لكل واحد"} />
          {boxes.map((b, i) => (
            <div key={i} className="card space-y-4 p-5">
              <div className="flex items-center justify-between">
                <span className="font-black">👧 {boxes.length > 1 ? `الطفل ${i + 1}` : "بيانات الطفل"}</span>
                {!edit && boxes.length > 1 && (
                  <button type="button" className="text-sm font-bold text-rose-600" onClick={() => setBoxes((bs) => bs.filter((_, j) => j !== i))}>
                    حذف
                  </button>
                )}
              </div>
              <div>
                <label className="label">اسم الطفل</label>
                <input className="input" value={b.childName} onChange={(e) => updateBox(i, { childName: e.target.value })} placeholder="الاسم بالكامل" />
              </div>
              <div>
                <label className="label">الفصل</label>
                {settings.classes.length ? (
                  <select className="input" value={b.childClass} onChange={(e) => updateBox(i, { childClass: e.target.value })}>
                    <option value="">اختار الفصل</option>
                    {settings.classes.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input className="input" value={b.childClass} onChange={(e) => updateBox(i, { childClass: e.target.value })} placeholder="مثال: KG2 - A" />
                )}
              </div>
              <div>
                <label className="label">
                  حساسية من أكل؟ <span className="font-normal text-stone-400">(اختياري)</span>
                </label>
                <input className="input" value={b.allergies} onChange={(e) => updateBox(i, { allergies: e.target.value })} placeholder="مثال: فول سوداني، لاكتوز" />
              </div>
            </div>
          ))}
          {!edit && boxes.length < 6 && (
            <button type="button" className="btn-ghost w-full border-2 border-dashed border-brand-200 !ring-0" onClick={() => setBoxes((bs) => [...bs, emptyBox()])}>
              ➕ ضيف بوكس لطفل تاني <span className="text-stone-400">(+{settings.price} جنيه)</span>
            </button>
          )}
        </section>
      )}

      {/* ③ DATE */}
      {step === "date" && (
        <section className="space-y-4">
          <Header title="يوم التسليم" sub={`الطلب لحد ${formatCutoff(settings.cutoff)} لليوم اللي بعده`} />
          {dateOptions.length === 0 ? (
            <div className="card p-6 text-center text-stone-500">مفيش أيام متاحة دلوقتي 🙏</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {dateOptions.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDate(d)}
                  className={`card relative p-4 text-center transition ${date === d ? "!bg-brand-500 text-white !ring-brand-500" : "hover:ring-brand-300"}`}
                >
                  {i === 0 && !edit && (
                    <span className={`chip absolute -top-2 start-3 ${date === d ? "bg-white text-brand-600 ring-white" : "bg-brand-100 text-brand-700 ring-brand-200"}`}>
                      أقرب يوم
                    </span>
                  )}
                  <div className="text-lg font-black">{formatWeekday(d)}</div>
                  <div className={`text-sm ${date === d ? "text-white/80" : "text-stone-500"}`}>{formatShort(d)}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ④ BUILD */}
      {step === "build" && (
        <section className="space-y-5">
          <Header title="كوّن البوكس" sub={`السعر ثابت ${settings.price} جنيه مهما اخترت`} />
          {boxes.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {boxes.map((b, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActive(i)}
                  className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2 font-bold ring-1 ${
                    active === i ? "bg-ink text-white ring-ink" : "bg-white ring-black/10"
                  }`}
                >
                  {boxComplete(b) ? "✅" : "🍱"} {b.childName || `طفل ${i + 1}`}
                </button>
              ))}
            </div>
          )}
          {menu.map((c) => (
            <CategoryPicker
              key={`${active}-${c.id}`}
              category={c}
              value={boxes[active].picks[c.id] || []}
              onChange={(ids) => updateBox(active, { picks: { ...boxes[active].picks, [c.id]: ids } })}
            />
          ))}
        </section>
      )}

      {/* ⑤ PAY */}
      {step === "pay" && (
        <section className="space-y-4">
          <Header title="راجع وادفع" sub="حوّل المبلغ على Instapay وارفع صورة التحويل" />
          <div className="card divide-y divide-stone-100">
            <div className="flex items-center justify-between p-4 text-sm">
              <span className="text-stone-500">📅 يوم التسليم</span>
              <span className="font-bold">{formatDate(date)}</span>
            </div>
            <div className="flex items-center justify-between p-4 text-sm">
              <span className="text-stone-500">📱 الموبايل</span>
              <span className="font-bold" dir="ltr">{phone}</span>
            </div>
            {boxes.map((b, i) => (
              <div key={i} className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-black">
                    🍱 {b.childName} <span className="font-normal text-stone-500">· {b.childClass}</span>
                  </span>
                  <button type="button" className="text-sm font-bold text-brand-600" onClick={() => { setActive(i); go("build"); }}>
                    تعديل
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {toBoxItems(b).map((it) => (
                    <span key={it.itemId} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold">
                      {it.emoji} {it.name}
                    </span>
                  ))}
                </div>
                {b.allergies && <div className="mt-2 text-xs font-bold text-rose-600">⚠️ حساسية: {b.allergies}</div>}
              </div>
            ))}
            <div className="flex items-center justify-between p-4">
              <span className="font-bold">الإجمالي</span>
              <span className="text-2xl font-black text-brand-600">{total} جنيه</span>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="bg-gradient-to-l from-[#5b1f8f] to-[#7b2fb5] p-5 text-white">
              <div className="text-sm opacity-80">حوّل على Instapay</div>
              <div className="mt-1 text-3xl font-black">{total} جنيه</div>
              {settings.instapayHandle ? (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-white/15 p-3">
                  <span className="truncate font-bold" dir="ltr">{settings.instapayHandle}</span>
                  <button
                    type="button"
                    className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-sm font-bold text-[#5b1f8f]"
                    onClick={() => {
                      navigator.clipboard?.writeText(settings.instapayHandle);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? "اتنسخ ✓" : "نسخ"}
                  </button>
                </div>
              ) : (
                <div className="mt-3 rounded-2xl bg-white/15 p-3 text-sm">بيانات التحويل هتتضاف قريب</div>
              )}
              {settings.instapayLink && (
                <a href={settings.instapayLink} target="_blank" rel="noreferrer" className="btn mt-3 w-full bg-white text-[#5b1f8f]">
                  افتح Instapay
                </a>
              )}
            </div>
            <div className="p-5">
              <label className="label">صورة التحويل (Screenshot)</label>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-200 p-4 text-center hover:border-brand-300 hover:bg-brand-50">
                {shotUrl ? (
                  <>
                    <img src={shotUrl} alt="" className="max-h-56 rounded-xl" />
                    <span className="text-sm font-bold text-brand-600">تغيير الصورة</span>
                  </>
                ) : (
                  <>
                    <span className="text-3xl">📸</span>
                    <span className="font-bold">اضغط لرفع الصورة</span>
                    <span className="text-xs text-stone-400">بعد ما تحول خد screenshot وارفعها هنا</span>
                  </>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => pickShot(e.target.files?.[0])} />
              </label>
            </div>
          </div>
        </section>
      )}

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-2xl px-4 py-3">
          {error && <div className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</div>}
          <div className="flex items-center gap-3">
            {(stepIndex > 0 || edit) && (
              <button type="button" className="btn-ghost px-4" onClick={back}>
                →
              </button>
            )}
            <button type="button" className="btn-primary flex-1 text-lg" onClick={next} disabled={busy}>
              {busy
                ? "ثانية واحدة..."
                : step === "pay"
                  ? `أكد الأوردر · ${total} ج`
                  : step === "build" && boxes.some((b, i) => i !== active && !boxComplete(b)) && boxComplete(boxes[active])
                    ? "البوكس اللي بعده"
                    : step === "build" && edit
                      ? "احفظ التعديل"
                      : "التالي"}
            </button>
          </div>
          {step === "build" && (
            <BuildProgress menu={menu} box={boxes[active]} />
          )}
        </div>
      </div>
    </div>
  );
}

function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-black">{title}</h1>
      {sub && <p className="mt-1 text-stone-500">{sub}</p>}
    </div>
  );
}

function BuildProgress({ menu, box }: { menu: Category[]; box: DraftBox }) {
  return (
    <div className="mt-2 flex justify-center gap-1.5">
      {menu.map((c) => {
        const ok = (box.picks[c.id]?.length ?? 0) >= Math.min(c.min_select, c.items.length);
        return (
          <span key={c.id} className={`rounded-full px-2 py-0.5 text-sm transition ${ok ? "bg-emerald-100" : "bg-stone-100 opacity-50 grayscale"}`}>
            {c.emoji}
          </span>
        );
      })}
    </div>
  );
}

function CategoryPicker({ category: c, value, onChange }: { category: Category; value: number[]; onChange: (ids: number[]) => void }) {
  const need = c.min_select === c.max_select ? `اختار ${c.max_select}` : c.min_select === 0 ? `لحد ${c.max_select} (اختياري)` : `من ${c.min_select} لـ ${c.max_select}`;
  const full = value.length >= c.max_select;
  const ok = value.length >= Math.min(c.min_select, c.items.length);
  const toggle = (id: number) => {
    if (value.includes(id)) return onChange(value.filter((x) => x !== id));
    if (c.max_select === 1) return onChange([id]);
    if (full) return;
    onChange([...value, id]);
  };
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-black">
          <span className="me-1">{c.emoji}</span> {c.name}
        </h2>
        <span className={`chip ${ok ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-stone-50 text-stone-600 ring-stone-200"}`}>
          {ok ? "✓ " : ""}
          {need} · {value.length}/{c.max_select}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {c.items.map((it) => {
          const on = value.includes(it.id);
          const dim = !on && full && c.max_select > 1;
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => toggle(it.id)}
              className={`relative overflow-hidden rounded-2xl text-start ring-2 transition ${
                on ? "bg-brand-50 ring-brand-500" : "bg-white ring-black/5 hover:ring-brand-200"
              } ${dim ? "opacity-40" : ""}`}
            >
              <div className="aspect-square w-full bg-stone-50 sm:aspect-[4/3]">
                {itemImage(it) ? (
                  <img src={itemImage(it)} alt="" className="size-full object-cover" loading="lazy" />
                ) : (
                  <div className="grid size-full place-items-center text-3xl sm:text-4xl">{c.emoji}</div>
                )}
              </div>
              <div className="p-2">
                <div className="text-[13px] font-bold leading-tight sm:text-sm">{it.name}</div>
                {it.description && <div className="mt-0.5 line-clamp-2 text-xs text-stone-500">{it.description}</div>}
              </div>
              {on && <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-brand-500 text-sm font-black text-white shadow">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
