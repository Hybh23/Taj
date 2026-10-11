import Link from "next/link";
import { expiringBatches, inventoryValue, lowStock } from "@/lib/report-queries";
import { formatLYD } from "@/lib/money";
import { Badge, PageHeader, Stat, fmtDate } from "@/components/admin/AdminUI";

export const metadata = { title: "المخزون والصلاحية" };

export default async function InventoryPage() {
  const [expiring, low, value] = await Promise.all([expiringBatches(90), lowStock(), inventoryValue()]);
  const expired = expiring.filter((b) => b.expired);
  const soon = expiring.filter((b) => !b.expired);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="المخزون والصلاحية" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="قيمة المخزون (بسعر الشراء)" value={formatLYD(value)} />
        <Stat label="منتهية الصلاحية" value={expired.length} tone={expired.length ? "danger" : "default"} />
        <Stat label="تخلص خلال 90 يوم" value={soon.length} tone={soon.length ? "warn" : "default"} />
        <Stat label="مخزون ناقص" value={low.length} tone={low.length ? "warn" : "default"} />
      </div>

      <BatchTable title="منتهية الصلاحية — شيلها من الرف" rows={expired} tone="danger" empty="ما فيش حاجة منتهية" />
      <BatchTable title="صلاحيتها قربت تخلص — دير عليها عرض" rows={soon} tone="warn" empty="كل شي تمام" />

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 font-black">مخزون ناقص أو خالص</h2>
        {low.length === 0 ? (
          <p className="p-6 text-center text-muted">كل شي متوفر</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {low.map((l, i) => (
              <li key={i}>
                <Link href={`/admin/products/${l.productId}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-surface">
                  <span>{l.name}</span>
                  <Badge tone={l.qty === 0 ? "danger" : "warn"}>{l.qty === 0 ? "خالص" : `باقي ${l.qty}`}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

type Row = Awaited<ReturnType<typeof expiringBatches>>[number];

function BatchTable({ title, rows, tone, empty }: { title: string; rows: Row[]; tone: "danger" | "warn"; empty: string }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 font-black">{title}</h2>
      {rows.length === 0 ? (
        <p className="p-6 text-center text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {rows.map((b) => {
            const days = b.daysLeft;
            return (
              <li key={b.id}>
                <Link href={`/admin/products/${b.variant.product.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface">
                  <span className="flex-1">{b.variant.product.name}{b.variant.name && ` (${b.variant.name})`}</span>
                  <span className="text-muted">الكمية {b.quantity}</span>
                  <span className="text-muted">{fmtDate(b.expiresAt)}</span>
                  <Badge tone={tone}>{days < 0 ? `انتهت من ${-days} يوم` : `باقي ${days} يوم`}</Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
