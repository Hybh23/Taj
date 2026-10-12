import { Suspense } from "react";
import { CategoryView } from "@/components/store/views/CategoryView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "القسم" };

export default function CategoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CategoryView />
    </Suspense>
  );
}
