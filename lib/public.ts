import "server-only";
import { getMenu, orderableCategories } from "./menu";
import { getHolidays, getSettings } from "./settings";
import { availableDates } from "./time";

export async function getOrderingData() {
  const [settings, menu, holidays] = await Promise.all([getSettings(), getMenu(), getHolidays()]);
  const dates = availableDates({ cutoff: settings.cutoff, closedWeekdays: settings.closedWeekdays, holidays: holidays.map((h) => h.day) });
  return { settings, menu: orderableCategories(menu), dates };
}
