"use client";

// ورقة الطلب (/admin/print/?id=...): مقاس A5، تتلصق على الكيس قبل ما يمشي مع المندوب.
// فيها الشعار، بيانات الزبون، الأصناف، والمبلغ اللي ياخذه المندوب.

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRpc } from "@/lib/use-rpc";
import { useStoreSettings } from "@/lib/store-settings";
import { formatLYD, toNumber } from "@/lib/money";
import { displayPhone } from "@/lib/libyan-phone";
import { adminOrderHref } from "@/lib/links";
import { Logo } from "../../Logo";
import { PrinterIcon } from "../../Icons";
import { fmtDate } from "../AdminUI";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Order = {
  id: string; number: number; customer_name: string; phone: string; city_name: string; address: string; notes: string;
  subtotal: number; delivery_fee: number; discount: number; total: number; payment_status: string; created_at: string;
  items: { id: string; productName: string; variantName: string; unitPrice: number; quantity: number }[];
} | null;

export function PrintOrderView() {
  const id = useSearchParams().get("id") ?? "";
  const { data: o, error, loading, reload } = useRpc<Order>(id ? "admin_order" : null, { p_id: id });
  const settings = useStoreSettings();

  // الصفحة تفتح جاهزة للطباعة
  useEffect(() => {
    if (!o) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [o]);

  if (!id) return <NotFound />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!o) return <NotFound text={texts.admin.order.notFound} />;

  const t = texts.admin.print;
  const paid = o.payment_status === "paid";

  return (
    <div className="mx-auto max-w-[148mm] bg-white p-6 text-[13px] text-black print:max-w-none print:p-0">
      <style>{"@page { size: A5; margin: 8mm; }"}</style>

      <div className="mb-4 flex gap-2 print:hidden">
        <button onClick={() => window.print()} className="btn-primary"><PrinterIcon /> {t.button}</button>
        <Link href={adminOrderHref(o.id)} className="btn-ghost">{t.back}</Link>
      </div>

      <header className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
        <div className="min-w-0">
          <Logo compact />
          {(settings.phone || settings.whatsapp) && (
            <p className="text-[11px]" dir="ltr">{settings.phone || settings.whatsapp}</p>
          )}
        </div>
        <div className="shrink-0 text-left">
          <p className="text-xl font-black">{fill(t.order, { number: o.number })}</p>
          <p className="text-[11px]">{fmtDate(o.created_at, true)}</p>
        </div>
      </header>

      <section className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-black/30 py-3">
        <span className="font-bold">{t.customer}</span><span className="font-black">{o.customer_name}</span>
        <span className="font-bold">{t.phone}</span><span dir="ltr" className="text-right text-base font-black">{displayPhone(o.phone)}</span>
        <span className="font-bold">{t.address}</span><span>{o.city_name} — {o.address}</span>
        {o.notes && <><span className="font-bold">{t.notes}</span><span>{o.notes}</span></>}
      </section>

      <table className="my-3 w-full">
        <thead>
          <tr className="border-b border-black text-right">
            <th className="py-1">{t.item}</th>
            <th className="py-1 text-center">{t.qty}</th>
            <th className="py-1 text-left">{t.price}</th>
          </tr>
        </thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.id} className="border-b border-black/15">
              <td className="py-1.5">{i.productName}{i.variantName && ` (${i.variantName})`}</td>
              <td className="py-1.5 text-center">{i.quantity}</td>
              <td className="py-1.5 text-left">{formatLYD(i.unitPrice * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mr-auto w-56 space-y-1">
        <Row k={t.subtotal} v={formatLYD(o.subtotal)} />
        <Row k={t.delivery} v={formatLYD(o.delivery_fee)} />
        {toNumber(o.discount) > 0 && <Row k={t.discount} v={`- ${formatLYD(o.discount)}`} />}
        <Row k={t.total} v={formatLYD(o.total)} />
      </section>

      <div className="mt-4 rounded-lg border-2 border-black p-3 text-center">
        <p className="text-sm font-bold">{t.collect}</p>
        <p className="text-2xl font-black">{paid ? t.paid : formatLYD(o.total)}</p>
      </div>

      <p className="mt-4 text-center text-[11px]">{t.thanks}</p>
      <p className="mt-1 text-center text-[10px] text-muted">{t.legal}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span>{k}</span><span className="font-bold">{v}</span></div>;
}
