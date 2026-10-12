"use client";

// الرئيسية في لوحة التحكم: أرقام اليوم والشهر، تنبيهات المخزون، وآخر الطلبات

import { texts } from "@/texts";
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
      <h1 className="text-2xl font-black">{texts.admin.dashboard.title}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={texts.admin.dashboard.newOrders} value={d.newOrders} tone={d.newOrders ? "warn" : "default"} href="/admin/orders/?status=new" />
        <Stat label={texts.admin.dashboard.today} value={formatLYD(d.today)} />
        <Stat label={texts.admin.dashboard.month} value={formatLYD(d.month)} href="/admin/reports/" />
        <Stat label={texts.admin.dashboard.monthProfit} value={formatLYD(d.monthProfit)} href="/admin/reports/" />
        <Stat label={texts.admin.dashboard.expiringSoon} value={d.expiringSoon} tone={d.expiringSoon ? "warn" : "default"} href="/admin/inventory/" />
        <Stat label={texts.admin.dashboard.expired} value={d.expired} tone={d.expired ? "danger" : "default"} href="/admin/inventory/" />
        <Stat label={texts.admin.dashboard.lowStock} value={d.lowStock} tone={d.lowStock ? "warn" : "default"} href="/admin/inventory/" />
        <Stat label={texts.admin.dashboard.monthOrders} value={d.monthOrders} />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-black">{texts.admin.dashboard.recentOrders}</h2>
          <Link href="/admin/orders/" className="text-sm font-bold text-brand">{texts.admin.dashboard.all}</Link>
        </div>
        {d.recent.length === 0 ? (
          <p className="p-6 text-center text-muted">{texts.admin.dashboard.noOrders}</p>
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
