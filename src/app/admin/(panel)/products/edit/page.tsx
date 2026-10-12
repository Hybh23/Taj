import { Suspense } from "react";
import { EditProductView } from "@/components/admin/views/EditProductView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "تعديل منتج" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <EditProductView />
    </Suspense>
  );
}
