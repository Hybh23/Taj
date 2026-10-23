// شعار تاج الذهبية: الرسمة الذهبية والاسم، من ملف الهوية.
// الملفات الأصلية في public/brand/ (taj-logo.svg كامل، taj-name.svg الاسم بالخط متاع الشعار).
// الألوان في globals.css (--gold و --gold-light و --logo-bg).

import { texts } from "@/texts";
import { BrandMark } from "./BrandMark";

/** الشعار الصغير (الهيدر والفوتر): الرسمة على اليمين والاسم جنبها */
export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark className={compact ? "size-8" : "size-10"} />
      <img src="/brand/taj-name.svg" alt={texts.site.name} className={compact ? "h-6 w-auto" : "h-8 w-auto"} />
    </span>
  );
}

/** أول شريحة في الصفحة الرئيسية: الشعار كامل على الكريمي، من غير منتجات */
export function LogoHero() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-logo-bg p-6">
      <img src="/brand/taj-logo.svg" alt={`${texts.site.name} — ${texts.site.tagline}`} className="h-full max-h-56 w-auto max-w-full" />
    </div>
  );
}
