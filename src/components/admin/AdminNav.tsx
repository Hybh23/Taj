"use client";

// قائمة صفحات لوحة التحكم.

import { texts } from "@/texts";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin/", label: texts.admin.nav.dashboard },
  { href: "/admin/orders/", label: texts.admin.nav.orders },
  { href: "/admin/products/", label: texts.admin.nav.products },
  { href: "/admin/inventory/", label: texts.admin.nav.inventory },
  { href: "/admin/categories/", label: texts.admin.nav.categories },
  { href: "/admin/brands/", label: texts.admin.nav.brands },
  { href: "/admin/banners/", label: texts.admin.nav.banners },
  { href: "/admin/cities/", label: texts.admin.nav.cities },
  { href: "/admin/waiting/", label: texts.admin.nav.waiting },
  { href: "/admin/reviews/", label: texts.admin.nav.reviews },
  { href: "/admin/reports/", label: texts.admin.nav.reports },
  { href: "/admin/settings/", label: texts.admin.nav.settings },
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
