"use client";

// قائمة صفحات لوحة التحكم.

import { texts } from "@/texts";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const links = [
  { href: "/admin/", label: texts.admin.nav.dashboard },
  { href: "/admin/orders/", label: texts.admin.nav.orders },
  { href: "/admin/products/", label: texts.admin.nav.products },
  { href: "/admin/categories/", label: texts.admin.nav.categories },
  { href: "/admin/banners/", label: texts.admin.nav.banners },
  { href: "/admin/cities/", label: texts.admin.nav.cities },
  { href: "/admin/reports/", label: texts.admin.nav.reports },
  { href: "/admin/settings/", label: texts.admin.nav.settings },
];

export function AdminNav() {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);
  // على الموبايل القائمة تتسحب، فنجيبوا الصفحة الحالية للعين باش ما تقعدش مخبية في الطرف
  useEffect(() => {
    ref.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path]);
  return (
    <nav ref={ref} className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {links.map((l) => {
        const on = l.href === "/admin/" ? path.replace(/\/$/, "") === "/admin" : path.startsWith(l.href.slice(0, -1));
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 rounded-xl px-3 py-2 text-sm font-bold transition ${on ? "bg-brand text-white" : "text-ink/75 hover:bg-surface"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
