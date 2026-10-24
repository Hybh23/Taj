"use client";

// صفحة السلة: الأصناف، تعديل الكمية، والمجموع.

import { texts } from "@/texts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { rpc } from "@/lib/supabase";
import { productHref } from "@/lib/links";
import { formatLYD } from "@/lib/money";
import { useCart } from "./CartProvider";
import { ProductImage } from "../store/ProductCard";
import { MinusIcon, PlusIcon, TrashIcon, BagIcon } from "../Icons";

type FreshLine = {
  variantId: string;
  available: boolean;
  stock: number;
  price: number;
  productName: string;
  variantName: string;
  slug: string;
  image: string | null;
};

export function CartView() {
  const { lines, ready, subtotal, setQty, remove, replace } = useCart();
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [stock, setStock] = useState<Record<string, number>>({});
  const synced = useRef(false);

  // أول ما تتفتح السلة نجيب الأسعار والكميات الحالية من السيرفر،
  // لأن السعر ممكن يكون تبدل أو المنتج خلص من وقت ما الزبون زاده
  useEffect(() => {
    if (!ready || synced.current || lines.length === 0) return;
    synced.current = true;
    rpc<FreshLine[]>("get_cart", { p_variant_ids: lines.map((l) => l.variantId) }).then((fresh) => {
      const map = new Map(fresh.map((f) => [f.variantId, f]));
      setUnavailable(new Set(lines.filter((l) => !map.get(l.variantId)?.available).map((l) => l.variantId)));
      setStock(Object.fromEntries(fresh.map((f) => [f.variantId, f.stock])));
      replace(
        lines.map((l) => {
          const f = map.get(l.variantId);
          if (!f) return l;
          return { ...l, price: f.price, productName: f.productName, variantName: f.variantName, slug: f.slug, image: f.image, quantity: f.available ? Math.min(l.quantity, f.stock) : l.quantity };
        }),
      );
    });
  }, [ready, lines, replace]);

  if (!ready) return <div className="h-64" />;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-surface text-muted">
          <BagIcon className="size-10" />
        </div>
        <p className="text-lg font-bold">{texts.cart.empty}</p>
        <Link href="/" className="btn-primary">{texts.cart.startShopping}</Link>
      </div>
    );
  }

  const blocked = lines.some((l) => unavailable.has(l.variantId));
  const validSubtotal = lines.filter((l) => !unavailable.has(l.variantId)).reduce((n, l) => n + l.price * l.quantity, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <h1 className="mb-4 text-2xl font-black">{texts.cart.title}</h1>
        <ul className="divide-y divide-line">
          {lines.map((l) => {
            const out = unavailable.has(l.variantId);
            const max = Math.min(20, stock[l.variantId] ?? 20);
            return (
              <li key={l.variantId} className="flex gap-3 py-4">
                <Link href={productHref(l.slug)} className="size-20 shrink-0 overflow-hidden rounded-xl border border-line">
                  <ProductImage src={l.image} alt={l.productName} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={productHref(l.slug)} className="line-clamp-2 text-sm font-bold">{l.productName}</Link>
                  {l.variantName && <span className="text-xs text-muted">{l.variantName}</span>}
                  {out && <span className="text-xs font-bold text-danger">{texts.cart.unavailable}</span>}
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="flex items-center rounded-lg border border-line">
                      <button className="grid size-11 place-items-center disabled:opacity-30" disabled={out || l.quantity >= max} onClick={() => setQty(l.variantId, l.quantity + 1)} aria-label={texts.common.increase}><PlusIcon /></button>
                      <span className="w-7 text-center text-sm font-bold">{l.quantity}</span>
                      <button className="grid size-11 place-items-center" onClick={() => setQty(l.variantId, l.quantity - 1)} aria-label={texts.common.decrease}><MinusIcon /></button>
                    </div>
                    <span className="font-black">{formatLYD(l.price * l.quantity)}</span>
                  </div>
                </div>
                <button onClick={() => remove(l.variantId)} className="-m-2.5 grid size-11 shrink-0 place-items-center self-start text-muted hover:text-danger" aria-label={texts.cart.remove}><TrashIcon /></button>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="card h-fit space-y-3 p-4 lg:sticky lg:top-20">
        <div className="flex justify-between text-sm"><span className="text-muted">{texts.cart.subtotal}</span><span className="font-bold">{formatLYD(blocked ? validSubtotal : subtotal)}</span></div>
        <p className="text-xs text-muted">{texts.cart.deliveryNote}</p>
        <Link href={blocked ? "#" : "/checkout/"} aria-disabled={blocked} className={`btn-primary w-full py-3 text-base ${blocked ? "pointer-events-none opacity-50" : ""}`}>
          {texts.cart.checkout}
        </Link>
      </aside>
    </div>
  );
}
