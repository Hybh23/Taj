"use client";

// قائمة الطلبات: تصفية بالحالة، وبحث بالرقم أو الاسم أو الموبايل

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminOrderHref } from "@/lib/links";
import { displayPhone } from "@/lib/libyan-phone";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, type OrderStatus, type PaymentMethod } from "@/lib/order-labels";
import { Badge, Empty, PageHeader, fmtDate, statusTone } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Orders = {
  counts: Partial<Record<OrderStatus, number>>;
  orders: {
    id: string; number: number; customerName: string; phone: string; cityName: string; total: number;
    status: OrderStatus; paymentMethod: PaymentMethod; createdAt: string; itemCount: number;
  }[];
};

const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

export function OrdersView() {
  const sp = useSearchParams();
  const status = STATUSES.includes(sp.get("status") as OrderStatus) ? (sp.get("status") as OrderStatus) : null;
  const q = sp.get("q") ?? "";
  const { data, error, reload } = useRpc<Orders>("admin_orders", { p_status: status, p_q: q || null });

  return (
    <div>
      <PageHeader title={texts.admin.orders.title} />
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
        <Tab href="/admin/orders/" on={!status}>{texts.admin.orders.all}</Tab>
        {STATUSES.map((s) => (
          <Tab key={s} href={`/admin/orders/?status=${s}`} on={status === s}>
            {ORDER_STATUS_LABEL[s]} {data?.counts[s] ? <span className="opacity-60">({data.counts[s]})</span> : null}
          </Tab>
        ))}
      </div>
      <form className="mb-4">
        {status && <input type="hidden" name="status" value={status} />}
        <input key={q} name="q" defaultValue={q} placeholder={texts.admin.orders.searchPlaceholder} className="input max-w-sm bg-bg" />
      </form>
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.orders.length === 0 ? (
        <Empty>{texts.admin.orders.empty}</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr>
                <th className="p-3">#</th><th className="p-3">{texts.admin.orders.colCustomer}</th><th className="p-3">{texts.admin.orders.colCity}</th>
                <th className="p-3">{texts.admin.orders.colTotal}</th><th className="p-3">{texts.admin.orders.colPayment}</th><th className="p-3">{texts.admin.orders.colStatus}</th><th className="p-3">{texts.admin.orders.colDate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.orders.map((o) => (
                <tr key={o.id} className="hover:bg-surface">
                  <td className="p-3 font-black"><Link href={adminOrderHref(o.id)}>#{o.number}</Link></td>
                  <td className="p-3">
                    <Link href={adminOrderHref(o.id)} className="block font-bold">{o.customerName}</Link>
                    <span dir="ltr" className="text-xs text-muted">{displayPhone(o.phone)}</span>
                  </td>
                  <td className="p-3 text-muted">{o.cityName}</td>
                  <td className="p-3 font-bold">{formatLYD(o.total)}<span className="block text-xs font-normal text-muted">{fill(texts.admin.orders.itemCount, { count: o.itemCount })}</span></td>
                  <td className="p-3 text-xs">{PAYMENT_LABEL[o.paymentMethod]}</td>
                  <td className="p-3"><Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                  <td className="p-3 text-xs text-muted">{fmtDate(o.createdAt, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Tab({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ${on ? "bg-ink text-white" : "bg-bg text-ink/70 hover:bg-line"}`}>
      {children}
    </Link>
  );
}
