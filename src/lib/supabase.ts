import { createClient } from "@supabase/supabase-js";
import { fill, texts } from "@/texts";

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

/** ينادي دالة من دوال قاعدة البيانات. لو صار خطأ يرمي رسالته (مكتوبة بالعربي في الدالة نفسها) */
export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(cleanError(error.message));
  return data as T;
}

/** قاعدة البيانات ترجع مفتاح (زي phone_invalid أو not_enough_stock:اسم المنتج)، وهني نحوله للكلام اللي في texts.errors */
function cleanError(msg: string): string {
  if (/fetch|network/i.test(msg)) return texts.common.noConnection;
  if (/permission denied/i.test(msg)) return texts.common.noPermission;
  // دالة جديدة في الكود ومازال ما تشغلتش في Supabase (ننسى نعاود نشغل 02_functions.sql)
  if (/could not find the function/i.test(msg)) return texts.common.notReady;
  const [key, ...rest] = msg.split(":");
  const text = (texts.errors as Record<string, string>)[key];
  return text ? fill(text, { name: rest.join(":") }) : msg;
}
