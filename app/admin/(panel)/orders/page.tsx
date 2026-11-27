import DateNav from "@/components/admin/DateNav";
import AdminOrders from "@/components/admin/AdminOrders";
import { defaultAdminDate } from "@/lib/adminDate";
import { listOrders } from "@/lib/orders";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ date?: string; q?: string }> }) {
  const sp = await searchParams;
  const search = sp.q?.trim();
  const { date, today } = await defaultAdminDate(sp.date);
  const orders = await listOrders(search ? { search } : { date });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">📋 الأوردرات</h1>
        <form className="flex gap-2">
          <input name="q" defaultValue={search} placeholder="بحث: موبايل / رقم أوردر / اسم طفل" className="input w-72 py-2 text-sm" />
          {search && <a href="/admin/orders" className="btn-ghost py-2 text-sm">مسح</a>}
        </form>
      </div>
      {!search && <DateNav date={date} today={today} />}
      {search && <div className="text-sm text-stone-500">نتايج البحث عن "{search}" في كل الأيام</div>}
      <AdminOrders orders={orders} date={search ? null : date} />
    </div>
  );
}
