import { texts } from "@/texts";
import { CategoriesAdminView } from "@/components/admin/views/CategoriesAdminView";

export const metadata = { title: texts.pageTitles.adminCategories };

export default function Page() {
  return <CategoriesAdminView />;
}
