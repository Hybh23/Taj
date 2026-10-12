import { texts } from "@/texts";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = { title: texts.pageTitles.adminLogin, robots: { index: false } };

export default function LoginPage() {
  return <LoginForm />;
}
