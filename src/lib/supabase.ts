import { createClient } from "@supabase/supabase-js";

// الاتصال بـ Supabase من المتصفح. المفتاح عام؛ الجداول مقفولة،
// والمتصفح يقدر ينادي بس الدوال اللي في supabase/02_functions.sql
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url || "http://localhost:54321", key || "missing-key", {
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
