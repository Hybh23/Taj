import "server-only";

// الأرقام اللي تظهر في الرئيسية والتقارير والمخزون في لوحة التحكم.

import type { OrderStatus } from "@prisma/client";
import { db } from "./db";
import { toNumber } from "./money";
import { sellableBatchWhere, sumQty } from "./stock-batches";

const COUNTED: OrderStatus[] = ["NEW", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED"];

export function daysAgo(n: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export async function salesSummary(from: Date, to = new Date()) {
  const where = { createdAt: { gte: from, lte: to }, status: { in: COUNTED } };
  const [agg, items] = await Promise.all([
    db.order.aggregate({ where, _count: true, _sum: { total: true, subtotal: true, deliveryFee: true } }),
    db.orderItem.findMany({ where: { order: where }, select: { unitPrice: true, unitCost: true, quantity: true } }),
  ]);
  let cost = 0;
  let costedRevenue = 0;
  for (const i of items) {
    if (i.unitCost == null) continue;
    cost += toNumber(i.unitCost) * i.quantity;
    costedRevenue += toNumber(i.unitPrice) * i.quantity;
  }
  return {
    orders: agg._count,
    revenue: toNumber(agg._sum.subtotal),
    delivery: toNumber(agg._sum.deliveryFee),
    total: toNumber(agg._sum.total),
    // الربح ينحسب بس على الأصناف اللي سجلت سعر شرائها في الدفعة
    profit: costedRevenue - cost,
    costCoverage: items.length ? items.filter((i) => i.unitCost != null).length / items.length : 1,
  };
}

export async function topProducts(from: Date, take = 10) {
  const rows = await db.orderItem.groupBy({
    by: ["productName", "variantName"],
    where: { order: { createdAt: { gte: from }, status: { in: COUNTED } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take,
  });
  return rows.map((r) => ({ name: r.variantName ? `${r.productName} (${r.variantName})` : r.productName, qty: r._sum.quantity ?? 0 }));
}

export async function dailySales(days: number) {
  const from = daysAgo(days - 1);
  const orders = await db.order.findMany({
    where: { createdAt: { gte: from }, status: { in: COUNTED } },
    select: { createdAt: true, subtotal: true },
  });
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" });
  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    buckets.set(fmt.format(d), { revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    const b = buckets.get(fmt.format(o.createdAt));
    if (b) {
      b.revenue += toNumber(o.subtotal);
      b.orders += 1;
    }
  }
  return [...buckets.entries()].map(([date, v]) => ({ date, ...v }));
}

/** الدفعات اللي فيها بضاعة وصلاحيتها تخلص خلال كم يوم (أو خلصت فعلاً) */
export async function expiringBatches(withinDays = 60) {
  const now = Date.now();
  const limit = new Date(now + withinDays * 864e5);
  const rows = await db.stockBatch.findMany({
    where: { quantity: { gt: 0 }, expiresAt: { not: null, lte: limit } },
    orderBy: { expiresAt: "asc" },
    include: { variant: { include: { product: { select: { id: true, name: true } } } } },
  });
  return rows.map((b) => {
    const daysLeft = Math.ceil((b.expiresAt!.getTime() - now) / 864e5);
    return { ...b, daysLeft, expired: b.expiresAt!.getTime() < now };
  });
}

export async function lowStock() {
  const variants = await db.productVariant.findMany({
    where: { product: { status: "ACTIVE" } },
    include: {
      product: { select: { id: true, name: true, lowStockThreshold: true } },
      batches: { where: sellableBatchWhere(), select: { quantity: true } },
    },
  });
  return variants
    .map((v) => ({ v, qty: sumQty(v.batches) }))
    .filter(({ v, qty }) => qty <= v.product.lowStockThreshold)
    .sort((a, b) => a.qty - b.qty)
    .map(({ v, qty }) => ({ productId: v.product.id, name: v.name ? `${v.product.name} (${v.name})` : v.product.name, qty }));
}

/** قيمة المخزون الحالي بسعر الشراء */
export async function inventoryValue() {
  const batches = await db.stockBatch.findMany({ where: sellableBatchWhere(), select: { quantity: true, costPrice: true } });
  return batches.reduce((n, b) => n + b.quantity * toNumber(b.costPrice), 0);
}
