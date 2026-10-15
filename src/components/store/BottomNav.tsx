"use client";

import { texts } from "@/texts";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../cart/CartProvider";
import { BagIcon, GridIcon, HeartIcon, HomeIcon, TagIcon } from "../Icons";

const items = [
  { href: "/", label: texts.bottomNav.home, Icon: HomeIcon },
  { href: "/categories/", label: texts.bottomNav.categories, Icon: GridIcon },
  { href: "/offers/", label: texts.bottomNav.offers, Icon: TagIcon },
  { href: "/favorites/", label: texts.bottomNav.favorites, Icon: HeartIcon },
  { href: "/cart/", label: texts.bottomNav.cart, Icon: BagIcon },
];

/** الشريط اللي تحت في الموبايل (زي التطبيقات). في الكمبيوتر ما يظهرش. البحث في الهيدر فوق */
export function BottomNav() {
  const path = usePathname();
  const { count, ready } = useCart();
  if (path.startsWith("/checkout")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <div className="grid grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href.slice(0, -1));
          return (
            <Link key={href} href={href} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ${on ? "text-brand" : "text-muted"}`}>
              <Icon className="size-6" />
              {label}
              {href === "/cart/" && ready && count > 0 && (
                <span className="absolute top-1 left-1/2 -translate-x-4 rounded-full bg-brand px-1.5 text-[10px] leading-4 text-white">{count}</span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
