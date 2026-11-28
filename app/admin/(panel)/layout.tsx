import AdminNav from "@/components/admin/AdminNav";
import { getSettings } from "@/lib/settings";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const weak = !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 8;
  return (
    <div className="min-h-dvh bg-stone-50">
      <AdminNav brand={s.brandName} weakPassword={weak} />
      <div className="mx-auto max-w-6xl px-3 pb-28 pt-5 sm:pb-5">{children}</div>
    </div>
  );
}
