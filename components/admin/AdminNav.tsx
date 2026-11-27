"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/orders", icon: "📋", label: "الأوردرات" },
  { href: "/admin/kitchen", icon: "🍳", label: "المطبخ" },
  { href: "/admin/labels", icon: "🏷️", label: "الليبلز" },
  { href: "/admin/menu", icon: "📦", label: "المنيو" },
  { href: "/admin/settings", icon: "⚙️", label: "الإعدادات" },
];

export default function AdminNav({ brand, weakPassword }: { brand: string; weakPassword: boolean }) {
  const path = usePathname();
  return (
    <div className="no-print sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
      {weakPassword && (
        <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-bold text-amber-900">
          ⚠️ باسورد الأدمن الافتراضي شغال. حط ADMIN_PASSWORD في إعدادات السيرفر قبل ما تنشر الموقع.
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
        <Link href="/" className="me-2 hidden items-center gap-2 font-black sm:flex" target="_blank">
          <span className="grid size-8 place-items-center rounded-xl bg-brand-500">🍱</span>
          {brand}
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const on = path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold ${on ? "bg-ink text-white" : "text-stone-600 hover:bg-stone-100"}`}
              >
                <span>{t.icon}</span>
                {t.label}
              </Link>
            );
          })}
        </nav>
        <button
          className="shrink-0 rounded-xl px-3 py-2 text-sm font-bold text-stone-500 hover:bg-stone-100"
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            location.href = "/admin/login";
          }}
        >
          خروج
        </button>
      </div>
    </div>
  );
}
