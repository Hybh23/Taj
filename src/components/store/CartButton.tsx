"use client";

// أيقونة السلة فوق، وعليها عدد الأصناف.

import { texts } from "@/texts";
import Link from "next/link";
import { useCart } from "../cart/CartProvider";
import { BagIcon } from "../Icons";

export function CartButton() {
  const { count, ready, lastAdded } = useCart();
  return (
    <Link href="/cart/" className="relative grid size-10 place-items-center rounded-full hover:bg-surface" aria-label={texts.header.cart}>
      <BagIcon className="size-6" />
      {ready && count > 0 && (
        <span
          key={lastAdded}
          className="absolute -top-0.5 -left-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold leading-5 text-white animate-[pulse_0.6s_ease-out_1]"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
