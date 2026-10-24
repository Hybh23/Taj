"use client";

// صفحة المنتج (/product/?slug=...): الصور، السعر، الخيارات، زر السلة، الوصف، ومنتجات قريبة منه

import { texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRpc } from "@/lib/use-rpc";
import { categoryHref } from "@/lib/links";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { ProductGallery } from "../ProductGallery";
import { AddToCartBox, type VariantDTO } from "../AddToCartBox";
import { AskOnWhatsApp } from "../AskOnWhatsApp";
import { FavoriteButton } from "../FavoriteButton";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: { name: string; slug: string };
  parent: { name: string; slug: string } | null;
  images: string[];
  variants: VariantDTO[];
  related: ProductCardDTO[];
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
          {/* روابط الطريق صغيرة، فنكبّروا مساحة اللمس لفوق ولتحت من غير ما يكبر السطر */}
          <nav className="text-sm text-muted">
            {p.parent && (
              <>
                <Link href={categoryHref(p.parent.slug)} className="-my-3 inline-block py-3 hover:text-brand">{p.parent.name}</Link>
                <span className="mx-1.5">/</span>
              </>
            )}
            <Link href={categoryHref(p.category.slug)} className="-my-3 inline-block py-3 hover:text-brand">{p.category.name}</Link>
          </nav>
          <div className="flex items-start gap-2">
            <h1 className="flex-1 text-2xl font-black leading-snug">{p.name}</h1>
            <FavoriteButton productId={p.id} className="-mt-1 shrink-0 bg-surface" />
          </div>
          <AddToCartBox product={{ name: p.name, slug: p.slug, image: p.images[0] ?? null }} variants={p.variants} />
          <AskOnWhatsApp name={p.name} />
          {p.description && (
            <div className="border-t border-line pt-4">
              <h2 className="mb-2 font-black">{texts.productPage.description}</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink/85">{p.description}</p>
            </div>
          )}
        </div>
      </div>
      {p.related.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-black">{texts.productPage.related}</h2>
          <ProductGrid products={p.related} />
        </section>
      )}
    </div>
  );
}
