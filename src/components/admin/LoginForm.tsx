"use client";

// دخول لوحة التحكم بحساب Supabase Auth. بعد الدخول نتأكد إن الحساب مسجل كأدمن.
// الخانة تاخذ الاسم (الدالة admin-users تلقى الإيميل)، ولو فيها @ ندخلوا بالإيميل طول.

import { texts } from "@/texts";
import { useRouter } from "next/navigation";
import { rpc, supabase } from "@/lib/supabase";
import { loginByName } from "@/lib/admin-users";
import { Logo } from "../Logo";
import { Copyright } from "../Copyright";
import { ActionForm, Submit, attempt, str } from "./ActionForm";

export function LoginForm() {
  const router = useRouter();

  const login = async (_prev: unknown, form: FormData) =>
    attempt(async () => {
      const login = str(form, "email");
      const password = String(form.get("password") ?? "");
      if (login.includes("@")) {
        const { error } = await supabase.auth.signInWithPassword({ email: login, password });
        if (error) {
          if ((error.status ?? 0) >= 500) console.error("Admin login failed", error);
          throw new Error((error.status ?? 0) >= 500 ? texts.common.maintenance : texts.admin.login.wrong);
        }
      } else {
        await loginByName(login, password);
      }
      const me = await rpc("admin_me");
      if (!me) {
        await supabase.auth.signOut();
        throw new Error(texts.admin.login.notAdmin);
      }
      router.replace("/admin/");
      return texts.admin.login.welcome;
    });

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-4">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-6 text-center">
          <Logo />
          <p className="mt-2 text-sm text-muted">{texts.admin.login.subtitle}</p>
        </div>
        <ActionForm action={login} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">{texts.admin.login.email}</label>
            <input id="email" name="email" type="text" className="input" dir="auto" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
          </div>
          <div>
            <label className="label" htmlFor="password">{texts.admin.login.password}</label>
            <input id="password" name="password" type="password" className="input" dir="ltr" autoComplete="current-password" required />
          </div>
          <Submit className="btn-primary w-full" pendingText={texts.admin.login.submitting}>{texts.admin.login.submit}</Submit>
        </ActionForm>
      </div>
      <Copyright />
    </div>
  );
}
