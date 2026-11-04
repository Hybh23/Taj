// admin-users: حسابات لوحة التحكم باسم مستخدم وكلمة سر، من الإعدادات مباشرة (من غير ما نفتحوا Supabase).
// المدير بس (role = owner) يقدر يناديها. نتأكدوا منه بالجلسة متاعه (Authorization من المتصفح).
//
// ملف واحد ومن غير مكتبات، و«Verify JWT» مطفي لأننا نتأكدوا من الجلسة بروحنا (/auth/v1/user)،
// وهذا يخدم حتى مع مفاتيح Supabase الجديدة.
// مفتاح service_role يحطه Supabase بروحه، ما نحطوهش في أي مكان.
//
// اسم المستخدم يتحول لإيميل داخلي (نفس src/lib/admin-username.ts):
//   khaled ← khaled@users.tajaldahbia.ly    خالد ← u-<hex>@users.tajaldahbia.ly

const DOMAIN = "users.tajaldahbia.ly";
const LATIN = /^[a-z0-9][a-z0-9._-]{1,29}$/;
const ANY = /^[\p{L}\p{N}][\p{L}\p{N}._-]{1,29}$/u;

type Env = { get(name: string): string | undefined };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export function usernameEmail(raw: string): string | null {
  const u = raw.trim().replace(/\s+/g, "_").toLowerCase();
  if (LATIN.test(u)) return `${u}@${DOMAIN}`;
  if (ANY.test(u) && [...u].length <= 15) {
    const hex = [...new TextEncoder().encode(u)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return `u-${hex}@${DOMAIN}`;
  }
  return null;
}

class Fail extends Error {
  status: number;
  constructor(code: string, status = 400) {
    super(code);
    this.status = status;
  }
}

export async function handle(req: Request, env: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const url = env.get("SUPABASE_URL") ?? "";
  const key = env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const service = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  try {
    // 1) مين اللي ينادي؟ الجلسة متاعه لازم تكون صحيحة وهو مدير
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) throw new Fail("no_permission", 401);
    const me = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!me.ok) throw new Fail("no_permission", 401);
    const caller = (await me.json()) as { id?: string };
    const roles = await fetch(`${url}/rest/v1/admins?user_id=eq.${caller.id}&select=role`, { headers: service });
    const [row] = roles.ok ? ((await roles.json()) as { role: string }[]) : [];
    if (row?.role !== "owner") throw new Fail("no_permission", 403);

    const input = (await req.json().catch(() => ({}))) as Record<string, string>;
    const password = String(input.password ?? "");
    if (password.length < 8) throw new Fail("admin_password_short");

    // 2) حساب جديد باسم مستخدم
    if (input.action === "create") {
      const email = usernameEmail(String(input.username ?? ""));
      if (!email) throw new Fail("admin_username_invalid");
      const name = String(input.name ?? "").trim().slice(0, 60) || "موظف";
      const role = input.role === "owner" ? "owner" : "staff";
      const created = await fetch(`${url}/auth/v1/admin/users`, {
        method: "POST",
        headers: service,
        body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { name } }),
      });
      if (!created.ok) {
        const t = await created.text();
        console.error("create user", created.status, t);
        throw new Fail(/already|exists|registered/i.test(t) ? "admin_username_taken" : "server_error");
      }
      const user = (await created.json()) as { id: string };
      const added = await fetch(`${url}/rest/v1/admins`, {
        method: "POST",
        headers: { ...service, Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ user_id: user.id, name, role }),
      });
      if (!added.ok) {
        // ما نخلوش حساب من غير صلاحية مرمي
        await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers: service });
        throw new Fail("server_error");
      }
      return json({ ok: true });
    }

    // 3) كلمة سر جديدة لحساب أدمن (لو نساها)
    if (input.action === "password") {
      const id = String(input.userId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Fail("bad_request");
      const target = await fetch(`${url}/rest/v1/admins?user_id=eq.${id}&select=user_id`, { headers: service });
      if (!target.ok || !((await target.json()) as unknown[]).length) throw new Fail("no_permission", 403);
      const upd = await fetch(`${url}/auth/v1/admin/users/${id}`, { method: "PUT", headers: service, body: JSON.stringify({ password }) });
      if (!upd.ok) throw new Fail("server_error");
      return json({ ok: true });
    }

    throw new Fail("bad_request");
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
}

const deno = (globalThis as { Deno?: { serve(h: (r: Request) => Promise<Response>): void; env: Env } }).Deno;
if (deno) deno.serve((req) => handle(req, deno.env));
