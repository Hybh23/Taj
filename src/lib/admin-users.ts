// نداء الدالة admin-users (حساب جديد باسم مستخدم، وكلمة سر جديدة) بجلسة الأدمن الحالية
import { texts } from "@/texts";
import { supabase, supabaseUrl } from "./supabase";

export async function callAdminUsers(body: Record<string, string>) {
  const { data } = await supabase.auth.getSession();
  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/admin-users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(texts.common.noConnection);
  }
  const out = await res.json().catch(() => ({}));
  if (res.ok && out.ok) return;
  const msg = (texts.errors as Record<string, string>)[out.error];
  throw new Error(msg ?? (res.status === 404 ? texts.common.notReady : texts.common.noPermission));
}
