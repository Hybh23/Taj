import { texts } from "@/texts";
import { InventoryView } from "@/components/admin/views/InventoryView";

export const metadata = { title: texts.pageTitles.adminInventory };

export default function Page() {
  return <InventoryView />;
}
