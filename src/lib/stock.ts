import type { Prisma } from "@prisma/client";

/** الدفعات اللي ينفع نبيعوا منها: فيها كمية وصلاحيتها ما خلصتش */
export function sellableBatchWhere(now = new Date()): Prisma.StockBatchWhereInput {
  return { quantity: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}

/** ترتيب FEFO: اللي صلاحيته أقرب يطلع الأول، واللي ما عندهش صلاحية آخر شي */
export const fefoOrder: Prisma.StockBatchOrderByWithRelationInput[] = [
  { expiresAt: { sort: "asc", nulls: "last" } },
  { receivedAt: "asc" },
];

export function sumQty(batches: { quantity: number }[]): number {
  return batches.reduce((n, b) => n + b.quantity, 0);
}
