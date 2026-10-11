import "server-only";

// قلب المتجر: تسجيل الطلب وخصم المخزون، وتغيير حالة الطلب.

import { Prisma, type OrderStatus, type PaymentMethod } from "@prisma/client";
import { db } from "./db";
import { effectivePrice } from "./pricing";
import { fefoOrder, sellableBatchWhere } from "./stock-batches";
import { toNumber } from "./money";

export class OrderError extends Error {}

export type OrderInput = {
  customerName: string;
  phone: string;
  cityId: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  items: { variantId: string; quantity: number }[];
};

export const MAX_QTY_PER_ITEM = 20;

/**
 * يسجل الطلب ويخصم الكمية من المخزون، الاثنين مع بعض: يا يصيروا الاثنين يا لا واحد.
 * الخصم يبدا بالدفعة اللي صلاحيتها أقرب.
 * الأسعار ناخذها من قاعدة البيانات، مش من المتصفح (المتصفح ممكن يتلاعب بيها).
 */
export async function createOrder(input: OrderInput) {
  const merged = new Map<string, number>();
  for (const it of input.items) merged.set(it.variantId, (merged.get(it.variantId) ?? 0) + it.quantity);
  if (merged.size === 0) throw new OrderError("السلة فاضية");
  for (const q of merged.values()) {
    if (!Number.isInteger(q) || q < 1 || q > MAX_QTY_PER_ITEM) throw new OrderError("الكمية غير صحيحة");
  }

  return db.$transaction(
    async (tx) => {
      const city = await tx.city.findFirst({ where: { id: input.cityId, isActive: true } });
      if (!city) throw new OrderError("اختار مدينة التوصيل");

      const now = new Date();
      const variants = await tx.productVariant.findMany({
        where: { id: { in: [...merged.keys()] }, product: { status: "ACTIVE" } },
        include: {
          product: { select: { name: true } },
          batches: { where: sellableBatchWhere(now), orderBy: fefoOrder },
        },
      });
      if (variants.length !== merged.size) throw new OrderError("فيه منتج في السلة ما عادش متوفر، حدّث السلة");

      let subtotal = 0;
      const lines = variants.map((v) => {
        const quantity = merged.get(v.id)!;
        let remaining = quantity;
        let cost = 0;
        let costKnown = true;
        const allocations: { batchId: string; quantity: number }[] = [];
        for (const b of v.batches) {
          if (remaining === 0) break;
          const take = Math.min(b.quantity, remaining);
          allocations.push({ batchId: b.id, quantity: take });
          if (b.costPrice == null) costKnown = false;
          else cost += toNumber(b.costPrice) * take;
          remaining -= take;
        }
        if (remaining > 0) {
          const label = v.name ? `${v.product.name} (${v.name})` : v.product.name;
          throw new OrderError(`الكمية المتوفرة من "${label}" أقل من المطلوب`);
        }
        const unitPrice = effectivePrice(v, now);
        subtotal += unitPrice * quantity;
        return {
          variantId: v.id,
          productName: v.product.name,
          variantName: v.name,
          unitPrice,
          unitCost: costKnown ? Math.round((cost / quantity) * 100) / 100 : null,
          quantity,
          allocations,
        };
      });

      // الخصم مشروط إن الكمية لسه موجودة. لو زبونين اشتروا آخر حبة في نفس اللحظة،
      // واحد منهم بس يكمل، والثاني يطلعله «المخزون تغيّر»
      for (const line of lines) {
        for (const a of line.allocations) {
          const res = await tx.stockBatch.updateMany({
            where: { id: a.batchId, quantity: { gte: a.quantity } },
            data: { quantity: { decrement: a.quantity } },
          });
          if (res.count !== 1) throw new OrderError("المخزون تغيّر توا، عاود المحاولة");
        }
      }

      const deliveryFee = toNumber(city.deliveryFee);
      return tx.order.create({
        data: {
          customerName: input.customerName,
          phone: input.phone,
          cityId: city.id,
          cityName: city.name,
          address: input.address,
          notes: input.notes,
          paymentMethod: input.paymentMethod,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          items: {
            create: lines.map(({ allocations, ...l }) => ({ ...l, allocations: { create: allocations } })),
          },
        },
        include: { items: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
  );
}

const RELEASING: OrderStatus[] = ["CANCELLED", "RETURNED"];

/** يغير حالة الطلب. لو لغيته أو ترجّع، الكميات ترجع لنفس الدفعات اللي انخصمت منها. */
export async function setOrderStatus(orderId: string, status: OrderStatus) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { status: true } });
    if (RELEASING.includes(order.status) && !RELEASING.includes(status)) {
      throw new OrderError("الطلب الملغي أو المرجّع ما يرجعش نشط، دير طلب جديد");
    }
    if (!RELEASING.includes(order.status) && RELEASING.includes(status)) {
      const allocations = await tx.orderAllocation.findMany({ where: { orderItem: { orderId } } });
      for (const a of allocations) {
        await tx.stockBatch.update({ where: { id: a.batchId }, data: { quantity: { increment: a.quantity } } });
      }
      await tx.orderAllocation.deleteMany({ where: { orderItem: { orderId } } });
    }
    return tx.order.update({ where: { id: orderId }, data: { status } });
  });
}
