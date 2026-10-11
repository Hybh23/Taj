import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";
import { dailySales, daysAgo, salesSummary, topProducts } from "@/lib/report-queries";
import { PageHeader, Stat } from "@/components/admin/AdminUI";

export const metadata = { title: "التقارير" };

const RANGES = { "7": "آخر 7 أيام", "30": "آخر 30 يوم", "90": "آخر 3 شهور", "365": "آخر سنة" } as const;

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams;
  const range = (typeof sp.range === "string" && sp.range in RANGES ? sp.range : "30") as keyof typeof RANGES;
  const days = Number(range);
  const from = daysAgo(days - 1);
  const [summary, top, daily, byCity, byStatus] = await Promise.all([
    salesSummary(from),
    topProducts(from, 15),
    dailySales(Math.min(days, 30)),
    db.order.groupBy({
      by: ["cityName"],
      where: { createdAt: { gte: from }, status: { notIn: ["CANCELLED", "RETURNED"] } },
      _count: true,
      orderBy: { _count: { cityName: "desc" } },
      take: 10,
    }),
    db.order.groupBy({ by: ["status"], where: { createdAt: { gte: from } }, _count: true }),
  ]);
  const cancelled = byStatus.filter((s) => s.status === "CANCELLED" || s.status === "RETURNED").reduce((n, s) => n + s._count, 0);
  const maxRevenue = Math.max(1, ...daily.map((d) => d.revenue));

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="التقارير" />
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(RANGES).map(([k, v]) => (
          <a key={k} href={`?range=${k}`} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${k === range ? "bg-ink text-white" : "bg-bg text-ink/70"}`}>{v}</a>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="المبيعات (بدون توصيل)" value={formatLYD(summary.revenue)} />
        <Stat label="الربح" value={formatLYD(summary.profit)} />
        <Stat label="عدد الطلبات" value={summary.orders} />
        <Stat label="ملغي / مرجّع" value={cancelled} tone={cancelled ? "warn" : "default"} />
      </div>
      {summary.costCoverage < 1 && (
        <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">
          الربح محسوب على {Math.round(summary.costCoverage * 100)}% من الأصناف المباعة بس، لأن الباقي ما عندهش سعر شراء مسجل في الدفعة.
        </p>
      )}

      <section className="card p-4">
        <h2 className="mb-4 font-black">المبيعات اليومية {days > 30 && <span className="text-xs font-normal text-muted">(آخر 30 يوم)</span>}</h2>
        <div className="flex h-40 items-end gap-1" dir="ltr">
          {daily.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
              <div className="rounded-t bg-brand/80 transition group-hover:bg-brand" style={{ height: `${(d.revenue / maxRevenue) * 100}%`, minHeight: d.revenue ? 3 : 0 }} />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-white group-hover:block" dir="rtl">
                {d.date.slice(5)} · {formatLYD(d.revenue)} · {d.orders} طلب
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 font-black">الأكثر مبيعاً</h2>
          {top.length === 0 ? <p className="p-6 text-center text-muted">ما فيش مبيعات</p> : (
            <ol className="divide-y divide-line text-sm">
              {top.map((t, i) => (
                <li key={i} className="flex justify-between px-4 py-2.5"><span>{i + 1}. {t.name}</span><span className="font-bold">{t.qty}</span></li>
              ))}
            </ol>
          )}
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 font-black">الطلبات حسب المدينة</h2>
          {byCity.length === 0 ? <p className="p-6 text-center text-muted">ما فيش طلبات</p> : (
            <ul className="divide-y divide-line text-sm">
              {byCity.map((c) => (
                <li key={c.cityName} className="flex justify-between px-4 py-2.5"><span>{c.cityName}</span><span className="font-bold">{c._count}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
