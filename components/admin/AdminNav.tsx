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
  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    location.href = "/admin/login";
  };
  return (
    <>
      <div className="no-print sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
        {weakPassword && (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-bold text-amber-900">
            ⚠️ باسورد الأدمن الافتراضي شغال. حط ADMIN_PASSWORD في إعدادات السيرفر قبل ما تنشر الموقع.
          </div>
        )}
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
          <Link href="/" className="me-2 flex items-center gap-2 font-black" target="_blank">
            <span className="grid size-8 place-items-center rounded-xl bg-brand-500">🍱</span>
            {brand}
          </Link>
          {/* Desktop tabs */}
          <nav className="hidden flex-1 gap-1 sm:flex">
            {TABS.map((t) => {
              const on = path.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold ${on ? "bg-ink text-white" : "text-stone-600 hover:bg-stone-100"}`}>
                  <span>{t.icon}</span>
                  {t.label}
                </Link>
              );
            })}
          </nav>
          <span className="flex-1 sm:hidden" />
          <button className="shrink-0 rounded-xl px-3 py-2 text-sm font-bold text-stone-500 hover:bg-stone-100" onClick={logout}>
            خروج
          </button>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        {TABS.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} className="flex flex-col items-center gap-0.5 py-2">
              <span className={`grid h-8 w-12 place-items-center rounded-full text-lg transition ${on ? "bg-brand-100" : "grayscale-[.4]"}`}>{t.icon}</span>
              <span className={`text-[11px] font-bold ${on ? "text-brand-700" : "text-stone-500"}`}>{t.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
