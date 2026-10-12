import { texts } from "@/texts";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/admin/views/OrderDetailView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.adminOrder };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <OrderDetailView />
    </Suspense>
  );
}
