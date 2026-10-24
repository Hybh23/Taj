// اختبار دالة notify-new-order: التشفير والتوقيع لازم يطابقوا المواصفات بالضبط،
// ولا خدمة الإشعارات ترفض الرسالة ساكتة. هني نلعبوا دور الموبايل ونفكوا الرسالة بروحنا.

import { webcrypto as wc } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { b64urlToBytes, bytesToB64url, encryptPayload, handle, vapidHeader } from "../supabase/functions/notify-new-order/index";
import { generateVapidKeys } from "../src/lib/push";

const subtle = wc.subtle;
const enc = new TextEncoder();

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/** موبايل وهمي: مفاتيحه، وطريقة فك الرسالة زي ما يديرها المتصفح (RFC 8291) */
async function fakeDevice() {
  const pair = (await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const pub = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  const auth = wc.getRandomValues(new Uint8Array(16));
  const sub = { endpoint: "https://push.example.com/abc", p256dh: bytesToB64url(pub), auth: bytesToB64url(auth) };

  async function decrypt(body: Uint8Array) {
    const salt = body.slice(0, 16);
    const idLen = body[20];
    const senderPub = body.slice(21, 21 + idLen);
    const cipher = body.slice(21 + idLen);
    const senderKey = await subtle.importKey("raw", senderPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
    const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: senderKey }, pair.privateKey, 256));
    const info = new Uint8Array([...enc.encode("WebPush: info\0"), ...pub, ...senderPub]);
    const ikm = await hkdf(auth, shared, info, 32);
    const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
    const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
    const aes = await subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
    const plain = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: nonce }, aes, cipher));
    expect(plain[plain.length - 1]).toBe(2);
    return new TextDecoder().decode(plain.slice(0, -1));
  }
  return { sub, decrypt };
}

describe("تشفير الرسالة", () => {
  it("الموبايل يقدر يفكها", async () => {
    const d = await fakeDevice();
    const msg = JSON.stringify({ title: "طلب جديد #12", body: "محمد · طرابلس · 250 د.ل" });
    const body = await encryptPayload(d.sub, enc.encode(msg));
    expect(new DataView(body.buffer).getUint32(16)).toBe(4096);
    expect(body[20]).toBe(65);
    expect(await d.decrypt(body)).toBe(msg);
  });

  it("كل رسالة بمفتاح وsalt جداد", async () => {
    const d = await fakeDevice();
    const a = await encryptPayload(d.sub, enc.encode("x"));
    const b = await encryptPayload(d.sub, enc.encode("x"));
    expect(bytesToB64url(a)).not.toBe(bytesToB64url(b));
  });
});

describe("مفاتيح VAPID", () => {
  it("المتصفح يولدهم بالشكل اللي تقبله قاعدة البيانات", async () => {
    const k = await generateVapidKeys();
    expect(k.publicKey).toMatch(/^[A-Za-z0-9_-]{87}$/);
    expect(k.privateKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(b64urlToBytes(k.publicKey)[0]).toBe(4);
  });

  it("التوقيع صحيح والـ aud هو أصل خدمة الإشعارات", async () => {
    const k = await generateVapidKeys();
    const header = await vapidHeader("https://fcm.googleapis.com/fcm/send/xyz", k.publicKey, k.privateKey);
    const [, jwt, pub] = header.match(/^vapid t=([^,]+), k=(.+)$/)!;
    expect(pub).toBe(k.publicKey);
    const [h, c, s] = jwt.split(".");
    const claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(c)));
    expect(claims.aud).toBe("https://fcm.googleapis.com");
    expect(claims.sub).toMatch(/^https:\/\//);
    expect(claims.exp - Date.now() / 1000).toBeLessThanOrEqual(24 * 3600);
    const key = await subtle.importKey("raw", b64urlToBytes(k.publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64urlToBytes(s), enc.encode(`${h}.${c}`));
    expect(ok).toBe(true);
  });
});

describe("الدالة notify-new-order", () => {
  const env = { get: (k: string) => ({ SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_ROLE_KEY: "service" })[k] };
  afterEach(() => vi.unstubAllGlobals());

  it("تبعت لكل موبايل وتمسح اللي لغى", async () => {
    const keys = await generateVapidKeys();
    const alive = await fakeDevice();
    const gone = await fakeDevice();
    gone.sub.endpoint = "https://push.example.com/gone";
    const calls: { url: string; body: unknown }[] = [];
    let delivered = "";

    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.endsWith("/rpc/push_claim")) {
        calls.push({ url, body: JSON.parse(String(init.body)) });
        return Response.json({
          ...keys,
          order: { id: "o1", number: 7, total: 120.5, city: "بنغازي", name: "سارة", items: 2 },
          subscriptions: [alive.sub, gone.sub],
        });
      }
      if (url.endsWith("/rpc/push_forget")) {
        calls.push({ url, body: JSON.parse(String(init.body)) });
        return new Response(null, { status: 204 });
      }
      if (url === alive.sub.endpoint) {
        expect((init.headers as Record<string, string>)["Content-Encoding"]).toBe("aes128gcm");
        delivered = await alive.decrypt(new Uint8Array(init.body as Uint8Array));
        return new Response(null, { status: 201 });
      }
      return new Response(null, { status: 410 });
    });

    const res = await handle(new Request("https://fn.test", { method: "POST", body: JSON.stringify({ orderId: "o1" }) }), env);
    expect(await res.json()).toMatchObject({ sent: 1, failed: 1, removed: 1 });
    expect(calls[0].body).toEqual({ p_order_id: "o1", p_test: false });
    expect(calls[1].body).toEqual({ p_endpoints: ["https://push.example.com/gone"] });
    expect(JSON.parse(delivered)).toEqual({
      title: "طلب جديد #7",
      body: "سارة · بنغازي · 120.5 د.ل",
      url: "/admin/orders/view/?id=o1",
      tag: "order-o1",
    });
  });

  it("لو الطلب قديم ولا تبعت قبل، ما تبعت شي", async () => {
    vi.stubGlobal("fetch", async () => new Response("null", { status: 200 }));
    const res = await handle(new Request("https://fn.test", { method: "POST", body: JSON.stringify({ orderId: "x" }) }), env);
    expect(await res.json()).toEqual({ sent: 0, skipped: true });
  });

  it("ترد على المتصفح (CORS) باش «جرّب» تخدم", async () => {
    const res = await handle(new Request("https://fn.test", { method: "OPTIONS" }), env);
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
});
