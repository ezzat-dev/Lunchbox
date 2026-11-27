import Link from "next/link";

export default function SiteHeader({ brand, school }: { brand: string; school?: string }) {
  return (
    <header className="mx-auto flex max-w-2xl items-center justify-between px-4 pt-4">
      <Link href="/" className="flex items-center gap-2">
        <span className="grid size-10 place-items-center rounded-2xl bg-brand-500 text-xl shadow-md shadow-brand-500/30">🍱</span>
        <span>
          <span className="block font-black leading-none">{brand}</span>
          {school && <span className="block text-xs text-stone-500">{school}</span>}
        </span>
      </Link>
      <Link href="/track" className="rounded-xl px-3 py-2 text-sm font-bold text-stone-600 hover:bg-white">
        تابع أوردرك
      </Link>
    </header>
  );
}
