import { createClient } from "@supabase/supabase-js";

// الاتصال بـ Supabase من المتصفح.
// المفتاح هذا عام (publishable): يطلع لأي زائر في المتصفح، فعادي يكون في الكود.
// الحماية كلها في قاعدة البيانات: الجداول مقفولة، والمتصفح ينادي بس الدوال اللي في supabase/02_functions.sql.
// ⚠️ عمري ما نحط هني الـ secret key ولا الـ service_role.
const TAJ_SUPABASE_URL = "https://rcpghunnlugypdubmgkz.supabase.co";
const TAJ_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ByLZdv85O27GaUcDnYxivA_q3zyfoEn";

// لو حطيت قيم في .env.local (مثلاً مشروع تجربة) تاخذ الأولوية
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || TAJ_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || TAJ_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});

/** ينادي دالة من دوال قاعدة البيانات. لو صار خطأ يرمي رسالته (مكتوبة بالعربي في الدالة نفسها) */
export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(cleanError(error.message));
  return data as T;
}

function cleanError(msg: string): string {
  if (/fetch|network/i.test(msg)) return "ما فيش اتصال، تأكد من الإنترنت وعاود";
  if (/permission denied/i.test(msg)) return "ما عندكش صلاحية";
  return msg;
}
