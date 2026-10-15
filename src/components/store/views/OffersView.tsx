"use client";

// صفحة العروض (/offers/): كل منتج عليه تخفيض شغّال، التخفيض الأكبر أول

import { texts } from "@/texts";
import { useRpc } from "@/lib/use-rpc";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { ErrorBox, Loading } from "../../DataState";

export function OffersView() {
  const { data, error, reload } = useRpc<ProductCardDTO[]>("get_offers");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">{texts.offersPage.title}</h1>
      {error ? <ErrorBox message={error} onRetry={reload} /> : !data ? <Loading /> : <ProductGrid products={data} empty={texts.offersPage.empty} />}
    </div>
  );
}
