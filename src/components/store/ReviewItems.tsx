"use client";

// تقييم المنتجات في صفحة الطلب، بعد ما يتسلم. كل منتج نجوم وكلمتين.
// التقييم يتسجل بدالة submit_review، وما يبانش في المتجر لين نوافق عليه من لوحة التحكم.

import { texts } from "@/texts";
import { useState } from "react";
import { rpc } from "@/lib/supabase";
import { ProductImage } from "./ProductCard";
import { StarPicker } from "./Stars";
import { CheckIcon } from "../Icons";

export type ReviewableItem = { productId: string; productName: string; slug: string; image: string | null; reviewed: boolean };

export function ReviewItems({ token, items, onDone }: { token: string; items: ReviewableItem[]; onDone: () => void }) {
  return (
    <section className="card space-y-4 p-4">
      <div>
        <h2 className="font-black">{texts.orderPage.reviewTitle}</h2>
        <p className="text-sm text-muted">{texts.orderPage.reviewHelp}</p>
      </div>
      <ul className="divide-y divide-line">
        {items.map((i) => (
          <ReviewOne key={i.productId} token={token} item={i} onDone={onDone} />
        ))}
      </ul>
    </section>
  );
}

function ReviewOne({ token, item, onDone }: { token: string; item: ReviewableItem; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return setError(texts.errors.review_rating_required);
    setPending(true);
    setError("");
    try {
      await rpc("submit_review", {
        p_token: token,
        p_product_id: item.productId,
        p_rating: rating,
        p_body: String(new FormData(e.currentTarget).get("body") ?? ""),
      });
      setSent(true);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <li className="space-y-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-line">
          <ProductImage src={item.image} alt={item.productName} />
        </div>
        <p className="flex-1 text-sm font-bold">{item.productName}</p>
        {(item.reviewed || sent) && (
          <span className="flex items-center gap-1 text-sm font-bold text-brand"><CheckIcon className="size-4" /> {texts.orderPage.reviewDone}</span>
        )}
      </div>
      {!item.reviewed && !sent && (
        <form onSubmit={submit} className="space-y-2">
          <StarPicker value={rating} onChange={setRating} />
          <textarea name="body" className="input min-h-16 text-sm" maxLength={1000} placeholder={texts.orderPage.reviewPlaceholder} />
          {error && <p className="text-sm text-danger">{error}</p>}
          <button disabled={pending} className="btn-primary w-full">{texts.orderPage.reviewSubmit}</button>
        </form>
      )}
      {sent && <p className="text-sm text-muted">{texts.orderPage.reviewThanks}</p>}
    </li>
  );
}
