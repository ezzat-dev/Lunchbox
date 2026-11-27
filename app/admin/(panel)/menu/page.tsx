import MenuManager from "@/components/admin/MenuManager";
import { getMenu } from "@/lib/menu";

export default async function MenuPage() {
  return <MenuManager categories={await getMenu({ includeHidden: true })} />;
}
