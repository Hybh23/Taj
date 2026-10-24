"use client";

// الصفحة الرئيسية: الإعلان، البحث، «شن تبي اليوم؟» (الأقسام)، العروض، مختارات تاج، ووصل جديد

import { texts } from "@/texts";
import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import type { BannerDTO, CategoryDTO, ProductCardDTO } from "@/lib/types";
import { HeroCarousel } from "../HeroCarousel";
import { CategoryCards } from "../CategoryCards";
import { ProductGrid } from "../ProductCard";
import { SearchIcon } from "../../Icons";
import { ErrorBox, Loading } from "../../DataState";

type Home = { banners: BannerDTO[]; categories: CategoryDTO[]; featured: ProductCardDTO[]; latest: ProductCardDTO[]; offers?: ProductCardDTO[] };

export function HomeView() {
  const { data, error, reload } = useRpc<Home>("get_home");

  return (
    <div className="space-y-8">
      <HeroCarousel banners={data?.banners ?? []} />

      <form action="/search/" className="relative sm:hidden">
        <SearchIcon className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted" />
        <input name="q" type="search" placeholder={texts.home.searchPlaceholder} className="input rounded-full border-0 bg-surface py-3.5 pr-11 text-base" />
      </form>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <section>
            <SectionTitle title={texts.home.browseCategories} href="/categories/" />
            <CategoryCards categories={data.categories} />
          </section>

          {!!data.offers?.length && (
            <section>
              <SectionTitle title={texts.home.offers} href="/offers/" />
              <ProductGrid products={data.offers} />
            </section>
          )}

          {data.featured.length > 0 && (
            <section>
              <SectionTitle title={texts.home.featured} />
              <ProductGrid products={data.featured} />
            </section>
          )}

          <section>
            <SectionTitle title={texts.home.latest} href="/search/" />
            <ProductGrid products={data.latest} empty={texts.home.noProductsYet} />
          </section>
        </>
      )}
    </div>
  );
}

function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-xl font-black">{title}</h2>
      {href && (
        <Link href={href} className="-my-3 inline-flex min-h-11 items-center px-1 text-sm font-bold text-brand">
          {texts.home.seeAll}
        </Link>
      )}
    </div>
  );
}
