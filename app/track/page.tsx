import SiteHeader from "@/components/SiteHeader";
import TrackClient from "@/components/TrackClient";
import { getOrderingData } from "@/lib/public";

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ id?: string; phone?: string }> }) {
  const sp = await searchParams;
  const data = await getOrderingData();
  return (
    <main>
      <SiteHeader brand={data.settings.brandName} school={data.settings.schoolName} />
      <TrackClient {...data} initialId={sp.id || ""} initialPhone={sp.phone || ""} />
    </main>
  );
}
