// شعار تاج الذهبية: الرسمة الذهبية من ملف الهوية، والاسم مكتوب بخط الموقع (Alexandria) باش يمشي مع باقي الصفحات.
// الألوان في globals.css (--gold و --gold-light و --logo-bg).

import { texts } from "@/texts";
import { BrandMark } from "./BrandMark";

/** الشعار الصغير (الهيدر والفوتر): الرسمة على اليمين والاسم جنبها */
export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark className={compact ? "size-8" : "size-10"} />
      <span className={`font-black leading-none text-ink ${compact ? "text-xl" : "text-2xl"}`}>{texts.site.name}</span>
    </span>
  );
}

/** أول شريحة في الصفحة الرئيسية: الرسمة بالنجمتين وتحتها الاسم، على الكريمي ومن غير منتجات */
export function LogoHero() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-logo-bg p-6">
      <BrandMark stars className="h-24 w-auto sm:h-32" />
      <span className="text-5xl font-black leading-tight text-ink sm:text-6xl">{texts.site.name}</span>
    </div>
  );
}
