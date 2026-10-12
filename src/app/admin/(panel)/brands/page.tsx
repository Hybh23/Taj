import { texts } from "@/texts";
import { BrandsAdminView } from "@/components/admin/views/BrandsAdminView";

export const metadata = { title: texts.pageTitles.adminBrands };

export default function Page() {
  return <BrandsAdminView />;
}
