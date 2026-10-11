import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatLYD, toNumber } from "@/lib/money";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL } from "@/lib/order-labels";
import { displayPhone, waLink } from "@/lib/libyan-phone";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Badge, fmtDate, statusTone } from "@/components/admin/AdminUI";
import { WhatsAppIcon } from "@/components/Icons";
import { updateOrder } from "../../../actions/order-actions";

export const metadata = { title: "طلب" };

const PAYMENT_STATUS = { PENDING: "لم يُدفع", PAID: "مدفوع", FAILED: "فشل", REFUNDED: "مسترجع" } as const;

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const o = await db.order.findUnique({
    where: { id },
    include: { items: { include: { variant: { select: { product: { select: { id: true } } } } } } },
  });
  if (!o) notFound();

  const confirmText = [
    `السلام عليكم ${o.customerName}، معاكم محل تاج.`,
    `بخصوص طلبكم رقم #${o.number}:`,
    ...o.items.map((i) => `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity}`),
    `الإجمالي مع التوصيل: ${formatLYD(o.total)}`,
    `العنوان: ${o.cityName} — ${o.address}`,
    "نأكدوا الطلب؟",
  ].join("\n");

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/orders" className="text-sm font-bold text-muted">→ الطلبات</Link>
        <h1 className="text-2xl font-black">طلب #{o.number}</h1>
        <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
        <span className="text-sm text-muted">{fmtDate(o.createdAt, true)}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_320px]">
        <section className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr><th className="p-3">الصنف</th><th className="p-3">الكمية</th><th className="p-3">السعر</th><th className="p-3">المجموع</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {o.items.map((i) => (
                <tr key={i.id}>
                  <td className="p-3">
                    {i.variant ? <Link href={`/admin/products/${i.variant.product.id}`} className="font-bold hover:text-brand">{i.productName}</Link> : <span className="font-bold">{i.productName}</span>}
                    {i.variantName && <span className="block text-xs text-muted">{i.variantName}</span>}
                  </td>
                  <td className="p-3">{i.quantity}</td>
                  <td className="p-3">{formatLYD(i.unitPrice)}</td>
                  <td className="p-3 font-bold">{formatLYD(toNumber(i.unitPrice) * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 border-t border-line p-4 text-sm">
            <Row k="المجموع" v={formatLYD(o.subtotal)} />
            <Row k={`التوصيل (${o.cityName})`} v={formatLYD(o.deliveryFee)} />
            {toNumber(o.discount) > 0 && <Row k="خصم" v={`- ${formatLYD(o.discount)}`} />}
            <div className="flex justify-between pt-1 text-base font-black"><span>الإجمالي</span><span>{formatLYD(o.total)}</span></div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card space-y-2 p-4 text-sm">
            <h2 className="font-black">الزبون</h2>
            <p className="font-bold">{o.customerName}</p>
            <p dir="ltr" className="text-right">{displayPhone(o.phone)}</p>
            <p className="text-muted">{o.cityName} — {o.address}</p>
            {o.notes && <p className="rounded-lg bg-warn-soft p-2 text-warn">ملاحظة الزبون: {o.notes}</p>}
            <div className="flex gap-2 pt-1">
              <a href={waLink(o.phone, confirmText)} target="_blank" rel="noreferrer" className="btn flex-1 bg-[#25D366] text-white"><WhatsAppIcon /> تأكيد بواتساب</a>
              <a href={`tel:+${o.phone}`} className="btn-ghost">اتصال</a>
            </div>
          </section>

          <ActionForm action={updateOrder} className="card space-y-3 p-4">
            <input type="hidden" name="id" value={o.id} />
            <div>
              <label className="label">حالة الطلب</label>
              <select name="status" defaultValue={o.status} className="input">
                {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <p className="mt-1 text-xs text-muted">الإلغاء أو الإرجاع يرجّع الكميات للمخزون تلقائي.</p>
            </div>
            <div>
              <label className="label">الدفع: {PAYMENT_LABEL[o.paymentMethod]}</label>
              <select name="paymentStatus" defaultValue={o.paymentStatus} className="input">
                {Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">ملاحظة داخلية</label>
              <textarea name="adminNote" defaultValue={o.adminNote} className="input min-h-20" placeholder="رقم الشحنة، ملاحظات المندوب…" />
            </div>
            <Submit className="btn-primary w-full">حفظ</Submit>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted">{k}</span><span>{v}</span></div>;
}
