import { texts } from "@/texts";
import { DashboardView } from "@/components/admin/views/DashboardView";

export const metadata = { title: texts.pageTitles.adminDashboard };

export default function Page() {
  return <DashboardView />;
}
