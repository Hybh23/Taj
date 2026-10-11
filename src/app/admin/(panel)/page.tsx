import Link from "next/link";
import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";
import { daysAgo, expiringBatches, lowStock, salesSummary } from "@/lib/report-queries";
import { ORDER_STATUS_LABEL } from "@/lib/order-labels";
import { Badge, Stat, fmtDate } from "@/components/admin/AdminUI";

export const metadata = { title: "الرئيسية" };

export default async function Dashboard() {
  const [today, month, newOrders, recent, expiring, low] = await Promise.all([
    salesSummary(daysAgo(0)),
    salesSummary(daysAgo(29)),
    db.order.count({ where: { status: "NEW" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    expiringBatches(60),
    lowStock(),
  ]);
  const expired = expiring.filter((b) => b.expired);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">الرئيسية</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="طلبات جديدة تستنى" value={newOrders} tone={newOrders ? "warn" : "default"} href="/admin/orders?status=NEW" />
        <Stat label="مبيعات اليوم" value={formatLYD(today.revenue)} />
        <Stat label="مبيعات آخر 30 يوم" value={formatLYD(month.revenue)} href="/admin/reports" />
        <Stat label="الربح آخر 30 يوم" value={formatLYD(month.profit)} href="/admin/reports" />
        <Stat label="صلاحيتها تخلص خلال 60 يوم" value={expiring.length - expired.length} tone={expiring.length ? "warn" : "default"} href="/admin/inventory" />
        <Stat label="دفعات منتهية الصلاحية" value={expired.length} tone={expired.length ? "danger" : "default"} href="/admin/inventory" />
        <Stat label="مخزون ناقص" value={low.length} tone={low.length ? "warn" : "default"} href="/admin/inventory" />
        <Stat label="طلبات آخر 30 يوم" value={month.orders} />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-black">آخر الطلبات</h2>
          <Link href="/admin/orders" className="text-sm font-bold text-brand">الكل</Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-6 text-center text-muted">ما فيش طلبات لسه</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-surface">
                  <span className="font-black">#{o.number}</span>
                  <span className="truncate">{o.customerName}</span>
                  <span className="hidden text-muted sm:inline">{o.cityName}</span>
                  <span className="ms-auto font-bold">{formatLYD(o.total)}</span>
                  <Badge tone={o.status === "NEW" ? "warn" : o.status === "CANCELLED" ? "danger" : "brand"}>{ORDER_STATUS_LABEL[o.status]}</Badge>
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
