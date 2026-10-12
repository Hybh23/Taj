import { Suspense } from "react";
import { ProductsView } from "@/components/admin/views/ProductsView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "المنتجات" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductsView />
    </Suspense>
  );
}
