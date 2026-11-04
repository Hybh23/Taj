// admin-users: الدخول للوحة التحكم بالاسم، وكلمة سر جديدة لحساب أدمن.
// الحسابات نفسها (الإيميل وكلمة السر) تتعمل في Supabase، ومن الإعدادات نربطوها باسم.
//
// الدخول هني مش في المتصفح باش الإيميلات ما تطلعش لأي حد يكتب اسم.
// الاسم نقارنوه من غير فرق بين ة وه، أ وا، ى وي، ولا كبير وصغير (نفس admin_name_key في القاعدة).
// ملف واحد ومن غير مكتبات، و«Verify JWT» مطفي لأن الدخول يجي من غير جلسة، والباقي نتأكدوا منه بروحنا.
// مفتاح service_role يحطه Supabase بروحه، ما نحطوهش في أي مكان.

type Env = { get(name: string): string | undefined };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export const nameKey = (s: string) =>
  s.trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();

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
    const input = (await req.json().catch(() => ({}))) as Record<string, string>;
    const password = String(input.password ?? "");

    // 1) الدخول: الاسم ← الإيميل ← جلسة عادية من Supabase Auth
    if (input.action === "login") {
      const name = String(input.name ?? "").trim();
      if (!name || !password) throw new Fail("wrong", 401);
      // الأدمنية شوية، نجيبوهم كلهم ونقارنوا هني
      const list = await fetch(`${url}/rest/v1/admins?select=user_id,name`, { headers: service });
      const rows = list.ok ? ((await list.json()) as { user_id: string; name: string }[]) : [];
      const hit = rows.find((r) => nameKey(r.name) === nameKey(name));
      if (!hit) throw new Fail("wrong", 401);
      const u = await fetch(`${url}/auth/v1/admin/users/${hit.user_id}`, { headers: service });
      const email = u.ok ? ((await u.json()) as { email?: string }).email : undefined;
      if (!email) throw new Fail("wrong", 401);
      const session = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: "POST", headers: service, body: JSON.stringify({ email, password }) });
      if (!session.ok) throw new Fail(session.status === 429 ? "too_many" : "wrong", session.status === 429 ? 429 : 401);
      const s = (await session.json()) as { access_token: string; refresh_token: string };
      return json({ access_token: s.access_token, refresh_token: s.refresh_token });
    }

    // الباقي للمدير بس، بالجلسة متاعه
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) throw new Fail("no_permission", 401);
    const me = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!me.ok) throw new Fail("no_permission", 401);
    const caller = (await me.json()) as { id?: string };
    const roles = await fetch(`${url}/rest/v1/admins?user_id=eq.${caller.id}&select=role`, { headers: service });
    const [row] = roles.ok ? ((await roles.json()) as { role: string }[]) : [];
    if (row?.role !== "owner") throw new Fail("no_permission", 403);

    // 2) كلمة سر جديدة لحساب أدمن (لو نساها). مدير النظام لا
    if (input.action === "password") {
      if (password.length < 8) throw new Fail("admin_password_short");
      const id = String(input.userId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Fail("bad_request");
      const target = await fetch(`${url}/rest/v1/admins?user_id=eq.${id}&select=*`, { headers: service });
      const [t] = target.ok ? ((await target.json()) as { is_system?: boolean }[]) : [];
      if (!t || t.is_system) throw new Fail("no_permission", 403);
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
