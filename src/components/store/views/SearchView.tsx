"use client";

// البحث (/search/?q=...): بالاسم، الماركة، الوسم، SKU أو الباركود

import { useSearchParams } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { SearchIcon } from "../../Icons";
import { ErrorBox, Loading } from "../../DataState";

export function SearchView() {
  const q = (useSearchParams().get("q") ?? "").slice(0, 80);
  const { data, error, reload } = useRpc<ProductCardDTO[]>("search_products", { p_q: q });
  return (
    <div className="space-y-5">
      <form className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted" />
        <input key={q} name="q" type="search" defaultValue={q} autoFocus={!q} placeholder="اسم المنتج، الماركة، أو الباركود" className="input rounded-full bg-surface py-3.5 pr-11 text-base" />
      </form>
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          {q && <p className="text-sm text-muted">{data.length} نتيجة لـ «{q}»</p>}
          <ProductGrid products={data} empty={q ? "ما لقيناش حاجة، جرّب كلمة ثانية" : "ما فيش منتجات لسه"} />
        </>
      )}
    </div>
  );
}
