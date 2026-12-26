"use client";

// «كمّل الدفع» في صفحة الطلب، للطلب اللي حالته «ينتظر الدفع».
// سداد وادفعلي: رقم الموبايل (وسنة الميلاد لسداد) ← كود يوصله ← يكتبه ← ندفعوا.
// البطاقة: نمشوه لصفحة Plutu، وبعدها يرجع لهني بـ ?pay=ok ولا fail ولا cancel.
// الكلام مع Plutu كله في الدالة plutu-pay، هني بس الفورم.

import { useState } from "react";
import { fill, texts } from "@/texts";
import { rpc } from "@/lib/supabase";
import { formatLYD } from "@/lib/money";
import { callPlutu, isOnline, paymentOptions, type OnlineMethod } from "@/lib/payment-methods";
import { useStoreSettings } from "@/lib/store-settings";
import { KEYS, useStored, type SavedCustomer } from "@/lib/device-storage";
import { displayPhone } from "@/lib/libyan-phone";
import type { PaymentMethod } from "@/lib/order-labels";

const T = texts.pay;
const NO_CUSTOMER: SavedCustomer = {};

export function PaymentBox({ token, total, method, onPaid }: { token: string; total: number; method: PaymentMethod; onPaid: () => void }) {
  const online = paymentOptions(useStoreSettings()).filter((o) => isOnline(o.method));
  const [choice, setChoice] = useState<OnlineMethod | null>(isOnline(method) ? method : null);
  const current = choice ?? (online[0]?.method as OnlineMethod | undefined) ?? null;
  const [saved] = useStored<SavedCustomer>(KEYS.customer, NO_CUSTOMER);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const run = (label: string, fn: () => Promise<void>) => async () => {
    setBusy(label);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const sendCode = (f: FormData) =>
    run(T.working, async () => {
      const r = await callPlutu({
        action: "verify",
        token,
        method: current,
        mobile: String(f.get("mobile") ?? ""),
        birthYear: Number(f.get("birthYear") ?? 0),
      });
      setSentTo(r.mobile ?? "");
    })();

  const confirm = (f: FormData) =>
    run(T.working, async () => {
      await callPlutu({ action: "confirm", token, code: String(f.get("code") ?? "") });
      onPaid();
    })();

  const card = run(T.redirecting, async () => {
    const r = await callPlutu({ action: "card", token });
    if (r.redirectUrl) window.location.assign(r.redirectUrl);
  });

  const cod = run(T.working, async () => {
    if (!confirm_(T.orCodConfirm)) return;
    await rpc("order_pay_cod", { p_token: token });
    onPaid();
  });

  return (
    <section className="card space-y-4 border-brand p-4">
      <div>
        <h2 className="text-lg font-black">{T.title}</h2>
        <p className="mt-1 text-sm text-muted">{fill(T.intro, { total: formatLYD(total) })}</p>
      </div>

      {online.length > 1 && (
        <fieldset className="flex flex-wrap gap-2" disabled={!!busy}>
          <legend className="sr-only">{T.method}</legend>
          {online.map((o) => (
            <label key={o.method} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-bold has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
              <input
                type="radio"
                name="payMethod"
                className="sr-only"
                checked={current === o.method}
                onChange={() => {
                  setChoice(o.method as OnlineMethod);
                  setSentTo(null);
                  setError("");
                }}
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      )}

      {current === "local_card" && (
        <div className="space-y-2">
          <p className="text-sm text-muted">{T.cardHint}</p>
          <button onClick={card} disabled={!!busy} className="btn-primary w-full py-3 text-base">{T.card}</button>
        </div>
      )}

      {(current === "sadad" || current === "edfali") && !sentTo && (
        <form
          key={current}
          onSubmit={(e) => {
            e.preventDefault();
            sendCode(new FormData(e.currentTarget));
          }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <label className={current === "sadad" ? "" : "sm:col-span-2"}>
            <span className="label">{T.mobile}</span>
            <input
              name="mobile"
              className="input text-left"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={saved.phone ? displayPhone(saved.phone) : ""}
              required
            />
            {current === "sadad" && <span className="mt-1 block text-xs text-muted">{T.sadadMobileHint}</span>}
          </label>
          {current === "sadad" && (
            <label>
              <span className="label">{T.birthYear}</span>
              <input name="birthYear" className="input text-left" dir="ltr" inputMode="numeric" placeholder="1990" pattern="(19|20)[0-9]{2}" required />
              <span className="mt-1 block text-xs text-muted">{T.birthYearHint}</span>
            </label>
          )}
          <button disabled={!!busy} className="btn-primary sm:col-span-2">{T.sendCode}</button>
        </form>
      )}

      {(current === "sadad" || current === "edfali") && sentTo && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            confirm(new FormData(e.currentTarget));
          }}
          className="space-y-3"
        >
          <p className="text-sm font-bold text-brand">{fill(T.codeSent, { mobile: sentTo })}</p>
          <label className="block">
            <span className="label">{T.code}</span>
            <input
              name="code"
              className="input text-center text-2xl tracking-[0.5em]"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={current === "sadad" ? 6 : 4}
              pattern={current === "sadad" ? "[0-9]{6}" : "[0-9]{4}"}
              required
              autoFocus
            />
          </label>
          <button disabled={!!busy} className="btn-primary w-full py-3 text-base">{fill(T.payNow, { total: formatLYD(total) })}</button>
          <button type="button" onClick={() => setSentTo(null)} disabled={!!busy} className="w-full text-sm font-bold text-brand">{T.resend}</button>
        </form>
      )}

      {busy && <p role="status" className="text-sm font-bold text-brand">{busy}</p>}
      {error && <p role="alert" className="rounded-lg bg-brand-soft p-2.5 text-sm font-bold text-brand-strong">{error}</p>}

      <button onClick={cod} disabled={!!busy} className="w-full border-t border-line pt-3 text-sm font-bold text-muted underline-offset-4 hover:underline">
        {T.orCod}
      </button>
    </section>
  );
}

// confirm متاع المتصفح باسم ثاني، باش ما يتلخبطش مع دالة التأكيد بالكود اللي فوق
function confirm_(message: string) {
  return window.confirm(message);
}
