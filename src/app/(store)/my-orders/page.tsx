import { texts } from "@/texts";
import { MyOrdersView } from "@/components/store/views/MyOrdersView";

export const metadata = { title: texts.pageTitles.myOrders };

export default function MyOrdersPage() {
  return <MyOrdersView />;
}
