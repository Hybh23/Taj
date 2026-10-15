"use client";

// زر القلب: يزيد المنتج للمفضلة أو يشيله. المفضلة محفوظة في موبايل الزبون.

import { texts } from "@/texts";
import { useFavorites } from "@/lib/device-storage";
import { HeartIcon } from "../Icons";

export function FavoriteButton({ productId, className = "" }: { productId: string; className?: string }) {
  const { has, toggle, ready } = useFavorites();
  const on = ready && has(productId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        toggle(productId);
      }}
      aria-pressed={on}
      aria-label={on ? texts.favoritesPage.remove : texts.favoritesPage.add}
      className={`grid size-11 place-items-center rounded-full transition active:scale-90 ${on ? "text-danger" : "text-ink/70 hover:text-danger"} ${className}`}
    >
      <HeartIcon filled={on} className="size-[22px]" />
    </button>
  );
}
