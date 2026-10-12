import { texts } from "@/texts";
import { CitiesAdminView } from "@/components/admin/views/CitiesAdminView";

export const metadata = { title: texts.pageTitles.adminCities };

export default function Page() {
  return <CitiesAdminView />;
}
