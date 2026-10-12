import { texts } from "@/texts";
import { CategoriesView } from "@/components/store/views/CategoriesView";

export const metadata = { title: texts.pageTitles.categories };

export default function CategoriesPage() {
  return <CategoriesView />;
}
