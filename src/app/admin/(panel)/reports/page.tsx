import { texts } from "@/texts";
import { Suspense } from "react";
import { ReportsView } from "@/components/admin/views/ReportsView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.adminReports };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ReportsView />
    </Suspense>
  );
}
