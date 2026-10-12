"use client";

// الرئيسية في لوحة التحكم: أرقام اليوم والشهر، تنبيهات المخزون، وآخر الطلبات

import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminOrderHref } from "@/lib/links";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/order-labels";
import { Badge, Stat, fmtDate, statusTone } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Dashboard = {
  newOrders: number;
  today: number;
  month: number;
  monthOrders: number;
  monthProfit: number;
  expiringSoon: number;
  expired: number;
  lowStock: number;
  recent: { id: string; number: number; customerName: string; cityName: string; total: number; status: OrderStatus; createdAt: string }[];
};

export function DashboardView() {
  const { data: d, error, reload } = useRpc<Dashboard>("admin_dashboard");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!d) return <Loading />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">الرئيسية</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="طلبات جديدة تستنى" value={d.newOrders} tone={d.newOrders ? "warn" : "default"} href="/admin/orders/?status=new" />
        <Stat label="مبيعات اليوم" value={formatLYD(d.today)} />
        <Stat label="مبيعات آخر 30 يوم" value={formatLYD(d.month)} href="/admin/reports/" />
        <Stat label="الربح آخر 30 يوم" value={formatLYD(d.monthProfit)} href="/admin/reports/" />
        <Stat label="صلاحيتها تخلص خلال 60 يوم" value={d.expiringSoon} tone={d.expiringSoon ? "warn" : "default"} href="/admin/inventory/" />
        <Stat label="دفعات منتهية الصلاحية" value={d.expired} tone={d.expired ? "danger" : "default"} href="/admin/inventory/" />
        <Stat label="مخزون ناقص" value={d.lowStock} tone={d.lowStock ? "warn" : "default"} href="/admin/inventory/" />
        <Stat label="طلبات آخر 30 يوم" value={d.monthOrders} />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-black">آخر الطلبات</h2>
          <Link href="/admin/orders/" className="text-sm font-bold text-brand">الكل</Link>
        </div>
        {d.recent.length === 0 ? (
          <p className="p-6 text-center text-muted">ما فيش طلبات لسه</p>
        ) : (
          <ul className="divide-y divide-line">
            {d.recent.map((o) => (
              <li key={o.id}>
                <Link href={adminOrderHref(o.id)} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-surface">
                  <span className="font-black">#{o.number}</span>
                  <span className="truncate">{o.customerName}</span>
                  <span className="hidden text-muted sm:inline">{o.cityName}</span>
                  <span className="ms-auto font-bold">{formatLYD(o.total)}</span>
                  <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                  <span className="hidden text-xs text-muted md:inline">{fmtDate(o.createdAt, true)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
