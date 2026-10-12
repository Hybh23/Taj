import { texts } from "@/texts";
import { Suspense } from "react";
import { ProductsView } from "@/components/admin/views/ProductsView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.adminProducts };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductsView />
    </Suspense>
  );
}
