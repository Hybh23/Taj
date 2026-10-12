import { texts } from "@/texts";
import { Suspense } from "react";
import { OrderView } from "@/components/store/views/OrderView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.order, robots: { index: false } };

export default function OrderPage() {
  return (
    <Suspense fallback={<Loading />}>
      <OrderView />
    </Suspense>
  );
}
