"use client";

// صفحة الطلب (/order/?token=...): الزبون يوصلها بعد ما يأكد، والرابط عشوائي ما يتخمنش.
// الصفحة تحفظ الطلب في «طلباتي» على الموبايل هذا.

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRpc } from "@/lib/use-rpc";
import { useStoreSettings } from "@/lib/store-settings";
import { rememberOrder } from "@/lib/device-storage";
import { formatLYD } from "@/lib/money";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, type OrderStatus, type PaymentMethod, type PaymentStatus } from "@/lib/order-labels";
import { PaymentBox } from "../PaymentBox";
import { waLink } from "@/lib/libyan-phone";
import { CheckIcon, WhatsAppIcon } from "../../Icons";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Order = {
  number: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cityName: string;
  deliveryFee: number;
  total: number;
  items: { productName: string; variantName: string; unitPrice: number; quantity: number }[];
} | null;

export function OrderView() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  // راجع من صفحة البطاقة متاع Plutu
  const payResult = params.get("pay");
  const valid = /^[0-9a-f-]{36}$/i.test(token);
  const { data: order, error, loading, reload } = useRpc<Order>(valid ? "get_order" : null, { p_token: token });
  const settings = useStoreSettings();

  // الطلب موجود = نحفظوه في «طلباتي» (حتى لو الزبون فتح الرابط من رسالة الواتساب)
  useEffect(() => {
    if (order) rememberOrder(token);
  }, [order, token]);

  if (!valid) return <NotFound text={texts.orderPage.notFound} />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!order) return <NotFound text={texts.orderPage.notFound} />;

  const delivered = order.status === "delivered";
  const awaiting = order.status === "awaiting_payment";
  const payMessage =
    order.paymentStatus === "paid" && payResult === "ok" ? texts.pay.paid
    : awaiting && payResult === "cancel" ? texts.pay.cancelled
    : awaiting && payResult === "fail" ? texts.pay.failed
    : null;

  return (
    <div className="mx-auto max-w-lg space-y-5 py-6">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-brand text-white">
          <CheckIcon className="size-8" />
        </div>
        <h1 className="text-2xl font-black">{delivered ? texts.orderPage.delivered : texts.orderPage.received}</h1>
        <p className="mt-1 text-muted">
          {texts.orderPage.orderNumber} <span className="font-black text-ink">#{order.number}</span> {!delivered && !awaiting && texts.orderPage.willCall}
        </p>
      </div>

      {payMessage && (
        <p role="status" className={`rounded-xl p-3 text-center text-sm font-bold ${order.paymentStatus === "paid" ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger"}`}>
          {payMessage}
        </p>
      )}

      {awaiting && <PaymentBox token={token} total={order.total} method={order.paymentMethod} onPaid={reload} />}

      <div className="card divide-y divide-line">
        <div className="flex justify-between p-4 text-sm">
          <span className="text-muted">{texts.orderPage.status}</span>
          <span className="rounded-full bg-brand-soft px-3 py-0.5 font-bold text-brand-strong">{ORDER_STATUS_LABEL[order.status]}</span>
        </div>
        <ul className="space-y-2 p-4 text-sm">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-2">
              <span>
                {i.productName}
                {i.variantName && ` (${i.variantName})`} × {i.quantity}
              </span>
              <span className="shrink-0">{formatLYD(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">{fill(texts.orderPage.deliveryTo, { city: order.cityName })}</span><span>{formatLYD(order.deliveryFee)}</span></div>
          <div className="flex justify-between"><span className="text-muted">{texts.orderPage.paymentMethod}</span><span>{PAYMENT_LABEL[order.paymentMethod]}{order.paymentStatus === "paid" && ` · ${texts.paymentStatus.paid}`}</span></div>
          <div className="flex justify-between pt-1 text-base font-black"><span>{texts.orderPage.total}</span><span>{formatLYD(order.total)}</span></div>
        </div>
      </div>

      {settings.whatsapp && (
        <a
          href={waLink(settings.whatsapp, fill(texts.orderPage.whatsappMessage, { number: order.number }))}
          target="_blank"
          rel="noreferrer"
          className="btn w-full bg-whatsapp py-3 text-white hover:brightness-95"
        >
          <WhatsAppIcon /> {texts.orderPage.contactWhatsapp}
        </a>
      )}
      <Link href="/my-orders/" className="btn-ghost w-full">{texts.orderPage.allMyOrders}</Link>
    </div>
  );
}
