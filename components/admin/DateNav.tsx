"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { addDays, formatDate } from "@/lib/time";

export default function DateNav({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const href = (d: string) => {
    const p = new URLSearchParams(sp.toString());
    p.set("date", d);
    return `${path}?${p.toString()}`;
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link className="btn-ghost px-3 py-2" href={href(addDays(date, -1))}>→</Link>
      <label className="relative">
        <span className="btn-ghost min-w-48 py-2">📅 {formatDate(date)}</span>
        <input type="date" value={date} onChange={(e) => e.target.value && router.push(href(e.target.value))} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <Link className="btn-ghost px-3 py-2" href={href(addDays(date, 1))}>←</Link>
      {date !== today && <Link className="px-2 text-sm font-bold text-brand-600" href={href(today)}>النهارده</Link>}
      {date !== addDays(today, 1) && <Link className="px-2 text-sm font-bold text-brand-600" href={href(addDays(today, 1))}>بكره</Link>}
    </div>
  );
}
