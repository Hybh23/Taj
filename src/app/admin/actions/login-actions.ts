"use server";

// الدخول والخروج من لوحة التحكم.

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/admin-session";
import type { ActionResult } from "@/components/admin/ActionForm";

// كلمة سر وهمية نقارن بيها لو البريد مش موجود، باش الرد ياخذ نفس الوقت
// وما حد يقدر يعرف من سرعة الرد إذا البريد مسجل عندي ولا لا
const DUMMY_HASH = bcrypt.hashSync("taj-timing-guard", 12);

export async function login(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await db.adminUser.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "البريد أو كلمة السر غلط" };
  const token = await signSession({ sub: user.id, role: user.role, name: user.name });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}
