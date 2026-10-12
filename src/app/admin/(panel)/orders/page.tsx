import { Suspense } from "react";
import { OrdersView } from "@/components/admin/views/OrdersView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "الطلبات" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <OrdersView />
    </Suspense>
  );
}
