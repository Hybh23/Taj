import { texts } from "@/texts";
import { Suspense } from "react";
import { EditProductView } from "@/components/admin/views/EditProductView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.adminEditProduct };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <EditProductView />
    </Suspense>
  );
}
