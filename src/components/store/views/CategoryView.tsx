"use client";

// صفحة القسم (/category/?slug=...): الأقسام الفرعية كأزرار، الترتيب، والمنتجات

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRpc } from "@/lib/use-rpc";
import { categoryHref } from "@/lib/links";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type CategoryPage = {
  category: { id: string; name: string; slug: string };
  parent: { name: string; slug: string } | null;
  siblings: { id: string; name: string; slug: string }[];
  products: ProductCardDTO[];
} | null;

const SORTS = { new: texts.categoryPage.sortNewest, name: texts.categoryPage.sortName } as const;

export function CategoryView() {
  const params = useSearchParams();
  const slug = params.get("slug") ?? "";
  const sort = params.get("sort") === "name" ? "name" : "new";
  const { data, error, loading, reload } = useRpc<CategoryPage>(slug ? "get_category" : null, { p_slug: slug, p_sort: sort });

  useEffect(() => {
    if (data) document.title = texts.site.titleTemplate.replace("%s", data.category.name);
  }, [data]);

  if (!slug) return <NotFound />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!data) return <NotFound text={texts.categoryPage.notFound} />;

  const { category, parent, siblings, products } = data;
  const top = parent ?? category;

  return (
    <div className="space-y-4">
      {/* روابط الطريق صغيرة، فنكبّروا مساحة اللمس لفوق ولتحت من غير ما يكبر السطر */}
          <nav className="text-sm text-muted">
        <Link href="/" className="-my-3 inline-block py-3 hover:text-brand">{texts.categoryPage.home}</Link>
        <span className="mx-1.5">/</span>
        {parent && (
          <>
            <Link href={categoryHref(parent.slug)} className="-my-3 inline-block py-3 hover:text-brand">{parent.name}</Link>
            <span className="mx-1.5">/</span>
          </>
        )}
        <span className="text-ink">{category.name}</span>
      </nav>
      <h1 className="text-2xl font-black">{category.name}</h1>

      {siblings.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <Chip href={categoryHref(top.slug)} on={!parent}>{texts.categoryPage.all}</Chip>
          {siblings.map((s) => (
            <Chip key={s.id} href={categoryHref(s.slug)} on={s.id === category.id}>
              {s.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{fill(texts.categoryPage.productCount, { count: products.length })}</span>
        <div className="flex gap-1">
          {Object.entries(SORTS).map(([k, label]) => (
            <Link
              key={k}
              href={`${categoryHref(category.slug)}&sort=${k}`}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 font-bold ${k === sort ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      <ProductGrid products={products} />
    </div>
  );
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-bold transition ${on ? "border-brand bg-brand text-white" : "border-line hover:border-brand"}`}
    >
      {children}
    </Link>
  );
}
