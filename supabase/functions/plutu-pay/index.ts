// plutu-pay: الدفع الإلكتروني عن طريق Plutu (سداد، ادفعلي، البطاقات المحلية).
// صفحة الطلب في المتصفح تناديها، وهي اللي تكلّم Plutu بالمفاتيح، وتسجل الدفع في قاعدة البيانات.
//
// ملف واحد ومن غير مكتبات: نلصقوه كما هو في Supabase ← Edge Functions، و«Verify JWT» مطفي
// (الزبون مش مسجل دخول، وPlutu يرجّع البطاقة لهني من غير مفتاح).
//
// الأسرار (Supabase ← Edge Functions ← Secrets)، ما يتكتبوش في أي ملف:
//   PLUTU_API_KEY, PLUTU_ACCESS_TOKEN, PLUTU_SECRET_KEY
//
// الأمان:
//   - المبلغ ديما من قاعدة البيانات (pay_order)، مش من المتصفح.
//   - الطلب يتحدد بالرقم السري متاع صفحة الطلب، وما يتدفعش إلا لو حالته «ينتظر الدفع».
//   - رجوع البطاقة يتأكد بالتوقيع (HMAC-SHA256 بالـ secret key)، ونفس المبلغ لازم يطابق.
//   - عدد المحاولات محدود، باش محد يستعمل الموقع يبعت أكواد لأرقام الناس.
//
// المرجع: مكتبة Plutu الرسمية github.com/getplutu/plutu-php (نفس الروابط والحقول والتوقيع).

const DEFAULT_BASE = "https://api.plutus.ly/api/v1";
const DEFAULT_SITE = "https://tajaldahbia.ly";
const MAX_ATTEMPTS = 8;
// الحقول اللي يوقّعها Plutu في رجوع البطاقة، بنفس الترتيب اللي توصل بيه
const CALLBACK_FIELDS = ["gateway", "approved", "canceled", "invoice_no", "amount", "transaction_id"];

type Env = { get(name: string): string | undefined };
type Method = "sadad" | "edfali" | "local_card";
type PayOrder = { id: string; number: number; total: number; method: Method; processId: string | null; attempts: number; phone: string };
type PlutuResponse = { status?: number; result?: Record<string, unknown>; message?: string; error?: { status?: number; code?: string; message?: string } };

const GATEWAY: Record<Method, string> = { sadad: "sadadapi", edfali: "edfali", local_card: "localbankcards" };

// ─── أدوات ───
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

/** خطأ نرجعوه للمتصفح بمفتاح (الكلام العربي في src/texts.ts تحت payErrors) */
class PayError extends Error {
  code: string;
  detail: string;
  constructor(code: string, detail = "") {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export async function hmacHex(secret: string, data: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** نفس getCallbackParameters + checkValidCallbackHash في مكتبة Plutu: http_build_query للحقول الموقّعة بترتيبها */
export async function validCallback(params: URLSearchParams, secret: string) {
  const hashed = params.get("hashed") ?? "";
  if (!hashed || !secret) return false;
  const signed = new URLSearchParams();
  for (const [k, v] of params) if (CALLBACK_FIELDS.includes(k)) signed.append(k, v);
  const expected = await hmacHex(secret, signed.toString());
  // مقارنة بنفس الوقت مهما كان الفرق
  if (expected.length !== hashed.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ hashed.charCodeAt(i);
  return diff === 0;
}

/** رقم فاتورة جديد لكل محاولة (Plutu ما يقبلش نفس الرقم مرتين): حروف وأرقام و- بس */
export function newInvoice(orderNumber: number) {
  return `TAJ${orderNumber}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** نفس شروط مكتبة Plutu */
export const MOBILE = { sadad: /^09[13][0-9]{7}$/, edfali: /^09[1-6][0-9]{7}$/ };

export function normalizeMobile(raw: string) {
  let d = String(raw ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (d.startsWith("218")) d = d.slice(3);
  if (!d.startsWith("0")) d = "0" + d;
  return d;
}

function customerIp(req: Request) {
  return (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
}

// ─── الكلام مع Plutu وقاعدة البيانات ───
function config(env: Env) {
  const apiKey = env.get("PLUTU_API_KEY") ?? "";
  const accessToken = env.get("PLUTU_ACCESS_TOKEN") ?? "";
  const secretKey = env.get("PLUTU_SECRET_KEY") ?? "";
  return {
    apiKey,
    accessToken,
    secretKey,
    configured: Boolean(apiKey && accessToken && secretKey),
    base: env.get("PLUTU_BASE_URL") || DEFAULT_BASE,
    site: (env.get("SITE_URL") || DEFAULT_SITE).replace(/\/$/, ""),
    supabaseUrl: env.get("SUPABASE_URL") ?? "",
    serviceKey: env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  };
}
type Config = ReturnType<typeof config>;

async function plutu(cfg: Config, method: Method, action: "verify" | "confirm", params: Record<string, string>) {
  const res = await fetch(`${cfg.base}/transaction/${GATEWAY[method]}/${action}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "X-API-KEY": cfg.apiKey,
      Authorization: `Bearer ${cfg.accessToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "")),
  });
  let body: PlutuResponse;
  try {
    body = await res.json();
  } catch {
    throw new PayError("plutu_down", `HTTP ${res.status}`);
  }
  const status = body.error?.status ?? body.status ?? res.status;
  if (status !== 200 || body.error) {
    console.error("plutu", method, action, JSON.stringify(body));
    throw new PayError(body.error?.code || "plutu_failed", body.error?.message ?? body.message ?? "");
  }
  return body.result ?? {};
}

async function db<T>(cfg: Config, fn: string, args: object): Promise<T> {
  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) {
    // أخطاء قاعدة البيانات زي pay_not_awaiting نرجعوها بمفتاحها
    const msg = (() => {
      try {
        return JSON.parse(text).message as string;
      } catch {
        return text;
      }
    })();
    throw new PayError(/^[a-z_]+$/.test(msg) ? msg : "server_error", msg);
  }
  return (text ? JSON.parse(text) : null) as T;
}

const amountText = (n: number) => Number(n).toFixed(2);

// ─── الخطوات ───
type Input = { action?: string; token?: string; method?: Method; mobile?: string; birthYear?: number | string; code?: string };

async function loadOrder(cfg: Config, token: string | undefined) {
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) throw new PayError("pay_not_awaiting");
  const o = await db<PayOrder | null>(cfg, "pay_order", { p_token: token });
  if (!o) throw new PayError("pay_not_awaiting");
  return o;
}

/** سداد/ادفعلي: Plutu يبعت كود للزبون */
async function verify(cfg: Config, input: Input) {
  const method = input.method;
  if (method !== "sadad" && method !== "edfali") throw new PayError("payment_unavailable");
  const o = await loadOrder(cfg, input.token);
  if (o.attempts >= MAX_ATTEMPTS) throw new PayError("pay_too_many");
  const mobile = normalizeMobile(input.mobile || o.phone);
  if (!MOBILE[method].test(mobile)) throw new PayError(method === "sadad" ? "sadad_mobile" : "mobile_invalid");
  const params: Record<string, string> = { mobile_number: mobile, amount: amountText(o.total) };
  if (method === "sadad") {
    const year = Number(input.birthYear);
    if (!Number.isInteger(year) || year < 1940 || year > new Date().getFullYear() - 12) throw new PayError("birth_year_invalid");
    params.birth_year = String(year);
  }
  const result = await plutu(cfg, method, "verify", params);
  const processId = String(result.process_id ?? "");
  if (!processId) throw new PayError("plutu_failed");
  await db(cfg, "pay_begin", { p_order_id: o.id, p_method: method, p_process_id: processId, p_invoice: null });
  return { sent: true, mobile };
}

/** سداد/ادفعلي: الزبون كتب الكود، ندفعوا */
async function confirm(cfg: Config, input: Input, ip: string) {
  const o = await loadOrder(cfg, input.token);
  if (o.method !== "sadad" && o.method !== "edfali") throw new PayError("payment_unavailable");
  if (!o.processId) throw new PayError("pay_no_code");
  const code = String(input.code ?? "").replace(/\D/g, "");
  if (code.length !== (o.method === "sadad" ? 6 : 4)) throw new PayError("code_invalid");
  const invoice = newInvoice(o.number);
  await db(cfg, "pay_begin", { p_order_id: o.id, p_method: o.method, p_process_id: null, p_invoice: invoice });
  const result = await plutu(cfg, o.method, "confirm", {
    process_id: o.processId,
    code,
    amount: amountText(o.total),
    invoice_no: invoice,
    customer_ip: ip,
  });
  await db(cfg, "pay_mark_paid", { p_invoice: invoice, p_transaction: String(result.transaction_id ?? ""), p_amount: o.total });
  return { paid: true };
}

/** البطاقة: Plutu يعطينا رابط صفحة الدفع، والمتصفح يمشيلها */
async function card(cfg: Config, input: Input, ip: string) {
  const o = await loadOrder(cfg, input.token);
  if (o.attempts >= MAX_ATTEMPTS) throw new PayError("pay_too_many");
  const invoice = newInvoice(o.number);
  await db(cfg, "pay_begin", { p_order_id: o.id, p_method: "local_card", p_process_id: null, p_invoice: invoice });
  const result = await plutu(cfg, "local_card", "confirm", {
    amount: amountText(o.total),
    invoice_no: invoice,
    return_url: `${cfg.supabaseUrl}/functions/v1/plutu-pay/return`,
    lang: "ar",
    customer_ip: ip,
  });
  const url = String(result.redirect_url ?? "");
  // مع Plutu الحقيقي ديما https. http يقبل بس لما نجربوا بـ Plutu وهمي على الجهاز (PLUTU_BASE_URL)
  if (!(cfg.base === DEFAULT_BASE ? /^https:\/\// : /^https?:\/\//).test(url)) throw new PayError("plutu_failed");
  return { redirectUrl: url };
}

/** Plutu يرجّع الزبون من صفحة البطاقة لهني. نتأكدوا من التوقيع وبعدها نرجعوه لصفحة طلبه */
async function cardReturn(cfg: Config, url: URL) {
  const p = url.searchParams;
  const invoice = p.get("invoice_no") ?? "";
  const back = (token: string | null, result: "ok" | "fail" | "cancel") =>
    Response.redirect(token ? `${cfg.site}/order/?token=${token}&pay=${result}` : `${cfg.site}/`, 302);

  if (!(await validCallback(p, cfg.secretKey))) {
    console.error("plutu return: bad hash", invoice);
    return back(null, "fail");
  }
  const token = invoice ? await db<string | null>(cfg, "pay_token_by_invoice", { p_invoice: invoice }) : null;
  if (p.get("approved") !== "1") return back(token, p.get("canceled") === "1" ? "cancel" : "fail");
  try {
    const paidToken = await db<string>(cfg, "pay_mark_paid", {
      p_invoice: invoice,
      p_transaction: p.get("transaction_id") ?? "",
      p_amount: Number(p.get("amount")),
    });
    return back(paidToken, "ok");
  } catch (e) {
    // المبلغ ما طابقش ولا الطلب مش موجود: الفلوس انخصمت؟ نسجلوها باش خالي يراجعها مع Plutu
    console.error("plutu return: mark paid failed", invoice, p.get("transaction_id"), String(e));
    return back(token, "fail");
  }
}

export async function handle(req: Request, env: Env): Promise<Response> {
  const cfg = config(env);
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET" && url.pathname.endsWith("/return")) return cardReturn(cfg, url);
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let input: Input;
  try {
    input = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  // لوحة التحكم تسأل: المفاتيح محطوطة؟ (ما نرجعوش المفاتيح نفسها)
  if (input.action === "status") return json({ configured: cfg.configured });
  if (!cfg.configured) return json({ error: "not_configured" }, 503);

  try {
    const ip = customerIp(req);
    if (input.action === "verify") return json(await verify(cfg, input));
    if (input.action === "confirm") return json(await confirm(cfg, input, ip));
    if (input.action === "card") return json(await card(cfg, input, ip));
    return json({ error: "bad_request" }, 400);
  } catch (e) {
    if (e instanceof PayError) return json({ error: e.code, detail: e.detail }, 400);
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
}

// في Supabase (Deno) نشغلوها. في الاختبارات (Node) نستوردوا الدوال اللي فوق بس
const deno = (globalThis as { Deno?: { serve(h: (r: Request) => Promise<Response>): void; env: Env } }).Deno;
if (deno) deno.serve((req) => handle(req, deno.env));
