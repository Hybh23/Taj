// رابط الموقع الأساسي. يتستعمل في روابط واتساب، وGoogle، ولما حد يبعت رابط المنتج.
// الدومين متاع الشركة. لو تبدل، نبدله هني بس.
// صورة المشاركة (1200×630). الـ Worker يستعملها كمان للقسم اللي ما فيهوش صور
export const SHARE_IMAGE = "/share-taj.jpg";

export const SITE_URL = "https://tajaldahbia.ly";

/** رابط كامل لصفحة في الموقع. في المتصفح ناخذوا الرابط الحالي (باش نسخ التجربة تمشي صح) */
export function absoluteUrl(path: string) {
  const origin = typeof window === "undefined" ? SITE_URL : window.location.origin;
  return origin + path;
}
