import SettingsForm from "@/components/admin/SettingsForm";
import { getHolidays, getRawSettings } from "@/lib/settings";

export default async function SettingsPage() {
  const [settings, holidays] = await Promise.all([getRawSettings(), getHolidays()]);
  return <SettingsForm initial={settings} holidays={holidays} />;
}
