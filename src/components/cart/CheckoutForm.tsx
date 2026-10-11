"use client";

// صفحة إتمام الطلب: بيانات الزبون، المدينة، طريقة الدفع، وملخص الطلب.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { placeOrder, type CheckoutState } from "@/app/(store)/checkout-actions";
import { formatLYD } from "@/lib/money";
import type { PAYMENT_OPTIONS } from "@/lib/payment-methods";
import { useCart } from "./CartProvider";

type City = { id: string; name: string; fee: number; time: string };

export function CheckoutForm({
  regions,
  payments,
}: {
  regions: { name: string; cities: City[] }[];
  payments: typeof PAYMENT_OPTIONS;
}) {
  const { lines, ready, subtotal, clear } = useCart();
  const router = useRouter();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const [cityId, setCityId] = useState("");
  const city = regions.flatMap((r) => r.cities).find((c) => c.id === cityId);

  // ننفذ هذا مرة وحدة بس لكل طلب. clear() يغيّر السلة، ولو ما حطيتش الشرط يعاود يشتغل بلا نهاية
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!state.token || handled.current === state.token) return;
    handled.current = state.token;
    clear();
    router.replace(`/order/${state.token}`);
  }, [state.token, clear, router]);

  if (!ready) return <div className="h-64" />;
  if (lines.length === 0 && !state.token) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 font-bold">السلة فاضية</p>
        <Link href="/" className="btn-primary">ارجع للمتجر</Link>
      </div>
    );
  }

  const fe = state.fieldErrors ?? {};
  const items = JSON.stringify(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })));

  return (
    <form
      className="grid gap-6 lg:grid-cols-[1fr_360px]"
      onSubmit={(e) => {
        // ما نستعملش action={...}: React يفضّي الفورم بعد الإرسال، والزبون يخسر كل اللي كتبه لو غلط في الرقم
        e.preventDefault();
        if (pending) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="items" value={items} />
      <div className="space-y-5">
        <h1 className="text-2xl font-black">إتمام الطلب</h1>

        <fieldset className="card space-y-4 p-4">
          <legend className="px-1 font-black">بياناتك</legend>
          <Field label="الاسم" error={fe.customerName}>
            <input name="customerName" className="input" autoComplete="name" required maxLength={80} />
          </Field>
          <Field label="رقم الموبايل" error={fe.phone}>
            <input name="phone" className="input text-left" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="091 234 5678" required />
          </Field>
        </fieldset>

        <fieldset className="card space-y-4 p-4">
          <legend className="px-1 font-black">التوصيل</legend>
          <Field label="المدينة" error={fe.cityId}>
            <select name="cityId" className="input" value={cityId} onChange={(e) => setCityId(e.target.value)} required>
              <option value="">اختار المدينة</option>
              {regions.map((r) => (
                <optgroup key={r.name} label={r.name}>
                  {r.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {formatLYD(c.fee)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {city?.time && <p className="-mt-2 text-xs text-muted">مدة التوصيل المتوقعة: {city.time}</p>}
          <Field label="العنوان بالتفصيل" error={fe.address}>
            <input name="address" className="input" placeholder="المنطقة، الشارع، أقرب معلم" required maxLength={300} />
          </Field>
          <Field label="ملاحظات (اختياري)" error={fe.notes}>
            <textarea name="notes" className="input min-h-20" maxLength={500} />
          </Field>
        </fieldset>

        <fieldset className="card space-y-2 p-4">
          <legend className="px-1 font-black">طريقة الدفع</legend>
          {payments.map((p) => (
            <label
              key={p.method}
              className={`flex items-center gap-3 rounded-xl border p-3 ${p.enabled ? "cursor-pointer border-line has-[:checked]:border-brand has-[:checked]:bg-brand-soft" : "border-dashed border-line opacity-55"}`}
            >
              <input type="radio" name="paymentMethod" value={p.method} disabled={!p.enabled} defaultChecked={p.method === "CASH_ON_DELIVERY"} className="accent-[var(--brand)]" />
              <span className="font-bold">{p.label}</span>
              <span className="ms-auto text-xs text-muted">{p.hint}</span>
            </label>
          ))}
          {fe.paymentMethod && <p className="text-sm text-danger">{fe.paymentMethod}</p>}
        </fieldset>
      </div>

      <aside className="card h-fit space-y-3 p-4 lg:sticky lg:top-20">
        <h2 className="font-black">ملخص الطلب</h2>
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-2">
              <span className="line-clamp-1">
                {l.productName}
                {l.variantName && ` (${l.variantName})`} × {l.quantity}
              </span>
              <span className="shrink-0">{formatLYD(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-line pt-3 text-sm">
          <Row k="المجموع" v={formatLYD(subtotal)} />
          <Row k="التوصيل" v={city ? formatLYD(city.fee) : "اختار المدينة"} />
          <div className="flex justify-between pt-1 text-base font-black">
            <span>الإجمالي</span>
            <span>{formatLYD(subtotal + (city?.fee ?? 0))}</span>
          </div>
        </div>
        {state.error && <p className="rounded-lg bg-danger-soft p-2.5 text-sm font-bold text-danger">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full py-3 text-base">
          {pending ? "جاري الإرسال…" : "أكّد الطلب"}
        </button>
        <p className="text-center text-xs text-muted">بنكلموك على رقمك باش نأكدوا الطلب قبل الشحن.</p>
      </aside>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{k}</span>
      <span>{v}</span>
    </div>
  );
}
