import Link from "next/link";
import { db } from "@/lib/db";
import { listProducts, topCategories } from "@/lib/product-queries";
import { HeroCarousel } from "@/components/store/HeroCarousel";
import { CategoryTile } from "@/components/store/CategoryTile";
import { ProductGrid } from "@/components/store/ProductCard";
import { SearchIcon } from "@/components/Icons";

export default async function Home() {
  const [banners, categories, featured, latest] = await Promise.all([
    db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    topCategories(),
    listProducts({ isFeatured: true }, 8),
    listProducts({}, 12),
  ]);

  return (
    <div className="space-y-8">
      <HeroCarousel
        banners={banners.map(({ id, title, subtitle, image, link, bgColor }) => ({ id, title, subtitle, image, link, bgColor }))}
      />

      <form action="/search" className="relative sm:hidden">
        <SearchIcon className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted" />
        <input name="q" type="search" placeholder="بحث" className="input rounded-full border-0 bg-surface py-3.5 pr-11 text-base" />
      </form>

      <section>
        <SectionTitle title="تصفح حسب القسم" href="/categories" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {categories.map((c) => (
            <div key={c.id} className="w-[22%] shrink-0 sm:w-auto">
              <CategoryTile name={c.name} slug={c.slug} image={c.image} />
            </div>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section>
          <SectionTitle title="مختارات تاج" />
          <ProductGrid products={featured} />
        </section>
      )}

      <section>
        <SectionTitle title="وصل جديد" href="/search" />
        <ProductGrid products={latest} empty="المنتجات جاية قريب" />
      </section>
    </div>
  );
}

function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-xl font-black">{title}</h2>
      {href && (
        <Link href={href} className="text-sm font-bold text-brand">
          عرض الكل
        </Link>
      )}
    </div>
  );
}
