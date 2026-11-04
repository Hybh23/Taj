"use client";

// قائمة المنتجات: بحث، تصفية بالقسم والحالة، ومتوفر ولا خالص

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminProductHref } from "@/lib/links";
import { Badge, Empty, PageHeader } from "../AdminUI";
import { ProductImage } from "../../store/ProductCard";
import { ErrorBox, Loading } from "../../DataState";

type Row = {
  id: string; name: string; category: string; status: "active" | "hidden"; image: string | null;
  variantCount: number; minPrice: number; maxPrice: number; availableCount: number;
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
      <PageHeader title={texts.admin.products.title} action={{ href: "/admin/products/new/", label: texts.admin.products.newProduct }} />
      <form key={q + cat + status} className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder={texts.admin.products.searchPlaceholder} className="input w-full bg-bg sm:max-w-xs" />
        <select name="cat" defaultValue={cat} className="input min-w-0 flex-1 bg-bg sm:w-auto sm:flex-none">
          <option value="">{texts.admin.products.allCategories}</option>
          {options?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={status ?? ""} className="input min-w-0 flex-1 bg-bg sm:w-auto sm:flex-none">
          <option value="">{texts.admin.products.allStatuses}</option>
          <option value="active">{texts.common.visible}</option>
          <option value="hidden">{texts.common.hidden}</option>
        </select>
        <button className="btn-ghost">{texts.admin.products.filter}</button>
      </form>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty>{texts.admin.products.empty} <Link href="/admin/products/new/" className="font-bold text-brand">{texts.admin.products.addFirst}</Link></Empty>
      ) : (
        <>
        {/* على الموبايل كل منتج سطر بصورته، من غير جدول يتقص */}
        <ul className="card divide-y divide-line md:hidden">
          {data.map((p) => {
            const price = p.minPrice === p.maxPrice ? formatLYD(p.minPrice) : `${formatLYD(p.minPrice)} – ${formatLYD(p.maxPrice)}`;
            return (
              <li key={p.id}>
                <Link href={adminProductHref(p.id)} className="flex items-center gap-3 p-3 active:bg-surface">
                  <span className="size-14 shrink-0 overflow-hidden rounded-xl border border-line">
                    <ProductImage src={p.image} alt="" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-bold leading-snug">{p.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {p.category}
                      {p.variantCount > 1 && `${fill(texts.admin.products.variantCount, { count: p.variantCount })}`}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-black whitespace-nowrap">{price}</span>
                      {p.availableCount < p.variantCount && (
                        <Badge tone={p.availableCount === 0 ? "danger" : "warn"}>
                          {p.availableCount === 0 ? texts.admin.products.soldOut : fill(texts.admin.products.partlyAvailable, { count: p.availableCount, total: p.variantCount })}
                        </Badge>
                      )}
                      {p.status !== "active" && <Badge tone="default">{texts.common.hidden}</Badge>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="card hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr><th className="p-3">{texts.admin.products.colProduct}</th><th className="p-3">{texts.admin.products.colCategory}</th><th className="p-3">{texts.admin.products.colPrice}</th><th className="p-3">{texts.admin.products.colStock}</th><th className="p-3">{texts.admin.products.colStatus}</th></tr>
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
                        {p.variantCount > 1 && <span className="text-xs text-muted">{fill(texts.admin.products.variantCount, { count: p.variantCount })}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="p-3 text-muted">{p.category}</td>
                  <td className="p-3 font-bold">{p.minPrice === p.maxPrice ? formatLYD(p.minPrice) : `${formatLYD(p.minPrice)} – ${formatLYD(p.maxPrice)}`}</td>
                  <td className="p-3">
                    <Badge tone={p.availableCount === 0 ? "danger" : p.availableCount < p.variantCount ? "warn" : "default"}>
                      {p.availableCount === 0 ? texts.admin.products.soldOut : p.availableCount < p.variantCount ? fill(texts.admin.products.partlyAvailable, { count: p.availableCount, total: p.variantCount }) : texts.admin.products.available}
                    </Badge>
                  </td>
                  <td className="p-3"><Badge tone={p.status === "active" ? "brand" : "default"}>{p.status === "active" ? texts.common.visible : texts.common.hidden}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
