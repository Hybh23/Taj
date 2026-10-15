import { texts } from "@/texts";
import { OffersView } from "@/components/store/views/OffersView";

export const metadata = { title: texts.pageTitles.offers };

export default function OffersPage() {
  return <OffersView />;
}
