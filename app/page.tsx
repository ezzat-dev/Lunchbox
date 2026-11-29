import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { getOrderingData } from "@/lib/public";
import { formatCutoff, formatDate } from "@/lib/time";

export default async function Home() {
  const { settings, menu, dates } = await getOrderingData();
  const steps = [
    { icon: "👧", t: "بيانات الطفل", d: "الاسم والفصل" },
    { icon: "🍱", t: "كوّن البوكس", d: menu.map((c) => c.emoji).join(" ") },
    { icon: "💳", t: "ادفع Instapay", d: "وارفع صورة التحويل" },
    { icon: "🏫", t: "يستلمه من الريسيبشن", d: "في المدرسة، باسمه" },
  ];
  return (
    <main className="pb-16">
      <SiteHeader brand={settings.brandName} school={settings.schoolName} />

      <section className="mx-auto max-w-2xl px-4 pt-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-400 via-brand-500 to-brand-600 p-7 text-white shadow-xl shadow-brand-500/30">
          <div className="pointer-events-none absolute -bottom-6 -start-4 select-none text-[9rem] leading-none opacity-20">🥪</div>
          <div className="pointer-events-none absolute -top-4 end-6 select-none text-7xl opacity-25">🍎</div>
          <div className="relative">
            <span className="chip bg-white/20 text-white ring-white/30">🏫 {settings.schoolName}</span>
            <h1 className="mt-4 text-4xl font-black leading-tight">
              لانش بوكس صحي
              <br />
              يوصل لابنك في المدرسة
            </h1>
            <p className="mt-3 text-white/85">اختار اللي بيحبه، واحنا نجهزه ونسيبه باسمه في ريسيبشن المدرسة.</p>
            <div className="mt-6 flex items-end gap-2">
              <span className="text-5xl font-black">{settings.price}</span>
              <span className="pb-1.5 text-lg font-bold">جنيه للبوكس</span>
            </div>
            <Link href="/order" className="btn mt-6 w-full bg-white text-lg text-brand-600 shadow-lg hover:bg-brand-50 sm:w-auto">
              اطلب البوكس ←
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-black/5">
          <span className="text-2xl">⏰</span>
          <span>
            اطلب لحد <b>{formatCutoff(settings.cutoff)}</b> لليوم اللي بعده.
            {dates[0] && (
              <>
                {" "}أقرب يوم متاح: <b className="text-brand-600">{formatDate(dates[0])}</b>
              </>
            )}
          </span>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-2xl px-4">
        <h2 className="mb-4 text-xl font-black">إزاي بتطلب؟</h2>
        <ol className="grid grid-cols-2 gap-3">
          {steps.map((s, i) => (
            <li key={i} className="card p-4">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-xs font-black text-brand-700">{i + 1}</span>
                <span className="text-2xl">{s.icon}</span>
              </div>
              <div className="mt-2 font-black">{s.t}</div>
              <div className="text-sm text-stone-500">{s.d}</div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-10 max-w-2xl px-4">
        <h2 className="mb-4 text-xl font-black">في البوكس إيه؟</h2>
        <div className="card divide-y divide-stone-100">
          {menu.map((c) => (
            <div key={c.id} className="flex items-start gap-3 p-4">
              <span className="text-3xl">{c.emoji}</span>
              <div>
                <div className="font-black">
                  {c.name} <span className="text-sm font-semibold text-stone-400">· {c.max_select === 1 ? "اختيار واحد" : `${c.max_select} اختيارات`}</span>
                </div>
                <div className="text-sm text-stone-500">{c.items.map((i) => i.name).join(" · ")}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
