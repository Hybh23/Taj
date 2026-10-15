"use client";

// «خبروني لما يتوفر»: يطلع مكان زر السلة لما الخيار خالص.
// الرقم يتسجل في stock_requests، وخالي يلقاه في لوحة التحكم ← «ينتظروا التوفر» أول ما يزيد دفعة.

import { texts } from "@/texts";
import { useState } from "react";
import { rpc } from "@/lib/supabase";
import { displayPhone, normalizeLibyanPhone } from "@/lib/libyan-phone";
import { KEYS, readStored, useStored, writeStored, type SavedCustomer } from "@/lib/device-storage";
import { BellIcon, CheckIcon } from "../Icons";

const NONE: string[] = [];

export function NotifyWhenAvailable({ variantId }: { variantId: string }) {
  const [asked, setAsked] = useStored<string[]>(KEYS.stockAlerts, NONE);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const done = Array.isArray(asked) && asked.includes(variantId);

  if (done) {
    return (
      <p className="flex items-center justify-center gap-2 rounded-xl bg-brand-soft p-3 text-center font-bold text-brand-strong">
        <CheckIcon /> {texts.productPage.notifyDone}
      </p>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const phone = normalizeLibyanPhone(String(new FormData(e.currentTarget).get("phone") ?? ""));
    if (!phone) return setError(texts.checkout.errPhone);
    setPending(true);
    setError("");
    try {
      await rpc("request_stock", { p_variant_id: variantId, p_phone: phone });
      setAsked((prev) => [variantId, ...(Array.isArray(prev) ? prev : [])].slice(0, 100));
      writeStored(KEYS.customer, { ...readStored<SavedCustomer>(KEYS.customer, {}), phone });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  const saved = readStored<SavedCustomer>(KEYS.customer, {});
  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-dashed border-line p-3">
      <p className="text-center font-bold text-muted">{texts.productPage.outOfStock}</p>
      <p className="flex items-center gap-1.5 font-black">
        <BellIcon className="size-5 text-brand" /> {texts.productPage.notifyTitle}
      </p>
      <p className="text-sm text-muted">{texts.productPage.notifyHelp}</p>
      <div className="flex gap-2">
        <input
          name="phone"
          className="input flex-1 text-left"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={saved.phone ? displayPhone(saved.phone) : ""}
          placeholder={texts.checkout.phonePlaceholder}
          aria-label={texts.productPage.notifyPhone}
          required
        />
        <button disabled={pending} className="btn-primary shrink-0 px-5">{texts.productPage.notifyButton}</button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </form>
  );
}
