import SiteHeader from "@/components/SiteHeader";
import OrderWizard from "@/components/OrderWizard";
import { getOrderingData } from "@/lib/public";

export default async function OrderPage() {
  const { settings, menu, dates } = await getOrderingData();
  return (
    <main>
      <SiteHeader brand={settings.brandName} school={settings.schoolName} />
      <OrderWizard settings={settings} menu={menu} dates={dates} />
    </main>
  );
}
