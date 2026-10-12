"use client";

// المخزون والصلاحية: قيمة المخزون، المنتهي، اللي قرب يخلص، والناقص

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { adminProductHref } from "@/lib/links";
import { Badge, PageHeader, Stat, fmtDate } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Expiring = { id: string; productId: string; name: string; variantName: string; quantity: number; expiresAt: string; daysLeft: number };
type Inventory = { value: number; expiring: Expiring[]; low: { productId: string; name: string; variantName: string; qty: number }[] };

const label = (name: string, variant: string) => (variant ? `${name} (${variant})` : name);

export function InventoryView() {
  const { data, error, reload } = useRpc<Inventory>("admin_inventory");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const expired = data.expiring.filter((b) => b.daysLeft <= 0);
  const soon = data.expiring.filter((b) => b.daysLeft > 0);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title={texts.admin.inventory.title} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={texts.admin.inventory.value} value={formatLYD(data.value)} />
        <Stat label={texts.admin.inventory.expired} value={expired.length} tone={expired.length ? "danger" : "default"} />
        <Stat label={texts.admin.inventory.soon} value={soon.length} tone={soon.length ? "warn" : "default"} />
        <Stat label={texts.admin.inventory.low} value={data.low.length} tone={data.low.length ? "warn" : "default"} />
      </div>

      <BatchTable title={texts.admin.inventory.expiredTitle} rows={expired} tone="danger" empty={texts.admin.inventory.expiredEmpty} />
      <BatchTable title={texts.admin.inventory.soonTitle} rows={soon} tone="warn" empty={texts.admin.inventory.soonEmpty} />

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 font-black">{texts.admin.inventory.lowTitle}</h2>
        {data.low.length === 0 ? (
          <p className="p-6 text-center text-muted">{texts.admin.inventory.lowEmpty}</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {data.low.map((l, i) => (
              <li key={i}>
                <Link href={adminProductHref(l.productId)} className="flex items-center justify-between px-4 py-2.5 hover:bg-surface">
                  <span>{label(l.name, l.variantName)}</span>
                  <Badge tone={l.qty === 0 ? "danger" : "warn"}>{l.qty === 0 ? texts.admin.inventory.soldOut : fill(texts.admin.inventory.left, { count: l.qty })}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function BatchTable({ title, rows, tone, empty }: { title: string; rows: Expiring[]; tone: "danger" | "warn"; empty: string }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 font-black">{title}</h2>
      {rows.length === 0 ? (
        <p className="p-6 text-center text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {rows.map((b) => (
            <li key={b.id}>
              <Link href={adminProductHref(b.productId)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface">
                <span className="flex-1">{label(b.name, b.variantName)}</span>
                <span className="text-muted">{fill(texts.admin.inventory.quantity, { count: b.quantity })}</span>
                <span className="text-muted">{fmtDate(b.expiresAt)}</span>
                <Badge tone={tone}>{b.daysLeft <= 0 ? fill(texts.admin.inventory.expiredAgo, { days: -b.daysLeft }) : fill(texts.admin.inventory.daysLeft, { days: b.daysLeft })}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
