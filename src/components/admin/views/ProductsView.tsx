"use client";

// قائمة المنتجات: بحث، تصفية بالقسم والحالة، والمخزون

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminProductHref } from "@/lib/links";
import { Badge, Empty, PageHeader } from "../AdminUI";
import { ProductImage } from "../../store/ProductCard";
import { ErrorBox, Loading } from "../../DataState";

type Row = {
  id: string; name: string; brand: string | null; category: string; status: "active" | "hidden"; image: string | null;
  variantCount: number; minPrice: number; maxPrice: number; stock: number; lowStockThreshold: number;
};
type Options = { categories: { id: string; name: string }[] };

export function ProductsView() {
  const sp = useSearchParams();
  const q = sp.get("q") ?? "";
  const cat = sp.get("cat") ?? "";
  const status = sp.get("status") === "active" || sp.get("status") === "hidden" ? sp.get("status") : "";
  const { data, error, reload } = useRpc<Row[]>("admin_products", { p_q: q || null, p_category: cat || null, p_status: status || null });
  const options = useRpc<Options>("admin_form_options").data;

  return (
    <div>
      <PageHeader title="المنتجات" action={{ href: "/admin/products/new/", label: "+ منتج جديد" }} />
      <form key={q + cat + status} className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="بحث بالاسم، الماركة، SKU، الباركود" className="input max-w-xs bg-bg" />
        <select name="cat" defaultValue={cat} className="input w-auto bg-bg">
          <option value="">كل الأقسام</option>
          {options?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={status ?? ""} className="input w-auto bg-bg">
          <option value="">كل الحالات</option>
          <option value="active">ظاهر</option>
          <option value="hidden">مخفي</option>
        </select>
        <button className="btn-ghost">تصفية</button>
      </form>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty>ما فيش منتجات. <Link href="/admin/products/new/" className="font-bold text-brand">زيد أول منتج</Link></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr><th className="p-3">المنتج</th><th className="p-3">القسم</th><th className="p-3">السعر</th><th className="p-3">المخزون</th><th className="p-3">الحالة</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((p) => (
                <tr key={p.id} className="hover:bg-surface">
                  <td className="p-3">
                    <Link href={adminProductHref(p.id)} className="flex items-center gap-3">
                      <span className="size-11 shrink-0 overflow-hidden rounded-lg border border-line">
                        <ProductImage src={p.image} alt="" />
                      </span>
                      <span>
                        <span className="block font-bold">{p.name}</span>
                        <span className="text-xs text-muted">{p.brand ?? "—"}{p.variantCount > 1 && ` · ${p.variantCount} خيارات`}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="p-3 text-muted">{p.category}</td>
                  <td className="p-3 font-bold">{p.minPrice === p.maxPrice ? formatLYD(p.minPrice) : `${formatLYD(p.minPrice)} – ${formatLYD(p.maxPrice)}`}</td>
                  <td className="p-3"><Badge tone={p.stock === 0 ? "danger" : p.stock <= p.lowStockThreshold ? "warn" : "default"}>{p.stock}</Badge></td>
                  <td className="p-3"><Badge tone={p.status === "active" ? "brand" : "default"}>{p.status === "active" ? "ظاهر" : "مخفي"}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
