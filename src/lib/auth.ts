import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { SESSION_COOKIE, verifySession, type AdminSession } from "./session";

/** يرجع الأدمن الحالي أو يحوّل لصفحة الدخول. كل action في الأدمن لازم يناديها. */
export async function requireAdmin(role?: "OWNER"): Promise<AdminSession> {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");
  // نتأكدوا إن الحساب لسه موجود (لو انحذف، الجلسة القديمة ما تنفعش)
  const user = await db.adminUser.findUnique({ where: { id: session.sub }, select: { role: true } });
  if (!user) redirect("/admin/login");
  if (role === "OWNER" && user.role !== "OWNER") redirect("/admin?denied=1");
  return { ...session, role: user.role };
}
