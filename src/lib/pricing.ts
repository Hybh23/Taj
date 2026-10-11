// حساب سعر البيع: لو فيه تخفيض شغّال ناخذ سعر التخفيض، ولا السعر العادي.

import type { Prisma } from "@prisma/client";
import { toNumber } from "./money";

type PricedVariant = {
  price: Prisma.Decimal | number;
  salePrice: Prisma.Decimal | number | null;
  saleEndsAt: Date | null;
};

export function isOnSale(v: PricedVariant, now = new Date()): boolean {
  if (v.salePrice == null) return false;
  if (v.saleEndsAt && v.saleEndsAt < now) return false;
  return toNumber(v.salePrice) < toNumber(v.price);
}

export function effectivePrice(v: PricedVariant, now = new Date()): number {
  return isOnSale(v, now) ? toNumber(v.salePrice) : toNumber(v.price);
}
