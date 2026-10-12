import { Suspense } from "react";
import { ProductView } from "@/components/store/views/ProductView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "المنتج" };

export default function ProductPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductView />
    </Suspense>
  );
}
