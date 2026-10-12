// شعار تاج الرسمي: تاج أخضر + كلمة «تاج»، وخلفيته الصفراء في الشريحة الأولى.
// الألوان في globals.css (--logo-green و --logo-bg)، وأي تعديل على الشعار هني يتبدل في الموقع كله.
// نسخ الشعار كصور (للبروفايل والطباعة) في مجلد brand/.

import { texts } from "@/texts";
export function Crown({ className = "", color = "currentColor", gem }: { className?: string; color?: string; gem?: string }) {
  return (
    <svg viewBox="0 0 120 76" className={className} aria-hidden fill={color}>
      <path d="M12 54 L6 20 L36 40 L60 12 L84 40 L114 20 L108 54 Z" />
      <circle cx="6" cy="16" r="6" />
      <circle cx="60" cy="8" r="7" />
      <circle cx="114" cy="16" r="6" />
      {gem && <circle cx="60" cy="38" r="5" fill={gem} />}
      <rect x="12" y="60" width="96" height="8" rx="4" />
    </svg>
  );
}

export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-logo-green ${className}`} aria-label={texts.site.name}>
      <Crown className={compact ? "h-5 w-auto" : "h-7 w-auto"} />
      <span className={`font-black leading-none ${compact ? "text-xl" : "text-3xl"}`}>{texts.site.name}</span>
    </span>
  );
}

/** أول شريحة في الصفحة الرئيسية: خلفية صفراء وتاج أخضر، من غير منتجات */
export function LogoHero() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-logo-bg text-logo-green">
      <Crown className="h-14 w-auto sm:h-20" gem="var(--logo-bg)" />
      <span className="mt-1 text-6xl font-black leading-none sm:text-7xl">{texts.site.name}</span>
      <span className="mt-3 text-sm font-bold text-logo-green/80 sm:text-base">{texts.site.tagline}</span>
    </div>
  );
}
