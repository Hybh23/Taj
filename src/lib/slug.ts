/** يحول أي اسم (عربي أو لاتيني) لـ slug صالح للرابط */
export function slugify(input: string): string {
  const s = input
    .trim()
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "") // التشكيل والتطويل
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return s || Math.random().toString(36).slice(2, 8);
}
