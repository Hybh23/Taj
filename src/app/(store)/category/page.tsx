import { texts } from "@/texts";
import { Suspense } from "react";
import { CategoryView } from "@/components/store/views/CategoryView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.category };

export default function CategoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CategoryView />
    </Suspense>
  );
}
