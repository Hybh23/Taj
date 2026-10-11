import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL } from "@/lib/order-labels";
import { getSettings } from "@/lib/store-settings";
import { waLink } from "@/lib/libyan-phone";
import { CheckIcon, WhatsAppIcon } from "@/components/Icons";

export const metadata = { title: "تم استلام طلبك", robots: { index: false } };

export default async function OrderPage({ params }: PageProps<"/order/[token]">) {
  const { token } = await params;
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { items: true } });
  if (!order) notFound();
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-lg space-y-5 py-6">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-brand text-white">
          <CheckIcon className="size-8" />
        </div>
        <h1 className="text-2xl font-black">وصلنا طلبك</h1>
        <p className="mt-1 text-muted">رقم الطلب <span className="font-black text-ink">#{order.number}</span> — بنكلموك قريب للتأكيد.</p>
      </div>

      <div className="card divide-y divide-line">
        <div className="flex justify-between p-4 text-sm">
          <span className="text-muted">الحالة</span>
          <span className="rounded-full bg-brand-soft px-3 py-0.5 font-bold text-brand-strong">{ORDER_STATUS_LABEL[order.status]}</span>
        </div>
        <ul className="space-y-2 p-4 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-2">
              <span>{i.productName}{i.variantName && ` (${i.variantName})`} × {i.quantity}</span>
              <span className="shrink-0">{formatLYD(Number(i.unitPrice) * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">التوصيل إلى {order.cityName}</span><span>{formatLYD(order.deliveryFee)}</span></div>
          <div className="flex justify-between"><span className="text-muted">طريقة الدفع</span><span>{PAYMENT_LABEL[order.paymentMethod]}</span></div>
          <div className="flex justify-between pt-1 text-base font-black"><span>الإجمالي</span><span>{formatLYD(order.total)}</span></div>
        </div>
      </div>

      {settings.whatsapp && (
        <a href={waLink(settings.whatsapp, `السلام عليكم، بخصوص طلبي رقم #${order.number}`)} target="_blank" rel="noreferrer" className="btn w-full bg-[#25D366] py-3 text-white hover:brightness-95">
          <WhatsAppIcon /> تواصل معانا على واتساب
        </a>
      )}
    </div>
  );
}
