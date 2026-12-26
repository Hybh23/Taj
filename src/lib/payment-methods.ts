import { texts } from "@/texts";
import { supabaseUrl } from "./supabase";
import type { PaymentMethod } from "./order-labels";
import type { StoreSettings } from "./types";

// طرق الدفع اللي تظهر للزبون في صفحة إتمام الطلب. الكلام في src/texts.ts (paymentOptions).
// الدفع عند الاستلام ديما شغّال. سداد وادفعلي والبطاقات يشغّلهم خالي من الإعدادات (pay_sadad...)
// بعد ما يتفعّلوا في حسابه على Plutu، والدفع نفسه يصير في الدالة plutu-pay.

export const ONLINE_METHODS = ["sadad", "edfali", "local_card"] as const;
export type OnlineMethod = (typeof ONLINE_METHODS)[number];

export function isOnline(m: PaymentMethod): m is OnlineMethod {
  return (ONLINE_METHODS as readonly string[]).includes(m);
}

/** الطرق الشغالة توا، الدفع عند الاستلام أولهم */
export function paymentOptions(settings: StoreSettings) {
  const methods: PaymentMethod[] = ["cod", ...ONLINE_METHODS.filter((m) => settings[`pay_${m}`] === "1")];
  return methods.map((method) => ({ method, ...texts.paymentOptions[method] }));
}

export const PLUTU_URL = `${supabaseUrl}/functions/v1/plutu-pay`;

type PayResult = { sent?: boolean; mobile?: string; paid?: boolean; redirectUrl?: string; configured?: boolean };

/** ينادي الدالة plutu-pay. لو فيه خطأ يرميه بالكلام العربي من texts.payErrors */
export async function callPlutu(body: Record<string, unknown>): Promise<PayResult> {
  let res: Response;
  try {
    res = await fetch(PLUTU_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error(texts.common.noConnection);
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok && !data.error) return data;
  const known = (texts.payErrors as Record<string, string>)[data.error];
  if (!known) console.error("Payment request failed", res.status, data);
  throw new Error(known ?? texts.payErrors.generic);
}
