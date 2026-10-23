// أيقونات الأقسام: رسمة خطية بسيطة لكل قسم، بلون الموقع الذهبي وبنفس السُمك.
//
// كل أيقونة مربوطة بالـ slug متاع القسم (perfumes، makeup...).
// لو زدت قسم جديد ما عندهش أيقونة هني، يطلع المعيّن اللي في نص شعار المحل.
// ولو رفعت صورة للقسم من لوحة التحكم، الصورة تطلع بدل الأيقونة.

type P = { className?: string };

function Svg({ className = "size-10", children }: P & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

const icons: Record<string, (p: P) => React.ReactElement> = {
  // عطور: قارورة عطر وبخّة
  perfumes: (p) => (
    <Svg {...p}>
      <rect x="12" y="5" width="7" height="4.5" rx="1" />
      <path d="M13.5 9.5v3M17.5 9.5v3" />
      <rect x="7.5" y="12.5" width="16" height="14" rx="4" />
      <path d="M11.5 19.5h8" />
      <path d="M19 7h3" />
      <circle cx="24.5" cy="4.5" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="27" cy="7" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="24.5" cy="9.5" r="0.7" fill="currentColor" stroke="none" />
    </Svg>
  ),
  // مكياج: روج
  makeup: (p) => (
    <Svg {...p}>
      <path d="M13 13V8.5L19 5v8" />
      <path d="M11.5 13h9v5h-9z" />
      <rect x="10.5" y="18" width="11" height="9.5" rx="1.5" />
    </Svg>
  ),
  // الحواجب: حاجب فوق عين
  brows: (p) => (
    <Svg {...p}>
      <path d="M6 11.5c4.5-4 13.5-4.5 20-1" />
      <path d="M5.5 20c3.5-4.5 17.5-4.5 21 0-3.5 4.5-17.5 4.5-21 0z" />
      <circle cx="16" cy="20" r="2.6" />
    </Svg>
  ),
  // العناية بالشعر: قارورة شامبو بمضخة
  "hair-care": (p) => (
    <Svg {...p}>
      <path d="M13 4h6M16 4v4" />
      <rect x="13" y="8" width="6" height="3" rx="0.8" />
      <rect x="10.5" y="11" width="11" height="17" rx="2.5" />
      <path d="M13 19.5c1.3-1.3 2.4-1.3 3.6 0s2.3 1.3 3.4 0" />
    </Svg>
  ),
  // العناية بالوجه: وجه مغمض عيونه ومرتاح، وبجنبه لمعة
  "face-care": (p) => (
    <Svg {...p}>
      <circle cx="14.5" cy="17.5" r="10" />
      <path d="M9.5 16.2c.9.9 2.3.9 3.2 0M16.3 16.2c.9.9 2.3.9 3.2 0" />
      <path d="M11.8 21.3c1.6 1.3 3.8 1.3 5.4 0" />
      <path d="M26.5 2.5c.3 2.1 1 2.8 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.2 2.7-.9 3-3z" />
    </Svg>
  ),
  // العناية بالجسم: أنبوبة لوشن
  "body-care": (p) => (
    <Svg {...p}>
      <path d="M10 4.5h12l-2 19h-8z" />
      <path d="M10.4 8h11.2" />
      <rect x="12.5" y="23.5" width="7" height="4" rx="1" />
    </Svg>
  ),
  // الأجهزة: سشوار
  devices: (p) => (
    <Svg {...p}>
      <circle cx="11.5" cy="11" r="6.5" />
      <circle cx="11.5" cy="11" r="2" />
      <path d="M18 8h8v6h-8" />
      <path d="M9.5 17.2v8.3a2 2 0 0 0 2 2h0.5a2 2 0 0 0 2-2v-8.5" />
    </Svg>
  ),
  // العدسات: عدسة
  lenses: (p) => (
    <Svg {...p}>
      <circle cx="16" cy="16" r="10" />
      <circle cx="16" cy="16" r="4" />
      <path d="M10 12.5a7 7 0 0 1 4-3.3" />
    </Svg>
  ),
  // الأظافر: طلاء أظافر
  nails: (p) => (
    <Svg {...p}>
      <rect x="12.5" y="4" width="7" height="9" rx="1.5" />
      <path d="M10 13h12a2 2 0 0 1 2 2v8.5a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V15a2 2 0 0 1 2-2z" />
    </Svg>
  ),
  // فرش: فرشة بلاشر (أحمر الخدود) منفوشة، مايلة شوية
  brushes: (p) => (
    <Svg {...p}>
      <g transform="rotate(35 16 16)">
        <path d="M12.2 15.5C8.8 12.5 8.5 6 12 3.6c2.2-1.4 5.8-1.4 8 0 3.5 2.4 3.2 8.9-.2 11.9z" />
        <path d="M14 13.5c-.8-2.8-.6-5.6.8-8M18 13.5c.8-2.8.6-5.6-.8-8" />
        <path d="M12.2 15.5h7.6l-1 3.5h-5.6z" />
        <path d="M13.4 19l1 8.8a1.6 1.6 0 0 0 3.2 0l1-8.8" />
      </g>
      <circle cx="28" cy="11" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="27" cy="14.5" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="29.6" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
    </Svg>
  ),
  // حقائب: شنطة مكياج بسحّاب
  bags: (p) => (
    <Svg {...p}>
      <path d="M12 10V8.5a4 4 0 0 1 8 0V10" />
      <rect x="5" y="10" width="22" height="17" rx="4" />
      <path d="M5 15.5h22M20.5 15.5v3" />
    </Svg>
  ),
  // إكسسوارات: خاتم بفص، وحلق متدلي
  accessories: (p) => (
    <Svg {...p}>
      <circle cx="12.5" cy="21.5" r="6.5" />
      <path d="M9 11.5l2-2.8h3l2 2.8-3.5 3.5z" />
      <path d="M9 11.5h7" />
      <path d="M24 6.7V5.2a2.5 2.5 0 0 1 5 0" />
      <circle cx="24" cy="8.4" r="1.4" />
      <path d="M24 11.5c-2.6 3.3-2.6 6.9 0 8.6 2.6-1.7 2.6-5.3 0-8.6z" />
    </Svg>
  ),
  // رجالي: موس حلاقة
  men: (p) => (
    <Svg {...p}>
      <rect x="7" y="5" width="18" height="6.5" rx="2" />
      <path d="M10 8.2h12" />
      <path d="M16 11.5v15" />
      <path d="M13.5 27.5h5" />
    </Svg>
  ),
  // هدايا ومجموعات: صندوق هدية
  gifts: (p) => (
    <Svg {...p}>
      <rect x="5" y="12" width="22" height="5" rx="1" />
      <path d="M7 17v8.5A1.5 1.5 0 0 0 8.5 27h15a1.5 1.5 0 0 0 1.5-1.5V17" />
      <path d="M16 12v15" />
      <path d="M16 12c-2-4.5-7-4.5-7-2s4.5 2 7 2zM16 12c2-4.5 7-4.5 7-2s-4.5 2-7 2z" />
    </Svg>
  ),
};

// لو القسم ما عندهش أيقونة: المعيّن اللي في نص الشعار، بنفس الخطوط
function Fallback(p: P) {
  return (
    <Svg {...p}>
      <path d="M16 4.5 27.5 16 16 27.5 4.5 16z" />
      <path d="M16 11.5 20.5 16 16 20.5 11.5 16z" />
    </Svg>
  );
}

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = icons[slug] ?? Fallback;
  return <Icon className={className} />;
}
