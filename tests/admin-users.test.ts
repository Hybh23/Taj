// الدالة admin-users: المدير بس يزيد حسابات، واسم المستخدم يتحول لنفس الإيميل الداخلي اللي يدخل بيه
import { afterEach, describe, expect, it, vi } from "vitest";
import { handle, usernameEmail } from "../supabase/functions/admin-users/index";
import { loginEmail } from "../src/lib/admin-username";

const env = { get: (k: string) => ({ SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_ROLE_KEY: "service" })[k] };
const OWNER = "11111111-1111-1111-1111-111111111111";
type Call = { url: string; method: string; body: string };

function fake(role: string | null, opts: { taken?: boolean } = {}) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    calls.push({ url, method: init.method ?? "GET", body: String(init.body ?? "") });
    if (url.endsWith("/auth/v1/user")) return (init.headers as Record<string, string>).Authorization === "Bearer good" ? Response.json({ id: OWNER }) : new Response("", { status: 401 });
    if (url.includes("/rest/v1/admins?user_id=eq." + OWNER)) return Response.json(role ? [{ role }] : []);
    if (url.includes("/rest/v1/admins?user_id=eq.")) return Response.json([{ user_id: "x" }]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST")
      return opts.taken ? new Response('{"msg":"A user with this email address has already been registered"}', { status: 422 }) : Response.json({ id: "22222222-2222-2222-2222-222222222222" });
    return new Response(null, { status: 201 });
  });
  return calls;
}
const post = (body: object, token = "good") =>
  handle(new Request("https://fn.test", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }), env);

afterEach(() => vi.unstubAllGlobals());

describe("admin-users", () => {
  it("نفس الإيميل الداخلي اللي تستعمله صفحة الدخول", () => {
    for (const u of ["khaled", "Khaled", "خالد", "محمد علي"]) expect(usernameEmail(u)).toBe(loginEmail(u));
    expect(usernameEmail("a b@c")).toBeNull();
  });

  it("المدير يزيد حساب باسم مستخدم، ويتسجل أدمن", async () => {
    const calls = fake("owner");
    const r = await post({ action: "create", name: "خالد", username: "خالد", password: "12345678", role: "owner" });
    expect(await r.json()).toEqual({ ok: true });
    const created = JSON.parse(calls.find((c) => c.url.endsWith("/auth/v1/admin/users"))!.body);
    expect(created).toMatchObject({ email: loginEmail("خالد"), password: "12345678", email_confirm: true });
    const admin = JSON.parse(calls.find((c) => c.url.endsWith("/rest/v1/admins") && c.method === "POST")!.body);
    expect(admin).toMatchObject({ user_id: "22222222-2222-2222-2222-222222222222", name: "خالد", role: "owner" });
  });

  it("الموظف ولا اللي مش داخل ما يقدروش", async () => {
    fake("staff");
    expect((await post({ action: "create", username: "x1", password: "12345678" })).status).toBe(403);
    fake("owner");
    expect((await post({ action: "create", username: "x1", password: "12345678" }, "bad")).status).toBe(401);
  });

  it("اسم مستعمل، وكلمة سر قصيرة", async () => {
    fake("owner", { taken: true });
    expect(await (await post({ action: "create", username: "khaled", password: "12345678" })).json()).toEqual({ error: "admin_username_taken" });
    expect(await (await post({ action: "create", username: "khaled", password: "123" })).json()).toEqual({ error: "admin_password_short" });
  });

  it("كلمة سر جديدة لحساب أدمن", async () => {
    const calls = fake("owner");
    const r = await post({ action: "password", userId: "33333333-3333-3333-3333-333333333333", password: "newpass99" });
    expect(await r.json()).toEqual({ ok: true });
    const put = calls.find((c) => c.method === "PUT")!;
    expect(put.url).toBe("https://db.test/auth/v1/admin/users/33333333-3333-3333-3333-333333333333");
    expect(JSON.parse(put.body)).toEqual({ password: "newpass99" });
  });
});
