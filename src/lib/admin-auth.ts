import "server-only";

// القفل متاع لوحة التحكم: requireAdmin() تتأكد إن اللي داخل أدمن.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { SESSION_COOKIE, verifySession, type AdminSession } from "./admin-session";

/** يرجع الحساب الداخل توا، ولا يحوّل لصفحة الدخول. كل action في الأدمن لازم يناديها في أول سطر. */
export async function requireAdmin(role?: "OWNER"): Promise<AdminSession> {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");
  // نتأكد إن الحساب لسه موجود. لو حذفت حساب موظف، دخوله القديم ما يعودش يخدم
  const user = await db.adminUser.findUnique({ where: { id: session.sub }, select: { role: true } });
  if (!user) redirect("/admin/login");
  if (role === "OWNER" && user.role !== "OWNER") redirect("/admin?denied=1");
  return { ...session, role: user.role };
}
