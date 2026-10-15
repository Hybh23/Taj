// رابط الموقع الأساسي. يتستعمل في روابط واتساب، وGoogle، ولما حد يبعت رابط المنتج.
// لو ربطنا دومين خاص (مثلاً taj.ly)، نبدله هني بس.
export const SITE_URL = "https://taj.hybh23.workers.dev";

/** رابط كامل لصفحة في الموقع. في المتصفح ناخذوا الرابط الحالي (باش نسخ التجربة تمشي صح) */
export function absoluteUrl(path: string) {
  const origin = typeof window === "undefined" ? SITE_URL : window.location.origin;
  return origin + path;
}
