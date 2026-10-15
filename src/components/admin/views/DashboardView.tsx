"use client";

// الرئيسية في لوحة التحكم: أرقام اليوم والشهر، تنبيهات المخزون، وآخر الطلبات

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminOrderHref, adminProductHref } from "@/lib/links";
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
  // اختياري: لو ملف الدوال القديم مازال في Supabase
  alerts?: {
    expiring: { productId: string; name: string; variantName: string; quantity: number; daysLeft: number }[];
    low: { productId: string; name: string; variantName: string; qty: number }[];
    waitingReady: number;
    pendingReviews: number;
  };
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

      {d.alerts && <Alerts a={d.alerts} />}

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

// التنبيهات: الحاجات اللي تحتاج تصرف توا، بأسمائها
function Alerts({ a }: { a: NonNullable<Dashboard["alerts"]> }) {
  const t = texts.admin.dashboard;
  const empty = !a.waitingReady && !a.pendingReviews && !a.expiring.length && !a.low.length;
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 font-black">{t.alerts}</h2>
      {empty ? (
        <p className="p-6 text-center text-muted">{t.noAlerts}</p>
      ) : (
        <div className="divide-y divide-line text-sm">
          {a.waitingReady > 0 && (
            <Link href="/admin/waiting/" className="block bg-brand-soft px-4 py-3 font-bold text-brand-strong hover:brightness-95">
              {fill(t.alertWaiting, { count: a.waitingReady })}
            </Link>
          )}
          {a.pendingReviews > 0 && (
            <Link href="/admin/reviews/" className="block px-4 py-3 font-bold hover:bg-surface">
              {fill(t.alertReviews, { count: a.pendingReviews })}
            </Link>
          )}
          {a.expiring.length > 0 && (
            <AlertList title={t.alertExpiring} tone="text-warn"
              rows={a.expiring.map((x) => ({ id: x.productId, name: x.name, sub: x.variantName, tag: fill(t.daysLeft, { days: x.daysLeft }) }))} />
          )}
          {a.low.length > 0 && (
            <AlertList title={t.alertLow} tone="text-danger"
              rows={a.low.map((x) => ({ id: x.productId, name: x.name, sub: x.variantName, tag: fill(t.qtyLeft, { count: x.qty }) }))} />
          )}
        </div>
      )}
    </section>
  );
}

function AlertList({ title, tone, rows }: { title: string; tone: string; rows: { id: string; name: string; sub: string; tag: string }[] }) {
  return (
    <div className="px-4 py-3">
      <p className="mb-1.5 font-bold">{title}</p>
      <ul className="space-y-1">
        {rows.map((r, i) => (
          <li key={i}>
            <Link href={adminProductHref(r.id)} className="flex items-center gap-2 hover:text-brand">
              <span className="truncate">{r.name}{r.sub && <span className="text-muted"> · {r.sub}</span>}</span>
              <span className={`ms-auto shrink-0 font-bold ${tone}`}>{r.tag}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
