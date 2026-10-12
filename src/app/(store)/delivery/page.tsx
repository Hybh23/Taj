import { texts } from "@/texts";
import { DeliveryView } from "@/components/store/views/DeliveryView";

export const metadata = { title: texts.pageTitles.delivery };

export default function DeliveryPage() {
  return <DeliveryView />;
}
