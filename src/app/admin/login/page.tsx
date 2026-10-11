import { Logo } from "@/components/Logo";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { login } from "../actions/login-actions";

export const metadata = { title: "دخول الإدارة", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-6 text-center">
          <Logo />
          <p className="mt-2 text-sm text-muted">لوحة التحكم</p>
        </div>
        <ActionForm action={login} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">البريد</label>
            <input id="email" name="email" type="email" className="input" dir="ltr" autoComplete="username" required />
          </div>
          <div>
            <label className="label" htmlFor="password">كلمة السر</label>
            <input id="password" name="password" type="password" className="input" dir="ltr" autoComplete="current-password" required />
          </div>
          <Submit className="btn-primary w-full" pendingText="جاري الدخول…">دخول</Submit>
        </ActionForm>
      </div>
    </div>
  );
}
