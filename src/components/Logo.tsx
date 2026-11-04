// شعار تاج (من هوية شركة تاج الذهبية): الرسمة الذهبية من ملف الهوية، والاسم مكتوب بخط الموقع (Alexandria) باش يمشي مع باقي الصفحات.
// الألوان في globals.css (--gold و --gold-light).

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
