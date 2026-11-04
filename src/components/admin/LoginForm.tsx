"use client";

// دخول لوحة التحكم بحساب Supabase Auth. بعد الدخول نتأكد إن الحساب مسجل كأدمن.
// الخانة تقبل اسم المستخدم (نحولوه للإيميل الداخلي في admin-username.ts) ولا الإيميل للحسابات القديمة.

import { texts } from "@/texts";
import { useRouter } from "next/navigation";
import { rpc, supabase } from "@/lib/supabase";
import { loginEmail } from "@/lib/admin-username";
import { Logo } from "../Logo";
import { Copyright } from "../Copyright";
import { ActionForm, Submit, attempt, str } from "./ActionForm";

export function LoginForm() {
  const router = useRouter();

  const login = async (_prev: unknown, form: FormData) =>
    attempt(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(str(form, "email")), password: String(form.get("password") ?? "") });
      if (error) throw new Error(texts.admin.login.wrong);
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
