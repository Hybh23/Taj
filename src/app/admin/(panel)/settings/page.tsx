import { texts } from "@/texts";
import { SettingsView } from "@/components/admin/views/SettingsView";

export const metadata = { title: texts.pageTitles.adminSettings };

export default function Page() {
  return <SettingsView />;
}
