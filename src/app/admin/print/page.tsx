import { texts } from "@/texts";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { PrintOrderView } from "@/components/admin/views/PrintOrderView";
import { Loading } from "@/components/DataState";

// برا لوحة التحكم العادية (بلا قائمة ولا هيدر) باش الورقة تطلع نظيفة في الطباعة
export const metadata = { title: texts.pageTitles.adminPrint, robots: { index: false } };

export default function PrintOrderPage() {
  return (
    <AdminGate>
      <Suspense fallback={<Loading />}>
        <PrintOrderView />
      </Suspense>
    </AdminGate>
  );
}
