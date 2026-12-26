// إشعارات الطلبات الجديدة من جهة المتصفح (لوحة التحكم بس).
// الإرسال نفسه في supabase/functions/notify-new-order، والحفظ في دوال admin_push_* في 02_functions.sql.

import { texts } from "@/texts";
import { rpc, supabaseUrl } from "./supabase";

const T = texts.admin.settings.push;
const NOTIFY_URL = `${supabaseUrl}/functions/v1/notify-new-order`;

type Status = { publicKey: string | null; notifyUrl: string | null; devices: number };
export type TestResult = { sent: number; failed: number; removed: number };

export function toB64url(buf: ArrayBuffer | Uint8Array): string {
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** الآيفون يدعم الإشعارات بس لو الموقع مضاف للشاشة الرئيسية */
export function isIosBrowser() {
  return typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) && !pushSupported();
}

/** مفاتيح VAPID: العام 65 بايت (raw)، والسري d من JWK. نفس الشكل اللي تستناه الدالة و web-push */
export async function generateVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicKey = toB64url(await crypto.subtle.exportKey("raw", pair.publicKey));
  const privateKey = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d!;
  return { publicKey, privateKey };
}

export const pushStatus = () => rpc<Status>("admin_push_status");

export async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

function deviceLabel() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return "Android";
  return "Computer";
}

export async function enablePush() {
  if ((await Notification.requestPermission()) !== "granted") throw new Error(T.denied);

  // أول موبايل يفعّل: نولدوا المفاتيح هني. لو فيه مفاتيح قبل، الدالة ترجعهم وتتجاهل الجداد
  const status = await pushStatus();
  let publicKey = status.publicKey;
  if (!publicKey || status.notifyUrl !== NOTIFY_URL) {
    const keys = await generateVapidKeys();
    publicKey = await rpc<string>("admin_push_setup", {
      p_public_key: keys.publicKey,
      p_private_key: keys.privateKey,
      p_notify_url: NOTIFY_URL,
    });
  }

  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // اشتراك قديم بمفتاح غير مفتاحنا ما يوصلهش شي، نبدلوه
  const oldKey = sub?.options.applicationServerKey;
  if (sub && (!oldKey || toB64url(oldKey) !== publicKey)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(publicKey) });

  const json = sub.toJSON();
  await rpc("admin_push_subscribe", {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys?.p256dh,
    p_auth: json.keys?.auth,
    p_label: deviceLabel(),
  });
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await rpc("admin_push_unsubscribe", { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** يبعت إشعار تجربة لكل الموبايلات المفعّلة، ويرجع النتيجة من الدالة نفسها باش نعرفوا وين المشكل */
export async function testPush(): Promise<TestResult> {
  const url = await rpc<string>("admin_push_test");
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ test: true }) });
  } catch {
    throw new Error(T.notDeployed);
  }
  if (res.status === 401) throw new Error(T.jwtOn);
  if (res.status === 404) throw new Error(T.notDeployed);
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    console.error("Push test failed", res.status, data);
    throw new Error(T.notDeployed);
  }
  return data as TestResult;
}
