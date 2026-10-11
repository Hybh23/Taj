/** يحول أي اسم (عربي أو إنجليزي) لكلمة تنفع في الرابط. مثال: «عطور رجالية» ← عطور-رجالية */
export function slugify(input: string): string {
  const s = input
    .trim()
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "") // التشكيل والتطويل
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return s || Math.random().toString(36).slice(2, 8);
}
