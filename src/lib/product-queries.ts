import "server-only";

// جلب المنتجات للمتجر: بطاقات المنتجات، البحث، والأقسام الرئيسية.

import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { effectivePrice, isOnSale } from "./pricing";
import { sellableBatchWhere, sumQty } from "./stock-batches";
import { toNumber } from "./money";

// درتها دالة مش ثابت: الوقت الحالي (لفحص الصلاحية) لازم ينحسب مع كل طلب،
// مش مرة وحدة وقت ما السيرفر يشتغل
export const productCardInclude = () => ({
  brand: { select: { name: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
  variants: {
    orderBy: { sortOrder: "asc" },
    include: { batches: { where: sellableBatchWhere(), select: { quantity: true } } },
  },
}) satisfies Prisma.ProductInclude;

type CardRow = Prisma.ProductGetPayload<{ include: ReturnType<typeof productCardInclude> }>;

export type ProductCardDTO = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  image: string | null;
  price: number;
  compareAt: number | null;
  inStock: boolean;
  /** لو المنتج عنده خيار واحد بس، الزبون يقدر يزيده للسلة من البطاقة مباشرة */
  singleVariantId: string | null;
  isNew: boolean;
};

const NEW_DAYS = 21;

export function toCard(p: CardRow): ProductCardDTO {
  const now = new Date();
  const withStock = p.variants.filter((v) => sumQty(v.batches) > 0);
  const pool = withStock.length ? withStock : p.variants;
  const cheapest = pool.reduce<(typeof pool)[number] | null>(
    (best, v) => (!best || effectivePrice(v, now) < effectivePrice(best, now) ? v : best),
    null,
  );
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand?.name ?? null,
    image: p.images[0]?.url ?? null,
    price: cheapest ? effectivePrice(cheapest, now) : 0,
    compareAt: cheapest && isOnSale(cheapest, now) ? toNumber(cheapest.price) : null,
    inStock: withStock.length > 0,
    singleVariantId: p.variants.length === 1 ? p.variants[0].id : null,
    isNew: now.getTime() - p.createdAt.getTime() < NEW_DAYS * 864e5,
  };
}

/** المنتجات المتوفرة تطلع قبل الخالصة */
function stockFirst(cards: ProductCardDTO[]) {
  return [...cards].sort((a, b) => Number(b.inStock) - Number(a.inStock));
}

export async function listProducts(where: Prisma.ProductWhereInput, take = 60, orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" }) {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", ...where },
    include: productCardInclude(),
    orderBy,
    take,
  });
  return stockFirst(rows.map(toCard));
}

export function searchWhere(q: string): Prisma.ProductWhereInput {
  const term = q.trim();
  if (!term) return {};
  return {
    OR: [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { brand: { name: { contains: term, mode: "insensitive" } } },
      { tags: { has: term } },
      { variants: { some: { OR: [{ sku: term }, { barcode: term }] } } },
    ],
  };
}

export async function topCategories() {
  return db.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}
