"use client";

// في صفحة المنتج: السعر، اختيار الحجم أو الدرجة، الكمية، وزر «أضف للسلة».

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useState } from "react";
import { formatLYD } from "@/lib/money";
import { useCart } from "../cart/CartProvider";
import { CheckIcon, MinusIcon, PlusIcon } from "../Icons";
import { NotifyWhenAvailable } from "./NotifyWhenAvailable";

export type VariantDTO = { id: string; name: string; price: number; compareAt: number | null; stock: number };

export function AddToCartBox({
  product,
  variants,
}: {
  product: { name: string; slug: string; image: string | null };
  variants: VariantDTO[];
}) {
  const { add } = useCart();
  const firstAvailable = variants.find((v) => v.stock > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState(firstAvailable?.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === selectedId) ?? firstAvailable;
  if (!v) return null;

  const showPicker = variants.length > 1 || v.name;
  const max = Math.max(1, v.stock);

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-black">{formatLYD(v.price)}</span>
        {v.compareAt && <span className="text-lg text-muted line-through">{formatLYD(v.compareAt)}</span>}
      </div>

      {showPicker && (
        <div>
          <p className="label">{texts.productPage.option}</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  setSelectedId(x.id);
                  setQty(1);
                }}
                // الخيار الخالص ينضغط عادي، باش الزبون يقدر يطلب «خبروني لما يتوفر» عليه
                className={`rounded-xl border-2 px-4 py-2 text-sm font-bold transition ${x.stock === 0 ? "border-dashed text-muted line-through" : ""} ${
                  x.id === v.id ? "border-brand bg-brand-soft text-brand-strong" : "border-line hover:border-brand"
                }`}
              >
                {x.name || texts.common.defaultVariant}
              </button>
            ))}
          </div>
        </div>
      )}

      {v.stock > 0 ? (
        <>
          {v.stock <= 3 && <p className="text-sm font-bold text-warn">{fill(texts.productPage.onlyLeft, { count: v.stock })}</p>}
          <div className="flex gap-3">
            <div className="flex items-center rounded-xl border border-line">
              <button className="grid size-11 place-items-center" onClick={() => setQty((q) => Math.min(max, q + 1))} aria-label={texts.common.increase}>
                <PlusIcon />
              </button>
              <span className="w-8 text-center font-bold">{qty}</span>
              <button className="grid size-11 place-items-center" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={texts.common.decrease}>
                <MinusIcon />
              </button>
            </div>
            <button
              className="btn-primary flex-1 py-3 text-base"
              onClick={() => {
                add({ variantId: v.id, productName: product.name, variantName: v.name, slug: product.slug, image: product.image, price: v.price }, qty);
                setAdded(true);
              }}
            >
              {added ? <><CheckIcon /> {texts.productPage.added}</> : texts.productPage.addToCart}
            </button>
          </div>
          {added && (
            <Link href="/cart/" className="btn-ghost w-full">
              {texts.productPage.goToCart}
            </Link>
          )}
        </>
      ) : (
        <NotifyWhenAvailable key={v.id} variantId={v.id} />
      )}
    </div>
  );
}
