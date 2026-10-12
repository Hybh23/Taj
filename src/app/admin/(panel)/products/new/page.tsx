import { texts } from "@/texts";
import { NewProductView } from "@/components/admin/views/NewProductView";

export const metadata = { title: texts.pageTitles.adminNewProduct };

export default function Page() {
  return <NewProductView />;
}
