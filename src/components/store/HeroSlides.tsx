// شرائح الصفحة الرئيسية بشكل «بانر عرض»: الكلام والزر على اليمين، وصورة المنتج على اليسار.
// نفس الشكل في المتجر وفي معاينة «الإعلانات» في لوحة التحكم.

import { texts } from "@/texts";
import type { BannerDTO } from "@/lib/types";
import { CategoryIcon } from "../CategoryIcons";

// لو خالي اختار خلفية غامقة نقلبوا الكلام أبيض، باش يتقرا ديما
function isDark(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

function SlideText({ title, subtitle, cta, dark }: { title: string; subtitle?: string; cta?: string; dark?: boolean }) {
  return (
    <div className="relative flex h-full max-w-[62%] flex-col items-start justify-center p-5 sm:max-w-[55%] sm:p-10">
      {title && <p className={`text-2xl leading-tight font-extrabold text-balance sm:text-4xl ${dark ? "text-white" : "text-ink"}`}>{title}</p>}
      {subtitle && <p className={`mt-1.5 text-sm sm:text-base ${dark ? "text-white/85" : "text-ink/70"}`}>{subtitle}</p>}
      {cta && (
        <span className={`btn mt-3 min-h-10 rounded-full px-5 sm:mt-5 ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}>{cta}</span>
      )}
    </div>
  );
}

/** إعلان من لوحة التحكم */
export function BannerSlide({ banner }: { banner: Pick<BannerDTO, "title" | "subtitle" | "image" | "link" | "bgColor"> }) {
  const dark = isDark(banner.bgColor);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ backgroundColor: banner.bgColor }}>
      {banner.image && (
        // الصورة تذوب في لون الخلفية من جهة الكلام، فما يبانش خط قاطع بيناتهم
        <img
          src={banner.image}
          alt=""
          className="absolute inset-y-0 left-0 aspect-square h-full max-w-1/2 object-cover [mask-image:linear-gradient(to_left,transparent,black_30%)]"
        />
      )}
      <SlideText title={banner.title} subtitle={banner.subtitle} cta={banner.link ? texts.home.hero.cta : undefined} dark={dark} />
    </div>
  );
}

// الأقسام اللي تبان رسماتها في الشريحة الافتراضية
const WELCOME_ICONS = ["perfumes", "makeup", "face-care", "accessories"];

/** الشريحة اللي تطلع لو ما فيش ولا إعلان: ترحيب ورسومات الأقسام، من غير صور */
export function WelcomeSlide() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-l from-brand-soft to-tint-sand">
      <div className="absolute inset-y-0 left-0 grid w-[42%] grid-cols-2 place-content-center gap-2 p-4 sm:w-[38%] sm:gap-4 sm:p-10">
        {WELCOME_ICONS.map((slug, i) => (
          <span
            key={slug}
            className={`grid aspect-square place-items-center rounded-full bg-white/80 text-brand shadow-sm ${i % 2 ? "translate-y-3" : "-translate-y-1"}`}
          >
            <CategoryIcon slug={slug} className="size-[48%]" />
          </span>
        ))}
      </div>
      <SlideText title={texts.home.hero.title} subtitle={texts.home.hero.subtitle} cta={texts.home.hero.ctaCategories} />
    </div>
  );
}
