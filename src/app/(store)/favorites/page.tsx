import { texts } from "@/texts";
import { FavoritesView } from "@/components/store/views/FavoritesView";

export const metadata = { title: texts.pageTitles.favorites };

export default function FavoritesPage() {
  return <FavoritesView />;
}
