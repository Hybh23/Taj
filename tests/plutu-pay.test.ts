// اختبار الدالة plutu-pay: الروابط والحقول زي مكتبة Plutu الرسمية، والتوقيع بنفس بيانات اختبارهم،
// والمبلغ ديما من قاعدة البيانات.

import { afterEach, describe, expect, it, vi } from "vitest";
import { handle, hmacHex, newInvoice, normalizeMobile, validCallback } from "../supabase/functions/plutu-pay/index";

// من github.com/getplutu/plutu-php (tests/Unit/Services/PlutuLocalBankCards)
const PLUTU_TEST_SECRET = "sk_ac63978fe4bc6defb55045fe84492021d1e87555";
const PLUTU_TEST_CALLBACK = "gateway=localbankcards&approved=1&invoice_no=14022023&amount=5.00&transaction_id=100900&hashed=79CA9C64A7DF0BB5E634CFA67A90219F5A6C7197265B8732CC5372EF519F761F";

const ENV: Record<string, string> = {
  PLUTU_API_KEY: "api-key",
  PLUTU_ACCESS_TOKEN: "access-token",
  PLUTU_SECRET_KEY: PLUTU_TEST_SECRET,
  SUPABASE_URL: "https://db.test",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};
const env = { get: (k: string) => ENV[k] };
const TOKEN = "11111111-2222-3333-4444-555555555555";
const ORDER = { id: "o1", number: 42, total: 190.5, method: "sadad", processId: null, attempts: 0, phone: "0912345678" };

type Call = { url: string; body: string; headers: Record<string, string> };

/** Plutu وقاعدة البيانات وهميين */
function fakeServers(plutu: (path: string, body: URLSearchParams) => object, order: object | null = ORDER) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = String(init.body ?? "");
    calls.push({ url, body, headers: init.headers as Record<string, string> });
    if (url.startsWith("https://db.test/rest/v1/rpc/")) {
      const fn = url.split("/").pop();
      if (fn === "pay_order") return Response.json(order);
      if (fn === "pay_mark_paid") return Response.json(TOKEN);
      if (fn === "pay_token_by_invoice") return Response.json(TOKEN);
      return new Response(null, { status: 204 });
    }
    return Response.json(plutu(new URL(url).pathname, new URLSearchParams(body)));
  });
  return calls;
}

const post = (body: object) => handle(new Request("https://fn.test/plutu-pay", { method: "POST", body: JSON.stringify(body), headers: { "x-forwarded-for": "41.0.0.1" } }), env);

afterEach(() => vi.unstubAllGlobals());

describe("التوقيع", () => {
  it("نفس HMAC متاع مكتبة Plutu", async () => {
    expect(await hmacHex(PLUTU_TEST_SECRET, "gateway=localbankcards&approved=1&invoice_no=14022023&amount=5.00&transaction_id=100900")).toBe(
      "79CA9C64A7DF0BB5E634CFA67A90219F5A6C7197265B8732CC5372EF519F761F",
    );
    expect(await validCallback(new URLSearchParams(PLUTU_TEST_CALLBACK), PLUTU_TEST_SECRET)).toBe(true);
  });
  it("لو حد بدّل المبلغ ولا التوقيع، يترفض", async () => {
    expect(await validCallback(new URLSearchParams(PLUTU_TEST_CALLBACK.replace("5.00", "0.01")), PLUTU_TEST_SECRET)).toBe(false);
    expect(await validCallback(new URLSearchParams(PLUTU_TEST_CALLBACK.replace("hashed=79", "hashed=80")), PLUTU_TEST_SECRET)).toBe(false);
    expect(await validCallback(new URLSearchParams(PLUTU_TEST_CALLBACK), "")).toBe(false);
  });
});

describe("أدوات", () => {
  it("رقم الموبايل بالشكل اللي يبيه Plutu", () => {
    expect(normalizeMobile("218912345678")).toBe("0912345678");
    expect(normalizeMobile("+218 91 234 5678")).toBe("0912345678");
    expect(normalizeMobile("912345678")).toBe("0912345678");
  });
  it("رقم الفاتورة: حروف وأرقام و- بس، وكل مرة جديد", () => {
    const a = newInvoice(42);
    expect(a).toMatch(/^TAJ42-[a-z0-9]+$/);
    expect(newInvoice(42)).not.toBe(a);
  });
});

describe("سداد", () => {
  it("يبعت الكود بالمبلغ من قاعدة البيانات، وبعدها يأكد ويسجل الدفع", async () => {
    const calls = fakeServers((path) =>
      path.endsWith("/verify")
        ? { status: 200, result: { process_id: 9876543210123, amount: 190.5 } }
        : { status: 200, result: { transaction_id: 555, amount: 190.5 } },
    );
    const r1 = await post({ action: "verify", token: TOKEN, method: "sadad", birthYear: 1990, amount: 1 });
    expect(await r1.json()).toEqual({ sent: true, mobile: "0912345678" });
    const verify = calls.find((c) => c.url.includes("plutus"))!;
    expect(verify.url).toBe("https://api.plutus.ly/api/v1/transaction/sadadapi/verify");
    expect(verify.headers["X-API-KEY"]).toBe("api-key");
    expect(verify.headers.Authorization).toBe("Bearer access-token");
    // المبلغ من الطلب (190.5)، مش اللي بعته المتصفح (1)
    expect(Object.fromEntries(new URLSearchParams(verify.body))).toEqual({ mobile_number: "0912345678", amount: "190.50", birth_year: "1990" });
    expect(JSON.parse(calls.find((c) => c.url.endsWith("/pay_begin"))!.body)).toMatchObject({ p_method: "sadad", p_process_id: "9876543210123" });
  });

  it("التأكيد بالكود", async () => {
    const calls = fakeServers(() => ({ status: 200, result: { transaction_id: 555, amount: 190.5 } }), { ...ORDER, processId: "9876543210123" });
    const r = await post({ action: "confirm", token: TOKEN, code: "123456" });
    expect(await r.json()).toEqual({ paid: true });
    const confirm = Object.fromEntries(new URLSearchParams(calls.find((c) => c.url.includes("/sadadapi/confirm"))!.body));
    expect(confirm).toMatchObject({ process_id: "9876543210123", code: "123456", amount: "190.50", customer_ip: "41.0.0.1" });
    expect(confirm.invoice_no).toMatch(/^TAJ42-/);
    expect(JSON.parse(calls.find((c) => c.url.endsWith("/pay_mark_paid"))!.body)).toEqual({ p_invoice: confirm.invoice_no, p_transaction: "555", p_amount: 190.5 });
  });

  it("رقم مش سداد (092) ولا سنة غلط يترفضوا قبل ما نكلموا Plutu", async () => {
    const calls = fakeServers(() => ({}));
    expect(await (await post({ action: "verify", token: TOKEN, method: "sadad", mobile: "0921234567", birthYear: 1990 })).json()).toMatchObject({ error: "sadad_mobile" });
    expect(await (await post({ action: "verify", token: TOKEN, method: "sadad", birthYear: 2024 })).json()).toMatchObject({ error: "birth_year_invalid" });
    expect(calls.some((c) => c.url.includes("plutus"))).toBe(false);
  });

  it("خطأ Plutu يرجع بمفتاحه", async () => {
    fakeServers(() => ({ error: { status: 400, code: "INVALID_MOBILE_NUMBER_OR_BIRTH_YEAR", message: "x" } }));
    const r = await post({ action: "verify", token: TOKEN, method: "sadad", birthYear: 1990 });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ error: "INVALID_MOBILE_NUMBER_OR_BIRTH_YEAR" });
  });

  it("بعد 8 محاولات نوقفوا", async () => {
    fakeServers(() => ({}), { ...ORDER, attempts: 8 });
    expect(await (await post({ action: "verify", token: TOKEN, method: "sadad", birthYear: 1990 })).json()).toMatchObject({ error: "pay_too_many" });
  });

  it("طلب مدفوع ولا مش موجود", async () => {
    fakeServers(() => ({}), null);
    expect(await (await post({ action: "verify", token: TOKEN, method: "edfali" })).json()).toMatchObject({ error: "pay_not_awaiting" });
  });
});

describe("ادفعلي", () => {
  it("من غير سنة الميلاد، والكود 4 أرقام", async () => {
    const calls = fakeServers(() => ({ status: 200, result: { process_id: 1 } }), { ...ORDER, method: "edfali", processId: "1" });
    await post({ action: "verify", token: TOKEN, method: "edfali", mobile: "0941234567" });
    expect(calls.find((c) => c.url.includes("plutus"))!.url).toContain("/transaction/edfali/verify");
    expect(await (await post({ action: "confirm", token: TOKEN, code: "123456" })).json()).toMatchObject({ error: "code_invalid" });
  });
});

describe("البطاقات المحلية", () => {
  it("يرجع رابط صفحة الدفع، والرجوع لدالتنا", async () => {
    const calls = fakeServers(() => ({ status: 200, result: { code: "CHECKOUT_REDIRECT", redirect_url: "https://pay.plutu.test/x" } }));
    expect(await (await post({ action: "card", token: TOKEN })).json()).toEqual({ redirectUrl: "https://pay.plutu.test/x" });
    const c = calls.find((x) => x.url.includes("plutus"))!;
    expect(c.url).toBe("https://api.plutus.ly/api/v1/transaction/localbankcards/confirm");
    expect(Object.fromEntries(new URLSearchParams(c.body))).toMatchObject({ amount: "190.50", return_url: "https://db.test/functions/v1/plutu-pay/return", lang: "ar" });
  });

  it("الرجوع الموقّع يسجل الدفع ويرجّع الزبون لصفحة طلبه", async () => {
    const calls = fakeServers(() => ({}));
    const r = await handle(new Request("https://fn.test/plutu-pay/return?" + PLUTU_TEST_CALLBACK), env);
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toBe(`https://tajaldahbia.ly/order/?token=${TOKEN}&pay=ok`);
    expect(JSON.parse(calls.find((c) => c.url.endsWith("/pay_mark_paid"))!.body)).toEqual({ p_invoice: "14022023", p_transaction: "100900", p_amount: 5 });
  });

  it("رجوع مزوّر ما يسجلش شي", async () => {
    const calls = fakeServers(() => ({}));
    const r = await handle(new Request("https://fn.test/plutu-pay/return?" + PLUTU_TEST_CALLBACK.replace("approved=1", "approved=1&x=1").replace("5.00", "1.00")), env);
    expect(r.headers.get("location")).toBe("https://tajaldahbia.ly/");
    expect(calls.some((c) => c.url.endsWith("/pay_mark_paid"))).toBe(false);
  });

  it("الزبون لغى: يرجع لطلبه من غير دفع", async () => {
    fakeServers(() => ({}));
    const params = new URLSearchParams({ gateway: "localbankcards", canceled: "1", invoice_no: "TAJ42-x", amount: "190.50", transaction_id: "" });
    params.set("hashed", await hmacHex(PLUTU_TEST_SECRET, params.toString()));
    const r = await handle(new Request("https://fn.test/plutu-pay/return?" + params), env);
    expect(r.headers.get("location")).toBe(`https://tajaldahbia.ly/order/?token=${TOKEN}&pay=cancel`);
  });
});

describe("المفاتيح", () => {
  it("من غير مفاتيح ما يخدمش، ويقول للوحة التحكم", async () => {
    const empty = { get: (k: string) => (k.startsWith("PLUTU") ? undefined : ENV[k]) };
    const s = await handle(new Request("https://fn.test", { method: "POST", body: JSON.stringify({ action: "status" }) }), empty);
    expect(await s.json()).toEqual({ configured: false });
    const v = await handle(new Request("https://fn.test", { method: "POST", body: JSON.stringify({ action: "verify" }) }), empty);
    expect(v.status).toBe(503);
  });
});
