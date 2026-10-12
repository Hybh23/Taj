"use client";

// قائمة صفحات لوحة التحكم.

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin/", label: "الرئيسية" },
  { href: "/admin/orders/", label: "الطلبات" },
  { href: "/admin/products/", label: "المنتجات" },
  { href: "/admin/inventory/", label: "المخزون والصلاحية" },
  { href: "/admin/categories/", label: "الأقسام" },
  { href: "/admin/brands/", label: "الماركات" },
  { href: "/admin/banners/", label: "الإعلانات" },
  { href: "/admin/cities/", label: "المدن والتوصيل" },
  { href: "/admin/reports/", label: "التقارير" },
  { href: "/admin/settings/", label: "الإعدادات" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {links.map((l) => {
        const on = l.href === "/admin/" ? path.replace(/\/$/, "") === "/admin" : path.startsWith(l.href.slice(0, -1));
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 rounded-xl px-3 py-2 text-sm font-bold transition ${on ? "bg-brand text-white" : "text-ink/75 hover:bg-surface"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
