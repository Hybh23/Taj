import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL } from "@/lib/order-labels";
import { displayPhone } from "@/lib/libyan-phone";
import { Badge, Empty, PageHeader, fmtDate, statusTone } from "@/components/admin/AdminUI";

export const metadata = { title: "الطلبات" };

const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];


export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const num = Number(q.replace("#", ""));

  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(q && {
      OR: [
        ...(Number.isInteger(num) && num > 0 ? [{ number: num }] : []),
        { customerName: { contains: q, mode: "insensitive" as const } },
        { phone: { contains: q.replace(/^0/, "") } },
      ],
    }),
  };
  const [orders, counts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { items: true } } } }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = Object.fromEntries(counts.map((c) => [c.status, c._count]));

  return (
    <div>
      <PageHeader title="الطلبات" />
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
        <Tab href="/admin/orders" on={!status}>الكل</Tab>
        {STATUSES.map((s) => (
          <Tab key={s} href={`/admin/orders?status=${s}`} on={status === s}>
            {ORDER_STATUS_LABEL[s]} {countOf[s] ? <span className="opacity-60">({countOf[s]})</span> : null}
          </Tab>
        ))}
      </div>
      <form className="mb-4">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="رقم الطلب، الاسم، أو رقم الموبايل" className="input max-w-sm bg-bg" />
      </form>
      {orders.length === 0 ? (
        <Empty>ما فيش طلبات</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface text-right text-xs text-muted">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">الزبون</th>
                <th className="p-3">المدينة</th>
                <th className="p-3">الإجمالي</th>
                <th className="p-3">الدفع</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-surface">
                  <td className="p-3 font-black"><Link href={`/admin/orders/${o.id}`}>#{o.number}</Link></td>
                  <td className="p-3">
                    <Link href={`/admin/orders/${o.id}`} className="block font-bold">{o.customerName}</Link>
                    <span dir="ltr" className="text-xs text-muted">{displayPhone(o.phone)}</span>
                  </td>
                  <td className="p-3 text-muted">{o.cityName}</td>
                  <td className="p-3 font-bold">{formatLYD(o.total)}<span className="block text-xs font-normal text-muted">{o._count.items} صنف</span></td>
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
