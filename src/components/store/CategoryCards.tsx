// «شن تبي اليوم؟»: الأقسام الرئيسية كمربعات ملونة تحت الإعلان، زي المتاجر الكبيرة على الموبايل.
// الزبون يلقى قسمه بضغطة وحدة من غير ما يدوّر في القائمة.

import Link from "next/link";
import { categoryHref } from "@/lib/links";
import type { CategoryDTO } from "@/lib/types";
import { CategoryIcon } from "../CategoryIcons";

// كل قسم ياخذ لون بالدور. الألوان نفسها في globals.css
const TINTS = ["bg-tint-sand", "bg-tint-rose", "bg-tint-sage", "bg-tint-lilac", "bg-tint-honey", "bg-tint-sky"];

export function CategoryCards({ categories }: { categories: CategoryDTO[] }) {
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
      {categories.map((c, i) => (
        <Link
          key={c.id}
          href={categoryHref(c.slug)}
          className={`group relative flex aspect-[6/5] flex-col justify-between overflow-hidden rounded-2xl p-3 transition active:scale-[0.97] ${TINTS[i % TINTS.length]}`}
        >
          {c.image ? (
            <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          ) : (
            <CategoryIcon slug={c.slug} className="size-9 text-brand-strong transition duration-300 group-hover:-translate-y-0.5" />
          )}
          {/* لو فيه صورة نحطوا ظل تحت الاسم باش يتقرا عليها */}
          {c.image && <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent" />}
          <span className={`relative line-clamp-2 text-[13px] leading-snug font-bold ${c.image ? "text-white" : "text-ink"}`}>{c.name}</span>
        </Link>
      ))}
    </div>
  );
}
