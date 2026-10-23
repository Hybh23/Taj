// بطاقة المنتج في القوائم، وصورة المنتج، وشبكة البطاقات.

import { texts } from "@/texts";
import Link from "next/link";
import type { ProductCardDTO } from "@/lib/types";
import { productHref } from "@/lib/links";
import { formatLYD } from "@/lib/money";
import { BrandMark } from "../BrandMark";
import { QuickAddButton } from "./QuickAddButton";
import { FavoriteButton } from "./FavoriteButton";

export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  return (
    <div className={`grid h-full w-full place-items-center bg-surface ${className}`}>
      <BrandMark mono className="size-10 text-line" />
    </div>
  );
}

export function ProductCard({ p }: { p: ProductCardDTO }) {
  const discount = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
  return (
    <div className="group relative flex flex-col">
      <FavoriteButton productId={p.id} className="absolute top-1 left-1 z-10 bg-white/80 backdrop-blur" />
      <Link href={productHref(p.slug)} className="relative block aspect-square overflow-hidden rounded-2xl border border-line">
        <ProductImage src={p.image} alt={p.name} className="transition duration-300 group-hover:scale-[1.03]" />
        <div className="absolute top-2 right-2 flex flex-col items-start gap-1">
          {discount > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">-{discount}%</span>}
          {p.isNew && <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">{texts.productCard.new}</span>}
        </div>
        {!p.inStock && (
          <div className="absolute inset-0 grid place-items-center bg-white/60">
            <span className="rounded-full bg-ink/80 px-3 py-1 text-xs font-bold text-white">{texts.productCard.outOfStock}</span>
          </div>
        )}
      </Link>
      <div className="mt-2 flex flex-1 flex-col px-0.5">
        {p.brand && <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{p.brand}</p>}
        <Link href={productHref(p.slug)} className="line-clamp-2 text-sm font-medium leading-snug">
          {p.name}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <div className="leading-tight">
            <p className="text-[15px] font-black">{formatLYD(p.price)}</p>
            {p.compareAt && <p className="text-xs text-muted line-through">{formatLYD(p.compareAt)}</p>}
          </div>
          {p.inStock && p.singleVariantId && (
            <QuickAddButton
              line={{ variantId: p.singleVariantId, productName: p.name, variantName: "", slug: p.slug, image: p.image, price: p.price }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, empty = texts.productCard.emptyList }: { products: ProductCardDTO[]; empty?: string }) {
  if (!products.length) return <p className="py-16 text-center text-muted">{empty}</p>;
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
