// نداء الدالة admin-users: الدخول بالاسم، وكلمة سر جديدة لحساب أدمن
import { texts } from "@/texts";
import { supabase, supabaseUrl } from "./supabase";

async function call(body: Record<string, string>, token = "") {
  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/admin-users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(texts.common.noConnection);
  }
  return { res, out: (await res.json().catch(() => ({}))) as Record<string, string> };
}

// الدالة ترجع جلسة عادية، فنحطوها في supabase-js كأنه دخل بالإيميل
export async function loginByName(name: string, password: string) {
  const { res, out } = await call({ action: "login", name, password });
  if (!res.ok || !out.access_token) {
    if (res.status >= 500) console.error("Admin login service failed", res.status, out);
    throw new Error(
      out.error === "too_many" ? texts.admin.login.tooMany : res.status >= 500 ? texts.common.maintenance : texts.admin.login.wrong,
    );
  }
  const { error } = await supabase.auth.setSession({ access_token: out.access_token, refresh_token: out.refresh_token });
  if (error) {
    console.error("Admin session failed", error);
    throw new Error(texts.common.maintenance);
  }
}

export async function callAdminUsers(body: Record<string, string>) {
  const { data } = await supabase.auth.getSession();
  const { res, out } = await call(body, data.session?.access_token ?? "");
  if (res.ok && out.ok) return;
  const msg = (texts.errors as Record<string, string>)[out.error];
  if (!msg) console.error("Admin users service failed", res.status, out);
  throw new Error(msg ?? (res.status === 404 ? texts.common.notReady : res.status >= 500 ? texts.common.maintenance : texts.common.noPermission));
}
