// الدالة admin-users: الدخول بالاسم، وكلمة سر جديدة (المدير بس، ومدير النظام ما يتلمسش)
import { afterEach, describe, expect, it, vi } from "vitest";
import { handle, nameKey } from "../supabase/functions/admin-users/index";

const env = { get: (k: string) => ({ SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_ROLE_KEY: "service" })[k] };
const OWNER = "11111111-1111-1111-1111-111111111111";
const STAFF = "33333333-3333-3333-3333-333333333333";
const SYSTEM = "44444444-4444-4444-4444-444444444444";
type Call = { url: string; method: string; body: string };

function fake(role: string | null) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    calls.push({ url, method: init.method ?? "GET", body: String(init.body ?? "") });
    if (url.endsWith("/rest/v1/admins?select=user_id,name")) return Response.json([{ user_id: STAFF, name: "خالد" }, { user_id: SYSTEM, name: "هيبه" }]);
    if (url.endsWith(`/auth/v1/admin/users/${STAFF}`) && !init.method) return Response.json({ email: "k@x.ly" });
    if (url.endsWith(`/auth/v1/admin/users/${SYSTEM}`) && !init.method) return Response.json({ email: "h@x.ly" });
    if (url.includes("/auth/v1/token"))
      return JSON.parse(String(init.body)).password === "good-pass" ? Response.json({ access_token: "a", refresh_token: "r" }) : new Response("{}", { status: 400 });
    if (url.endsWith("/auth/v1/user")) return (init.headers as Record<string, string>).Authorization === "Bearer good" ? Response.json({ id: OWNER }) : new Response("", { status: 401 });
    if (url.includes("/rest/v1/admins?user_id=eq." + OWNER)) return Response.json(role ? [{ role }] : []);
    if (url.includes("/rest/v1/admins?user_id=eq." + SYSTEM)) return Response.json([{ is_system: true }]);
    if (url.includes("/rest/v1/admins?user_id=eq.")) return Response.json([{ is_system: false }]);
    return new Response("{}", { status: 200 });
  });
  return calls;
}
const post = (body: object, token = "good") =>
  handle(new Request("https://fn.test", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }), env);

afterEach(() => vi.unstubAllGlobals());

describe("admin-users", () => {
  it("الدخول بالاسم يرجع جلسة، والإيميل ما يطلعش", async () => {
    const calls = fake(null);
    const r = await post({ action: "login", name: "خالد", password: "good-pass" }, "");
    const out = await r.json();
    expect(out).toEqual({ access_token: "a", refresh_token: "r" });
    expect(JSON.stringify(out)).not.toContain("k@x.ly");
    expect(JSON.parse(calls.find((c) => c.url.includes("/token"))!.body)).toEqual({ email: "k@x.ly", password: "good-pass" });
  });

  it("ة وه، وكبير وصغير، وفراغات زايدة: نفس الاسم", async () => {
    const calls = fake(null);
    expect((await post({ action: "login", name: "  هيبة ", password: "good-pass" }, "")).status).toBe(200);
    expect(JSON.parse(calls.find((c) => c.url.includes("/token"))!.body).email).toBe("h@x.ly");
    expect(nameKey("Hybh  Rhoma")).toBe(nameKey("hybh rhoma"));
  });

  it("اسم غلط ولا كلمة سر غلط: نفس الرد", async () => {
    fake(null);
    const a = await post({ action: "login", name: "مش موجود", password: "good-pass" }, "");
    const b = await post({ action: "login", name: "خالد", password: "bad" }, "");
    expect([a.status, b.status]).toEqual([401, 401]);
    expect(await a.json()).toEqual(await b.json());
  });

  it("كلمة سر جديدة: المدير بس", async () => {
    const calls = fake("owner");
    expect(await (await post({ action: "password", userId: STAFF, password: "newpass99" })).json()).toEqual({ ok: true });
    const put = calls.find((c) => c.method === "PUT")!;
    expect(put.url).toBe(`https://db.test/auth/v1/admin/users/${STAFF}`);
    fake("staff");
    expect((await post({ action: "password", userId: STAFF, password: "newpass99" })).status).toBe(403);
    fake("owner");
    expect((await post({ action: "password", userId: STAFF, password: "newpass99" }, "bad")).status).toBe(401);
  });

  it("مدير النظام ما تتبدلش كلمة سره، وكلمة السر القصيرة لا", async () => {
    const calls = fake("owner");
    expect((await post({ action: "password", userId: SYSTEM, password: "newpass99" })).status).toBe(403);
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
    expect(await (await post({ action: "password", userId: STAFF, password: "123" })).json()).toEqual({ error: "admin_password_short" });
  });
});
