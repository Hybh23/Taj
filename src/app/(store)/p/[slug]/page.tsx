import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { listProducts } from "@/lib/catalog";
import { effectivePrice, isOnSale } from "@/lib/pricing";
import { sellableBatchWhere, sumQty } from "@/lib/stock";
import { toNumber } from "@/lib/money";
import { ProductGrid } from "@/components/store/ProductCard";
import { Gallery } from "@/components/store/Gallery";
import { BuyBox, type VariantDTO } from "@/components/store/BuyBox";

async function load(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      category: { include: { parent: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        orderBy: { sortOrder: "asc" },
        include: { batches: { where: sellableBatchWhere(), select: { quantity: true } } },
      },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">) {
  const p = await load((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.description.slice(0, 160) };
}

export default async function ProductPage({ params }: PageProps<"/p/[slug]">) {
  const p = await load((await params).slug);
  if (!p || p.status !== "ACTIVE") notFound();

  const now = new Date();
  const variants: VariantDTO[] = p.variants.map((v) => ({
    id: v.id,
    name: v.name,
    price: effectivePrice(v, now),
    compareAt: isOnSale(v, now) ? toNumber(v.price) : null,
    stock: Math.min(sumQty(v.batches), 20),
  }));
  const related = (await listProducts({ categoryId: p.categoryId, id: { not: p.id } }, 8));

  return (
    <div className="space-y-10">
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <Gallery images={p.images.map((i) => i.url)} alt={p.name} />
        <div className="space-y-4">
          <nav className="text-sm text-muted">
            {p.category.parent && (
              <>
                <Link href={`/c/${p.category.parent.slug}`} className="hover:text-brand">{p.category.parent.name}</Link>
                <span className="mx-1.5">/</span>
              </>
            )}
            <Link href={`/c/${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link>
          </nav>
          {p.brand && <p className="text-sm font-bold uppercase tracking-wide text-muted">{p.brand.name}</p>}
          <h1 className="text-2xl font-black leading-snug">{p.name}</h1>
          <BuyBox
            product={{ name: p.name, slug: p.slug, image: p.images[0]?.url ?? null }}
            variants={variants}
          />
          {p.description && (
            <div className="border-t border-line pt-4">
              <h2 className="mb-2 font-black">الوصف</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink/85">{p.description}</p>
            </div>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-black">ممكن يعجبك</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
