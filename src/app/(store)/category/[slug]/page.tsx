import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { listProducts } from "@/lib/product-queries";
import { ProductGrid } from "@/components/store/ProductCard";

const SORTS = {
  new: { label: "الأحدث", orderBy: { createdAt: "desc" } },
  name: { label: "الاسم", orderBy: { name: "asc" } },
} as const;

export async function generateMetadata({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const c = await db.category.findUnique({ where: { slug }, select: { name: true } });
  return { title: c?.name ?? "قسم" };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const sortKey = (typeof sp.sort === "string" && sp.sort in SORTS ? sp.sort : "new") as keyof typeof SORTS;

  const category = await db.category.findUnique({
    where: { slug },
    include: {
      parent: { select: { name: true, slug: true } },
      children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!category || !category.isActive) notFound();

  // القسم الرئيسي يعرض منتجاته ومنتجات الأقسام اللي تحته
  const siblings = category.parentId
    ? await db.category.findMany({ where: { parentId: category.parentId, isActive: true }, orderBy: { sortOrder: "asc" } })
    : category.children;
  const ids = [category.id, ...category.children.map((c) => c.id)];
  const products = await listProducts({ categoryId: { in: ids } }, 120, SORTS[sortKey].orderBy);

  const parent = category.parent ?? { name: category.name, slug: category.slug };

  return (
    <div className="space-y-4">
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-brand">الرئيسية</Link>
        <span className="mx-1.5">/</span>
        {category.parent ? (
          <>
            <Link href={`/category/${category.parent.slug}`} className="hover:text-brand">{category.parent.name}</Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">{category.name}</span>
          </>
        ) : (
          <span className="text-ink">{category.name}</span>
        )}
      </nav>
      <h1 className="text-2xl font-black">{category.name}</h1>

      {siblings.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <Chip href={`/category/${parent.slug}`} on={!category.parentId}>الكل</Chip>
          {siblings.map((s) => (
            <Chip key={s.id} href={`/category/${s.slug}`} on={s.id === category.id}>
              {s.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{products.length} منتج</span>
        <div className="flex gap-1">
          {Object.entries(SORTS).map(([k, s]) => (
            <Link key={k} href={`?sort=${k}`} className={`rounded-lg px-2.5 py-1 font-bold ${k === sortKey ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}>
              {s.label}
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
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-bold transition ${on ? "border-brand bg-brand text-white" : "border-line hover:border-brand"}`}
    >
      {children}
    </Link>
  );
}
