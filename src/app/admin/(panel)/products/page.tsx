import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";
import { searchWhere } from "@/lib/product-queries";
import { sellableBatchWhere, sumQty } from "@/lib/stock-batches";
import { categoryOptions } from "@/lib/admin-dropdown-options";
import { Badge, Empty, PageHeader } from "@/components/admin/AdminUI";
import { ProductImage } from "@/components/store/ProductCard";

export const metadata = { title: "المنتجات" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const cat = typeof sp.cat === "string" ? sp.cat : "";
  const status = sp.status === "HIDDEN" || sp.status === "ACTIVE" ? sp.status : undefined;

  const where: Prisma.ProductWhereInput = {
    ...searchWhere(q),
    ...(cat && { OR: [{ categoryId: cat }, { category: { parentId: cat } }] }),
    ...(status && { status }),
  };
  if (q && cat) {
    // البحث وفلتر القسم الاثنين فيهم OR، فلازم نجمعهم بـ AND ولا واحد يمسح الثاني
    delete where.OR;
    where.AND = [searchWhere(q), { OR: [{ categoryId: cat }, { category: { parentId: cat } }] }];
  }

  const [products, categories] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: { include: { batches: { where: sellableBatchWhere(), select: { quantity: true } } } },
      },
    }),
    categoryOptions(),
  ]);

  return (
    <div>
      <PageHeader title="المنتجات" action={{ href: "/admin/products/new", label: "+ منتج جديد" }} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="بحث بالاسم، الماركة، SKU، الباركود" className="input max-w-xs bg-bg" />
        <select name="cat" defaultValue={cat} className="input w-auto bg-bg">
          <option value="">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ""} className="input w-auto bg-bg">
          <option value="">كل الحالات</option>
          <option value="ACTIVE">ظاهر</option>
          <option value="HIDDEN">مخفي</option>
        </select>
        <button className="btn-ghost">تصفية</button>
      </form>

      {products.length === 0 ? (
        <Empty>ما فيش منتجات. <Link href="/admin/products/new" className="font-bold text-brand">زيد أول منتج</Link></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr>
                <th className="p-3">المنتج</th>
                <th className="p-3">القسم</th>
                <th className="p-3">السعر</th>
                <th className="p-3">المخزون</th>
                <th className="p-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => {
                const stock = p.variants.reduce((n, v) => n + sumQty(v.batches), 0);
                const prices = p.variants.map((v) => Number(v.price));
                const min = Math.min(...prices);
                const max = Math.max(...prices);
                return (
                  <tr key={p.id} className="hover:bg-surface">
                    <td className="p-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="size-11 shrink-0 overflow-hidden rounded-lg border border-line">
                          <ProductImage src={p.images[0]?.url ?? null} alt="" />
                        </span>
                        <span>
                          <span className="block font-bold">{p.name}</span>
                          <span className="text-xs text-muted">{p.brand?.name ?? "—"}{p.variants.length > 1 && ` · ${p.variants.length} خيارات`}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="p-3 text-muted">{p.category.name}</td>
                    <td className="p-3 font-bold">{min === max ? formatLYD(min) : `${formatLYD(min)} – ${formatLYD(max)}`}</td>
                    <td className="p-3">
                      <Badge tone={stock === 0 ? "danger" : stock <= p.lowStockThreshold ? "warn" : "default"}>{stock}</Badge>
                    </td>
                    <td className="p-3">
                      <Badge tone={p.status === "ACTIVE" ? "brand" : "default"}>{p.status === "ACTIVE" ? "ظاهر" : "مخفي"}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
