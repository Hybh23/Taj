/**
 * يوحّد أرقام الموبايل الليبية لصيغة 2189XXXXXXXX.
 * يقبل: 091xxxxxxx, 91xxxxxxx, +21891xxxxxxx, 0021891xxxxxxx
 */
export function normalizeLibyanPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "").replace(/^00/, "");
  const local = digits.startsWith("218") ? digits.slice(3) : digits.replace(/^0/, "");
  return /^9[1-5]\d{7}$/.test(local) ? `218${local}` : null;
}

export function displayPhone(normalized: string): string {
  return normalized.startsWith("218") ? `0${normalized.slice(3)}` : normalized;
}

/** رابط wa.me يفتح محادثة جاهزة */
export function waLink(phone: string, text?: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
