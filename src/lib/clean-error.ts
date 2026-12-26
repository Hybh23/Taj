import { fill, texts } from "@/texts";

/**
 * يحوّل خطأ قاعدة البيانات لكلام عربي آمن للعرض.
 * المفاتيح المعروفة من الدوال تطلع برسائلها، وأي خطأ تقني غير معروف
 * ما يطلعش خام للزبون؛ يطلع كصيانة قصيرة بدلاً منه.
 */
export function cleanError(msg: string): string {
  if (/fetch|network/i.test(msg)) return texts.common.noConnection;
  if (/permission denied/i.test(msg)) return texts.common.noPermission;
  // دالة جديدة في الكود ومازال ما تشغلتش في Supabase (ننسى نعاود نشغل 02_functions.sql)
  if (/could not find the function/i.test(msg)) return texts.common.notReady;
  const [key, ...rest] = msg.split(":");
  const text = (texts.errors as Record<string, string>)[key];
  return text ? fill(text, { name: rest.join(":") }) : texts.common.maintenance;
}
