import { texts } from "@/texts";
import { Suspense } from "react";
import { OrdersView } from "@/components/admin/views/OrdersView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.adminOrders };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <OrdersView />
    </Suspense>
  );
}
