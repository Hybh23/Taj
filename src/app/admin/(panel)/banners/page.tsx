import { texts } from "@/texts";
import { BannersAdminView } from "@/components/admin/views/BannersAdminView";

export const metadata = { title: texts.pageTitles.adminBanners };

export default function Page() {
  return <BannersAdminView />;
}
