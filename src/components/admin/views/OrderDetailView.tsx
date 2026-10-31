"use client";

// صفحة الطلب (/admin/orders/view/?id=...): الأصناف، الزبون، رسائل واتساب، الطباعة، وتغيير الحالة

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD, toNumber } from "@/lib/money";
import { adminPrintHref, adminProductHref, orderHref } from "@/lib/links";
import { absoluteUrl } from "@/lib/site";
import { displayPhone, waLink } from "@/lib/libyan-phone";
import {
  ORDER_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL,
  type OrderStatus, type PaymentMethod, type PaymentStatus,
} from "@/lib/order-labels";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { Badge, fmtDate, statusTone } from "../AdminUI";
import { PrinterIcon, WhatsAppIcon } from "../../Icons";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Order = {
  id: string; number: number; customer_name: string; phone: string; city_name: string; address: string; notes: string;
  subtotal: number; delivery_fee: number; discount: number; total: number;
  payment_method: PaymentMethod; payment_status: PaymentStatus; status: OrderStatus; admin_note: string; created_at: string;
  public_token: string; payment_ref: string;
  items: { id: string; productName: string; variantName: string; unitPrice: number; quantity: number; productId: string | null }[];
} | null;

export function OrderDetailView() {
  const id = useSearchParams().get("id") ?? "";
  const { data: o, error, loading, reload } = useRpc<Order>(id ? "admin_order" : null, { p_id: id });

  if (!id) return <NotFound />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!o) return <NotFound text={texts.admin.order.notFound} />;

  const confirmText = [
    fill(texts.admin.order.whatsapp.greeting, { name: o.customer_name }),
    fill(texts.admin.order.whatsapp.about, { number: o.number }),
    ...o.items.map((i) => `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity}`),
    fill(texts.admin.order.whatsapp.total, { total: formatLYD(o.total) }),
    fill(texts.admin.order.whatsapp.address, { city: o.city_name, address: o.address }),
    texts.admin.order.whatsapp.question,
  ].join("\n");
  // رابط صفحة الطلب عند الزبون: يتابع منه، وبعد التسليم يقيّم منه
  const values = { name: o.customer_name, number: o.number, city: o.city_name, total: formatLYD(o.total), link: absoluteUrl(orderHref(o.public_token)) };
  // رسائل باقي المراحل (التأكيد عنده زره الأخضر فوق)
  const messages = [
    { label: texts.admin.order.msgShipped, text: fill(texts.admin.order.shippedMessage, values) },
    { label: texts.admin.order.msgDelivered, text: fill(texts.admin.order.deliveredMessage, values) },
  ];

  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      await rpc("admin_update_order", {
        p_id: o.id,
        p_status: str(form, "status"),
        p_payment_status: str(form, "paymentStatus"),
        p_admin_note: str(form, "adminNote"),
      });
      return texts.admin.order.updated;
    });

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/orders/" className="text-sm font-bold text-muted">{texts.admin.order.back}</Link>
        <h1 className="text-2xl font-black">{fill(texts.admin.order.title, { number: o.number })}</h1>
        <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
        <span className="text-sm text-muted">{fmtDate(o.created_at, true)}</span>
        <Link href={adminPrintHref(o.id)} target="_blank" className="btn-ghost ms-auto"><PrinterIcon /> {texts.admin.order.print}</Link>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_320px]">
        <section className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr><th className="p-3">{texts.admin.order.colItem}</th><th className="p-3">{texts.admin.order.colQty}</th><th className="p-3">{texts.admin.order.colPrice}</th><th className="p-3">{texts.admin.order.colTotal}</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {o.items.map((i) => (
                <tr key={i.id}>
                  <td className="p-3">
                    {i.productId ? (
                      <Link href={adminProductHref(i.productId)} className="font-bold hover:text-brand">{i.productName}</Link>
                    ) : (
                      <span className="font-bold">{i.productName}</span>
                    )}
                    {i.variantName && <span className="block text-xs text-muted">{i.variantName}</span>}
                  </td>
                  <td className="p-3">{i.quantity}</td>
                  <td className="p-3">{formatLYD(i.unitPrice)}</td>
                  <td className="p-3 font-bold">{formatLYD(i.unitPrice * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 border-t border-line p-4 text-sm">
            <Row k={texts.admin.order.subtotal} v={formatLYD(o.subtotal)} />
            <Row k={fill(texts.admin.order.deliveryTo, { city: o.city_name })} v={formatLYD(o.delivery_fee)} />
            {toNumber(o.discount) > 0 && <Row k={texts.admin.order.discount} v={`- ${formatLYD(o.discount)}`} />}
            <div className="flex justify-between pt-1 text-base font-black"><span>{texts.admin.order.total}</span><span>{formatLYD(o.total)}</span></div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card space-y-2 p-4 text-sm">
            <h2 className="font-black">{texts.admin.order.customer}</h2>
            <p className="font-bold">{o.customer_name}</p>
            <p dir="ltr" className="text-right">{displayPhone(o.phone)}</p>
            <p className="text-muted">{o.city_name} — {o.address}</p>
            {o.notes && <p className="rounded-lg bg-warn-soft p-2 text-warn">{fill(texts.admin.order.customerNote, { note: o.notes })}</p>}
            <div className="flex gap-2 pt-1">
              <a href={waLink(o.phone, confirmText)} target="_blank" rel="noreferrer" className="btn flex-1 bg-whatsapp text-white"><WhatsAppIcon /> {texts.admin.order.confirmWhatsapp}</a>
              <a href={`tel:+${o.phone}`} className="btn-ghost">{texts.admin.order.call}</a>
            </div>
          </section>

          <section className="card space-y-2 p-4 text-sm">
            <h2 className="font-black">{texts.admin.order.messages}</h2>
            {messages.map((m) => (
              <a key={m.label} href={waLink(o.phone, m.text)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 font-bold hover:border-whatsapp hover:bg-whatsapp/5">
                <WhatsAppIcon className="size-5 text-[#1DA851]" /> {m.label}
              </a>
            ))}
          </section>

          <ActionForm action={save} onSuccess={reload} className="card space-y-3 p-4">
            <div>
              <label className="label">{texts.admin.order.status}</label>
              <select name="status" defaultValue={o.status} className="input">
                {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <p className="mt-1 text-xs text-muted">{texts.admin.order.statusNote}</p>
            </div>
            <div>
              <label className="label">{fill(texts.admin.order.payment, { method: PAYMENT_LABEL[o.payment_method] })}</label>
              <select name="paymentStatus" defaultValue={o.payment_status} className="input">
                {Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {o.payment_ref && <p className="mt-1 text-xs text-muted" dir="auto">{fill(texts.admin.payments.ref, { ref: o.payment_ref })}</p>}
            </div>
            <div>
              <label className="label">{texts.admin.order.adminNote}</label>
              <textarea name="adminNote" defaultValue={o.admin_note} className="input min-h-20" placeholder={texts.admin.order.adminNotePlaceholder} />
            </div>
            <Submit className="btn-primary w-full">{texts.common.save}</Submit>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted">{k}</span><span>{v}</span></div>;
}
