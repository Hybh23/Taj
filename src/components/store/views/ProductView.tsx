"use client";

// صفحة المنتج (/product/?slug=...): الصور، السعر، الخيارات، زر السلة، الوصف، التقييمات، ومنتجات قريبة منه

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRpc } from "@/lib/use-rpc";
import { categoryHref } from "@/lib/links";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { ProductGallery } from "../ProductGallery";
import { AddToCartBox, type VariantDTO } from "../AddToCartBox";
import { FavoriteButton } from "../FavoriteButton";
import { Stars } from "../Stars";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  category: { name: string; slug: string };
  parent: { name: string; slug: string } | null;
  images: string[];
  variants: VariantDTO[];
  related: ProductCardDTO[];
  // اختياريات: لو ملف الدوال القديم مازال في Supabase، الصفحة تمشي من غيرهم
  rating?: { avg: number | null; count: number };
  reviews?: { name: string; rating: number; body: string; createdAt: string }[];
} | null;

export function ProductView() {
  const slug = useSearchParams().get("slug") ?? "";
  const { data: p, error, loading, reload } = useRpc<Product>(slug ? "get_product" : null, { p_slug: slug });

  useEffect(() => {
    if (p) document.title = texts.site.titleTemplate.replace("%s", p.name);
  }, [p]);

  if (!slug) return <NotFound />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!p) return <NotFound text={texts.productPage.notFound} />;

  return (
    <div className="space-y-10">
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <ProductGallery images={p.images} alt={p.name} />
        <div className="space-y-4">
          <nav className="text-sm text-muted">
            {p.parent && (
              <>
                <Link href={categoryHref(p.parent.slug)} className="hover:text-brand">{p.parent.name}</Link>
                <span className="mx-1.5">/</span>
              </>
            )}
            <Link href={categoryHref(p.category.slug)} className="hover:text-brand">{p.category.name}</Link>
          </nav>
          {p.brand && <p className="text-sm font-bold uppercase tracking-wide text-muted">{p.brand}</p>}
          <div className="flex items-start gap-2">
            <h1 className="flex-1 text-2xl font-black leading-snug">{p.name}</h1>
            <FavoriteButton productId={p.id} className="-mt-1 shrink-0 bg-surface" />
          </div>
          {!!p.rating?.count && (
            <a href="#reviews" className="flex items-center gap-2 text-sm text-muted">
              <Stars value={p.rating.avg ?? 0} />
              <span className="font-bold text-ink">{p.rating.avg}</span>
              <span>({fill(texts.productPage.reviewCount, { count: p.rating.count })})</span>
            </a>
          )}
          <AddToCartBox product={{ name: p.name, slug: p.slug, image: p.images[0] ?? null }} variants={p.variants} />
          {p.description && (
            <div className="border-t border-line pt-4">
              <h2 className="mb-2 font-black">{texts.productPage.description}</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink/85">{p.description}</p>
            </div>
          )}
        </div>
      </div>
      {!!p.reviews?.length && (
        <section id="reviews" className="scroll-mt-20">
          <h2 className="mb-3 text-xl font-black">
            {texts.productPage.reviews} <span className="text-base font-bold text-muted">({p.reviews.length})</span>
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {p.reviews.map((r, i) => (
              <li key={i} className="card space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{r.name}</span>
                  <Stars value={r.rating} />
                </div>
                {r.body && <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">{r.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {p.related.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-black">{texts.productPage.related}</h2>
          <ProductGrid products={p.related} />
        </section>
      )}
    </div>
  );
}
