import { Suspense } from "react";
import { OrderDetailView } from "@/components/admin/views/OrderDetailView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "طلب" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <OrderDetailView />
    </Suspense>
  );
}
