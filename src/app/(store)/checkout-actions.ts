"use server";

// اللي يصير في السيرفر من صفحات السلة وإتمام الطلب.

import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createOrder, OrderError, MAX_QTY_PER_ITEM } from "@/lib/order-service";
import { effectivePrice } from "@/lib/pricing";
import { sellableBatchWhere, sumQty } from "@/lib/stock-batches";
import { normalizeLibyanPhone, displayPhone } from "@/lib/libyan-phone";
import { ENABLED_METHODS } from "@/lib/payment-methods";
import { PAYMENT_LABEL } from "@/lib/order-labels";
import { formatLYD } from "@/lib/money";
import { notifyOwnerWhatsApp } from "@/lib/whatsapp-notify";

export type FreshLine = {
  variantId: string;
  available: boolean;
  stock: number;
  price: number;
  productName: string;
  variantName: string;
  slug: string;
  image: string | null;
};

/** صفحة السلة تناديها باش تجيب الأسعار والكميات الحالية من قاعدة البيانات */
export async function refreshCart(variantIds: string[]): Promise<FreshLine[]> {
  const ids = z.array(z.string().max(40)).max(100).parse(variantIds);
  const now = new Date();
  const rows = await db.productVariant.findMany({
    where: { id: { in: ids } },
    include: {
      product: { select: { name: true, slug: true, status: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
      batches: { where: sellableBatchWhere(now), select: { quantity: true } },
    },
  });
  return rows.map((v) => {
    const stock = sumQty(v.batches);
    return {
      variantId: v.id,
      available: v.product.status === "ACTIVE" && stock > 0,
      stock,
      price: effectivePrice(v, now),
      productName: v.product.name,
      variantName: v.name,
      slug: v.product.slug,
      image: v.product.images[0]?.url ?? null,
    };
  });
}

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "اكتب اسمك").max(80),
  phone: z.string().trim().transform((s, ctx) => {
    const n = normalizeLibyanPhone(s);
    if (!n) ctx.addIssue({ code: "custom", message: "رقم الموبايل غير صحيح (مثال: 0912345678)" });
    return n ?? "";
  }),
  cityId: z.string().min(1, "اختار المدينة"),
  address: z.string().trim().min(4, "اكتب العنوان بالتفصيل").max(300),
  notes: z.string().trim().max(500).default(""),
  paymentMethod: z.enum(ENABLED_METHODS as [string, ...string[]], { message: "طريقة الدفع غير متاحة" }),
  items: z
    .string()
    .transform((s, ctx) => {
      try {
        return JSON.parse(s);
      } catch {
        ctx.addIssue({ code: "custom", message: "السلة فاضية" });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(z.object({ variantId: z.string().max(40), quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM) }))
        .min(1, "السلة فاضية")
        .max(100),
    ),
});

export type CheckoutState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  token?: string;
};

export async function placeOrder(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors, error: fieldErrors.items };
  }
  const data = parsed.data;
  try {
    const order = await createOrder({ ...data, paymentMethod: data.paymentMethod as (typeof ENABLED_METHODS)[number] });
    after(() =>
      notifyOwnerWhatsApp(
        [
          `طلب جديد #${order.number}`,
          `${order.customerName} — ${displayPhone(order.phone)}`,
          `${order.cityName}: ${order.address}`,
          ...order.items.map((i) => `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity}`),
          `الإجمالي: ${formatLYD(order.total)} — ${PAYMENT_LABEL[order.paymentMethod]}`,
        ].join("\n"),
      ),
    );
    return { token: order.publicToken };
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error(e);
    return { error: "صار خطأ، عاود المحاولة" };
  }
}
