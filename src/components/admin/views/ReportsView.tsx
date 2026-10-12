"use client";

// التقارير: المبيعات، الربح، المبيعات اليومية، الأكثر مبيعاً، والطلبات حسب المدينة

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { PageHeader, Stat } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Reports = {
  revenue: number; orders: number; cancelled: number; profit: number; costCoverage: number;
  daily: { date: string; revenue: number; orders: number }[];
  top: { name: string; qty: number }[];
  byCity: { name: string; count: number }[];
};

const RANGES = { "7": "آخر 7 أيام", "30": "آخر 30 يوم", "90": "آخر 3 شهور", "365": "آخر سنة" } as const;

export function ReportsView() {
  const raw = useSearchParams().get("range") ?? "30";
  const range = (raw in RANGES ? raw : "30") as keyof typeof RANGES;
  const days = Number(range);
  const { data: r, error, reload } = useRpc<Reports>("admin_reports", { p_days: days });

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="التقارير" />
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(RANGES).map(([k, v]) => (
          <Link key={k} href={`/admin/reports/?range=${k}`} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${k === range ? "bg-ink text-white" : "bg-bg text-ink/70"}`}>{v}</Link>
        ))}
      </div>
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !r ? (
        <Loading />
      ) : (
        <Body r={r} days={days} />
      )}
    </div>
  );
}

function Body({ r, days }: { r: Reports; days: number }) {
  const maxRevenue = Math.max(1, ...r.daily.map((d) => d.revenue));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="المبيعات (بدون توصيل)" value={formatLYD(r.revenue)} />
        <Stat label="الربح" value={formatLYD(r.profit)} />
        <Stat label="عدد الطلبات" value={r.orders} />
        <Stat label="ملغي / مرجّع" value={r.cancelled} tone={r.cancelled ? "warn" : "default"} />
      </div>
      {r.costCoverage < 1 && (
        <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">
          الربح محسوب على {Math.round(r.costCoverage * 100)}% من الأصناف المباعة بس، لأن الباقي ما عندهش سعر شراء مسجل في الدفعة.
        </p>
      )}

      <section className="card p-4">
        <h2 className="mb-4 font-black">المبيعات اليومية {days > 30 && <span className="text-xs font-normal text-muted">(آخر 30 يوم)</span>}</h2>
        <div className="flex h-40 items-end gap-1" dir="ltr">
          {r.daily.map((d) => (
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
          {r.top.length === 0 ? <p className="p-6 text-center text-muted">ما فيش مبيعات</p> : (
            <ol className="divide-y divide-line text-sm">
              {r.top.map((t, i) => <li key={i} className="flex justify-between px-4 py-2.5"><span>{i + 1}. {t.name}</span><span className="font-bold">{t.qty}</span></li>)}
            </ol>
          )}
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 font-black">الطلبات حسب المدينة</h2>
          {r.byCity.length === 0 ? <p className="p-6 text-center text-muted">ما فيش طلبات</p> : (
            <ul className="divide-y divide-line text-sm">
              {r.byCity.map((c) => <li key={c.name} className="flex justify-between px-4 py-2.5"><span>{c.name}</span><span className="font-bold">{c.count}</span></li>)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
