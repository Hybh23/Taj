"use client";

// صفحة إتمام الطلب: بيانات الزبون، المدينة، طريقة الدفع، وملخص الطلب.
// الطلب يتسجل بدالة place_order في Supabase، وهي اللي تحسب الأسعار وتخصم المخزون.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { normalizeLibyanPhone } from "@/lib/libyan-phone";
import { orderHref } from "@/lib/links";
import { PAYMENT_OPTIONS } from "@/lib/payment-methods";
import { useCart } from "./CartProvider";
import { ErrorBox, Loading } from "../DataState";

type City = { id: string; name: string; fee: number; time: string };
type Region = { name: string; cities: City[] };

export function CheckoutForm() {
  const { lines, ready, subtotal, clear } = useCart();
  const router = useRouter();
  const regions = useRpc<Region[]>("get_delivery");
  const [cityId, setCityId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  if (!ready || (!regions.data && !regions.error)) return <Loading />;
  if (regions.error) return <ErrorBox message={regions.error} onRetry={regions.reload} />;
  if (lines.length === 0 && !done) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 font-bold">السلة فاضية</p>
        <Link href="/" className="btn-primary">ارجع للمتجر</Link>
      </div>
    );
  }

  const city = regions.data!.flatMap((r) => r.cities).find((c) => c.id === cityId);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("customerName") ?? "").trim();
    const phone = normalizeLibyanPhone(String(f.get("phone") ?? ""));
    const address = String(f.get("address") ?? "").trim();
    // نفس الفحص موجود في place_order. هني بس باش الزبون يشوف الخطأ جنب الخانة
    const errs: Record<string, string> = {};
    if (name.length < 2) errs.customerName = "اكتب اسمك";
    if (!phone) errs.phone = "رقم الموبايل غير صحيح (مثال: 0912345678)";
    if (!cityId) errs.cityId = "اختار المدينة";
    if (address.length < 4) errs.address = "اكتب العنوان بالتفصيل";
    setFieldErrors(errs);
    setError("");
    if (Object.keys(errs).length) return;

    setPending(true);
    try {
      const res = await rpc<{ token: string; number: number }>("place_order", {
        p_customer_name: name,
        p_phone: phone,
        p_city_id: cityId,
        p_address: address,
        p_notes: String(f.get("notes") ?? ""),
        p_payment_method: String(f.get("paymentMethod") ?? "cod"),
        p_items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      setDone(true);
      clear();
      router.replace(orderHref(res.token));
    } catch (e) {
      setError((e as Error).message);
      setPending(false);
    }
  }

  const fe = fieldErrors;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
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
              {regions.data!.map((r) => (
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
          <Field label="ملاحظات (اختياري)">
            <textarea name="notes" className="input min-h-20" maxLength={500} />
          </Field>
        </fieldset>

        <fieldset className="card space-y-2 p-4">
          <legend className="px-1 font-black">طريقة الدفع</legend>
          {PAYMENT_OPTIONS.map((p) => (
            <label
              key={p.method}
              className={`flex items-center gap-3 rounded-xl border p-3 ${p.enabled ? "cursor-pointer border-line has-[:checked]:border-brand has-[:checked]:bg-brand-soft" : "border-dashed border-line opacity-55"}`}
            >
              <input type="radio" name="paymentMethod" value={p.method} disabled={!p.enabled} defaultChecked={p.method === "cod"} className="accent-[var(--brand)]" />
              <span className="font-bold">{p.label}</span>
              <span className="ms-auto text-xs text-muted">{p.hint}</span>
            </label>
          ))}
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
        {error && <p className="rounded-lg bg-danger-soft p-2.5 text-sm font-bold text-danger">{error}</p>}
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
