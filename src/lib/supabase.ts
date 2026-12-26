import { createClient } from "@supabase/supabase-js";
import { cleanError } from "./clean-error";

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

/** ينادي دالة من دوال قاعدة البيانات. الخطأ الخام للكونسول بس، واللي يطلع في الواجهة عربي وآمن */
export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    console.error("Supabase RPC failed", fn, error);
    throw new Error(cleanError(error.message));
  }
  return data as T;
}
