import { createClient } from "@supabase/supabase-js";
import { cleanError } from "./clean-error";
import { catalogRpc, isCatalogRpc } from "./catalog";

// الاتصال بـ Supabase من المتصفح.
// المفتاح هذا عام (publishable): يطلع لأي زائر في المتصفح، فعادي يكون في الكود.
// الحماية كلها في قاعدة البيانات: الجداول مقفولة، والمتصفح ينادي بس الدوال اللي في supabase/02_functions.sql.
// ⚠️ عمري ما نحط هني الـ secret key ولا الـ service_role.
const TAJ_SUPABASE_URL = "https://rcpghunnlugypdubmgkz.supabase.co";
const TAJ_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ByLZdv85O27GaUcDnYxivA_q3zyfoEn";

// لو حطيت قيم في .env.local (مثلاً مشروع تجربة) تاخذ الأولوية
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || TAJ_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || TAJ_SUPABASE_PUBLISHABLE_KEY;

export const supabaseUrl = url;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});

/**
 * ينادي دالة بنفس الاسم القديم. قراءات العرض تجي من الكتالوج الثابت على Cloudflare،
 * والطلبات والدفع ولوحة التحكم يقعدوا على Supabase. لوحة التحكم تقدر تطلب live
 * في الإعدادات بس، باش ما تعرضش نسخة قديمة بعد الحفظ.
 */
export async function rpc<T>(fn: string, args?: Record<string, unknown>, options?: { live?: boolean }): Promise<T> {
  if (!options?.live && isCatalogRpc(fn)) return catalogRpc<T>(fn, args);
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    console.error("Supabase RPC failed", fn, error);
    throw new Error(cleanError(error.message));
  }
  return data as T;
}
