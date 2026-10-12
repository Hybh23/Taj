"use client";

// زر + الصغير على بطاقة المنتج (يظهر بس للمنتج اللي عنده خيار واحد).

import { texts } from "@/texts";
import { useState } from "react";
import { useCart, type CartLine } from "../cart/CartProvider";
import { CheckIcon, PlusIcon } from "../Icons";

export function QuickAddButton({ line }: { line: Omit<CartLine, "quantity"> }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        add(line);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className={`grid size-9 shrink-0 place-items-center rounded-full transition ${done ? "bg-brand text-white" : "bg-brand-soft text-brand hover:bg-brand hover:text-white"}`}
      aria-label={texts.productCard.addToCart}
    >
      {done ? <CheckIcon className="size-4" /> : <PlusIcon />}
    </button>
  );
}
