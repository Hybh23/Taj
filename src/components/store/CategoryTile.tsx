// مربع القسم في الصفحة الرئيسية.

import Link from "next/link";
import { categoryHref } from "@/lib/links";

export function CategoryTile({ name, slug, image }: { name: string; slug: string; image: string | null }) {
  return (
    <Link href={categoryHref(slug)} className="group flex flex-col items-center gap-2 text-center">
      <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-2xl border border-line bg-surface transition group-hover:border-brand">
        {image ? (
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-3xl font-black text-brand/70">{name.replace(/^ال/, "").charAt(0)}</span>
        )}
      </div>
      <span className="line-clamp-2 text-[13px] font-bold leading-tight">{name}</span>
    </Link>
  );
}
