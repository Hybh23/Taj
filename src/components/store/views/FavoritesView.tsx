"use client";

// المفضلة (/favorites/): المنتجات اللي الزبون حط عليها ♡. الأرقام محفوظة في موبايله،
// والأسعار والتوفر نجيبوهم من قاعدة البيانات توا (باش يكونوا صح ديما)

import { texts } from "@/texts";
import { useFavorites } from "@/lib/device-storage";
import { useRpc } from "@/lib/use-rpc";
import type { ProductCardDTO } from "@/lib/types";
import { ProductGrid } from "../ProductCard";
import { ErrorBox, Loading } from "../../DataState";

export function FavoritesView() {
  const { ids, ready } = useFavorites();
  const { data, error, reload } = useRpc<ProductCardDTO[]>(ready && ids.length ? "get_cards" : null, { p_ids: ids });
  // اللي شاله من المفضلة يختفي توا من غير ما نستنوا الجلب
  const shown = (data ?? []).filter((p) => ids.includes(p.id));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">{texts.favoritesPage.title}</h1>
        <p className="mt-1 text-sm text-muted">{texts.favoritesPage.help}</p>
      </div>
      {!ready ? (
        <Loading />
      ) : ids.length === 0 ? (
        <p className="py-16 text-center text-muted">{texts.favoritesPage.empty}</p>
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <ProductGrid products={shown} empty={texts.favoritesPage.empty} />
      )}
    </div>
  );
}
