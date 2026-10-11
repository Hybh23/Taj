import { listProducts, searchWhere } from "@/lib/product-queries";
import { ProductGrid } from "@/components/store/ProductCard";
import { SearchIcon } from "@/components/Icons";

export const metadata = { title: "بحث" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const products = await listProducts(searchWhere(q), 120);
  return (
    <div className="space-y-5">
      <form className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted" />
        <input name="q" type="search" defaultValue={q} autoFocus={!q} placeholder="اسم المنتج، الماركة، أو الباركود" className="input rounded-full bg-surface py-3.5 pr-11 text-base" />
      </form>
      {q && <p className="text-sm text-muted">{products.length} نتيجة لـ «{q}»</p>}
      <ProductGrid products={products} empty={q ? "ما لقيناش حاجة، جرّب كلمة ثانية" : "ما فيش منتجات لسه"} />
    </div>
  );
}
