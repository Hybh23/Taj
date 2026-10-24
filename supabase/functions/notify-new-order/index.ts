// notify-new-order: تبعت إشعار لموبايل خالي (ولأي أدمن فعّل الإشعارات) أول ما يتسجل طلب.
// قاعدة البيانات تناديها بروحها من place_order (عن طريق pg_net)، والأدمن يناديها من «جرّب» في الإعدادات.
//
// ملف واحد ومن غير أي مكتبة: نلصقه كما هو في Supabase ← Edge Functions، والتشفير كله بـ WebCrypto.
// المواصفات: RFC 8291 (تشفير الرسالة) وRFC 8292 (VAPID).
//
// الأمان: ما فيهاش أي سر. المفاتيح تجيبها من push_claim بمفتاح service_role اللي Supabase يحطه بروحه.
// push_claim ما يرجع شي إلا لطلب جديد (ربع ساعة) ما تبعتش عليه إشعار قبل، فلو حد نادى الدالة من برا ما يكسب شي.

// الكلام هني مش في src/texts.ts لأن الدالة تتنشر بروحها في Supabase وما تشوفش ملفات الموقع
const TEXT = {
  newOrder: "طلب جديد #{number}",
  orderBody: "{name} · {city} · {total} د.ل",
  testTitle: "تاج الذهبية",
  testBody: "تمام! الإشعارات توصل للموبايل هذا",
};
// VAPID يطلب عنوان نتواصلوا عليه لو صار مشكل. حطينا الموقع بدل إيميل
const SUBJECT = "https://tajaldahbia.ly";

export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string };
export type PushPayload = { title: string; body: string; url: string; tag: string };

// ─── أدوات base64url ───
export function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToB64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

const enc = new TextEncoder();

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await crypto.subtle.importKey("raw", concat(ikm), "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: concat(salt), info: concat(info) },
    key,
    bytes * 8,
  );
  return new Uint8Array(bits);
}

// ─── تشفير الرسالة (aes128gcm) ───
// الموبايل بروحه يقدر يفكها: خدمة الإشعارات (Google/Apple/Mozilla) تشوف بس كلام مشفّر.
// salt ومفتاح المرسل نقدروا نمرروهم في الاختبارات بس، في الشغل الحقيقي يتولدوا جداد كل مرة.
export async function encryptPayload(
  sub: Pick<PushSubscriptionKeys, "p256dh" | "auth">,
  plaintext: Uint8Array,
  opts: { salt?: Uint8Array; senderKeys?: CryptoKeyPair } = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const uaPublic = b64urlToBytes(sub.p256dh);
  const authSecret = b64urlToBytes(sub.auth);
  const salt = opts.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const sender =
    opts.senderKeys ??
    ((await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", sender.publicKey));

  const uaKey = await crypto.subtle.importKey("raw", concat(uaPublic), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey } as EcdhKeyDeriveParams, sender.privateKey, 256),
  );

  const ikm = await hkdf(authSecret, shared, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);

  const aes = await crypto.subtle.importKey("raw", concat(cek), "AES-GCM", false, ["encrypt"]);
  // 0x02 = آخر (وأول) قطعة في الرسالة
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: concat(nonce) }, aes, concat(plaintext, new Uint8Array([2]))),
  );

  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  return concat(header, asPublic, cipher);
}

// ─── VAPID: نثبتوا لخدمة الإشعارات إن الرسالة من عندنا ───
export async function vapidHeader(endpoint: string, publicKey: string, privateKey: string, subject = SUBJECT) {
  const pub = b64urlToBytes(publicKey);
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      d: privateKey,
      x: bytesToB64url(pub.slice(1, 33)),
      y: bytesToB64url(pub.slice(33, 65)),
      ext: true,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const part = (o: object) => bytesToB64url(enc.encode(JSON.stringify(o)));
  // 12 ساعة، والحد الأقصى 24
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp, sub: subject })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned)));
  return `vapid t=${unsigned}.${bytesToB64url(sig)}, k=${publicKey}`;
}

export async function sendPush(
  sub: PushSubscriptionKeys,
  payload: PushPayload,
  keys: { publicKey: string; privateKey: string },
): Promise<number> {
  const body = await encryptPayload(sub, enc.encode(JSON.stringify(payload)));
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHeader(sub.endpoint, keys.publicKey, keys.privateKey),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      // لو الموبايل طافي، الخدمة تخلي الإشعار يوم كامل
      TTL: "86400",
      Urgency: "high",
    },
    body,
  });
  await res.body?.cancel();
  return res.status;
}

// ─── الدالة نفسها ───
type Claim = {
  publicKey: string;
  privateKey: string;
  order: { id: string; number: number; total: number; city: string; name: string; items: number } | null;
  subscriptions: PushSubscriptionKeys[];
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function buildPayload(claim: Claim): PushPayload {
  const o = claim.order;
  if (!o) return { title: TEXT.testTitle, body: TEXT.testBody, url: "/admin/", tag: "taj-test" };
  return {
    title: fill(TEXT.newOrder, { number: o.number }),
    body: fill(TEXT.orderBody, { name: o.name, city: o.city, total: Number(o.total) }),
    url: `/admin/orders/view/?id=${o.id}`,
    tag: `order-${o.id}`,
  };
}

type Env = { get(name: string): string | undefined };

async function callDb(env: Env, fn: string, args: object) {
  const url = env.get("SUPABASE_URL");
  const key = env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function handle(req: Request, env: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let input: { orderId?: string; test?: boolean };
  try {
    input = await req.json();
  } catch {
    return json({ error: "body" }, 400);
  }

  try {
    const claim: Claim | null = await callDb(env, "push_claim", {
      p_order_id: input.test ? null : input.orderId ?? null,
      p_test: input.test === true,
    });
    if (!claim) return json({ sent: 0, skipped: true });

    const payload = buildPayload(claim);
    const results = await Promise.all(
      claim.subscriptions.map((s) => sendPush(s, payload, claim).catch(() => 0)),
    );
    // 404/410 = الموبايل لغى الإشعارات ولا مسح المتصفح. نمسحوه باش ما نعاودوش نبعتوله
    const gone = claim.subscriptions.filter((_, i) => results[i] === 404 || results[i] === 410).map((s) => s.endpoint);
    if (gone.length) await callDb(env, "push_forget", { p_endpoints: gone });

    return json({
      sent: results.filter((r) => r >= 200 && r < 300).length,
      failed: results.filter((r) => r < 200 || r >= 300).length,
      removed: gone.length,
      statuses: results,
    });
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
}

// في Supabase (Deno) نشغلوها. في الاختبارات (Node) نستوردوا الدوال اللي فوق بس
const deno = (globalThis as { Deno?: { serve(h: (r: Request) => Promise<Response>): void; env: Env } }).Deno;
if (deno) deno.serve((req) => handle(req, deno.env));
