/**
 * يحول رقم الموبايل الليبي لصيغة وحدة (2189XXXXXXXX) مهما الزبون كتبه.
 * يقبل: 091xxxxxxx و 91xxxxxxx و +21891xxxxxxx و 0021891xxxxxxx
 * لو الرقم مش ليبي أو ناقص، يرجع null.
 */
export function normalizeLibyanPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "").replace(/^00/, "");
  const local = digits.startsWith("218") ? digits.slice(3) : digits.replace(/^0/, "");
  return /^9[1-5]\d{7}$/.test(local) ? `218${local}` : null;
}

export function displayPhone(normalized: string): string {
  return normalized.startsWith("218") ? `0${normalized.slice(3)}` : normalized;
}

/** رابط يفتح محادثة واتساب مع الرقم، والرسالة مكتوبة جاهزة */
export function waLink(phone: string, text?: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
