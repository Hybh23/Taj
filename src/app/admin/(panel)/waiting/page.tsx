import { texts } from "@/texts";
import { WaitingView } from "@/components/admin/views/WaitingView";

export const metadata = { title: texts.pageTitles.adminWaiting };

export default function WaitingPage() {
  return <WaitingView />;
}
