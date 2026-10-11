"use server";

// المنتجات: إضافة وتعديل وحذف، الصور، ودفعات المخزون.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, optDate, optNum, str, UserError } from "@/lib/admin-form-helpers";
import { deleteImage, filesFrom, saveImage } from "@/lib/image-storage";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/components/admin/ActionForm";

const money = z.coerce.number({ message: "السعر لازم يكون رقم" }).min(0, "السعر ما يكونش سالب").max(1_000_000);
const optMoney = z.union([z.literal("").transform(() => null), z.null(), money]).default(null);
const optStr = z.string().trim().max(64).transform((s) => s || null).nullable().default(null);

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().max(60).default(""),
  price: money,
  salePrice: optMoney,
  saleEndsAt: z.string().default("").transform((s) => (s ? new Date(s) : null)),
  sku: optStr,
  barcode: optStr,
  // للخيارات الجديدة بس: الكمية الأولى وصلاحيتها
  stock: z.coerce.number().int().min(0).max(100000).default(0),
  expiresAt: z.string().default("").transform((s) => (s ? new Date(s) : null)),
  cost: optMoney,
});

const productSchema = z.object({
  name: z.string().trim().min(2, "اكتب اسم المنتج").max(160),
  slug: z.string().trim().max(160),
  description: z.string().trim().max(5000),
  categoryId: z.string().min(1, "اختار القسم"),
  brandId: z.string(),
  newBrand: z.string().trim().max(60),
  status: z.enum(["ACTIVE", "HIDDEN"]),
  isFeatured: z.boolean(),
  tags: z.string().transform((s) => s.split(/[,،]/).map((t) => t.trim()).filter(Boolean).slice(0, 20)),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000),
  variants: z
    .string()
    .transform((s) => JSON.parse(s) as unknown)
    .pipe(z.array(variantSchema).min(1, "لازم خيار واحد على الأقل (السعر)").max(50)),
});

async function resolveBrand(brandId: string, newBrand: string): Promise<string | null> {
  if (newBrand) {
    const b = await db.brand.upsert({
      where: { name: newBrand },
      update: {},
      create: { name: newBrand, slug: await uniqueSlug("brand", slugify(newBrand)) },
    });
    return b.id;
  }
  return brandId || null;
}

async function uniqueSlug(kind: "product" | "brand", base: string, exceptId?: string): Promise<string> {
  for (let i = 0; ; i++) {
    const slug = i ? `${base}-${i + 1}` : base;
    const found =
      kind === "product"
        ? await db.product.findUnique({ where: { slug }, select: { id: true } })
        : await db.brand.findUnique({ where: { slug }, select: { id: true } });
    if (!found || found.id === exceptId) return slug;
  }
}

export async function saveProduct(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = str(form, "id") || null;
  let createdId: string | null = null;

  const result = await guard(async () => {
    const data = productSchema.parse({
      name: str(form, "name"),
      slug: str(form, "slug"),
      description: str(form, "description"),
      categoryId: str(form, "categoryId"),
      brandId: str(form, "brandId"),
      newBrand: str(form, "newBrand"),
      status: str(form, "status") || "ACTIVE",
      isFeatured: form.get("isFeatured") === "on",
      tags: str(form, "tags"),
      lowStockThreshold: str(form, "lowStockThreshold") || "3",
      variants: str(form, "variants") || "[]",
    });
    for (const v of data.variants) {
      if (v.salePrice != null && v.salePrice >= v.price) throw new UserError("سعر التخفيض لازم يكون أقل من السعر الأصلي");
    }
    const names = data.variants.map((v) => v.name);
    if (new Set(names).size !== names.length) throw new UserError("فيه خيارين بنفس الاسم");

    const brandId = await resolveBrand(data.brandId, data.newBrand);
    const slug = await uniqueSlug("product", slugify(data.slug || data.name), id ?? undefined);
    const fields = {
      name: data.name,
      slug,
      description: data.description,
      categoryId: data.categoryId,
      brandId,
      status: data.status,
      isFeatured: data.isFeatured,
      tags: data.tags,
      lowStockThreshold: data.lowStockThreshold,
    };

    const uploads = filesFrom(form, "images");
    const urls: string[] = [];
    for (const f of uploads) urls.push(await saveImage(f, "products"));

    await db.$transaction(async (tx) => {
      const product = id
        ? await tx.product.update({ where: { id }, data: fields })
        : await tx.product.create({ data: fields });
      createdId = product.id;

      if (urls.length) {
        const last = await tx.productImage.aggregate({ where: { productId: product.id }, _max: { sortOrder: true } });
        const start = (last._max.sortOrder ?? -1) + 1;
        await tx.productImage.createMany({ data: urls.map((url, i) => ({ productId: product.id, url, sortOrder: start + i })) });
      }

      const keep = data.variants.filter((v) => v.id).map((v) => v.id!);
      await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: keep } } });
      for (const [i, v] of data.variants.entries()) {
        const vf = { name: v.name, price: v.price, salePrice: v.salePrice, saleEndsAt: v.saleEndsAt, sku: v.sku, barcode: v.barcode, sortOrder: i };
        if (v.id) {
          await tx.productVariant.update({ where: { id: v.id, productId: product.id }, data: vf });
        } else {
          await tx.productVariant.create({
            data: {
              ...vf,
              productId: product.id,
              ...(v.stock > 0 && {
                batches: { create: { quantity: v.stock, initialQty: v.stock, expiresAt: v.expiresAt, costPrice: v.cost } },
              }),
            },
          });
        }
      }
    });
    return "تم حفظ المنتج";
  });

  if (result.error) return result;
  revalidatePath("/", "layout");
  // نرجع لنفس الصفحة باش الفورم يتحمل من جديد. لو ما درتش هكي،
  // الخيارات الجديدة تقعد في الفورم بلا رقم، ولو ضغطت حفظ مرة ثانية تتكرر
  redirect(`/admin/products/${createdId}?${id ? "saved" : "created"}=1`);
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const images = await db.productImage.findMany({ where: { productId: id } });
  await db.product.delete({ where: { id } });
  await Promise.all(images.map((i) => deleteImage(i.url)));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function deleteProductImage(imageId: string) {
  await requireAdmin();
  const img = await db.productImage.delete({ where: { id: imageId } });
  await deleteImage(img.url);
  revalidatePath(`/admin/products/${img.productId}`);
}

export async function makeImageCover(imageId: string) {
  await requireAdmin();
  const img = await db.productImage.findUniqueOrThrow({ where: { id: imageId } });
  const min = await db.productImage.aggregate({ where: { productId: img.productId }, _min: { sortOrder: true } });
  await db.productImage.update({ where: { id: imageId }, data: { sortOrder: (min._min.sortOrder ?? 0) - 1 } });
  revalidatePath(`/admin/products/${img.productId}`);
}

// ─── الدفعات ─────────────────────────────────────

export async function addBatch(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const variantId = str(form, "variantId");
    const qty = optNum(form, "quantity");
    if (!variantId) throw new UserError("اختار الخيار");
    if (!qty || !Number.isInteger(qty)) throw new UserError("اكتب الكمية (رقم صحيح)");
    const v = await db.productVariant.findUniqueOrThrow({ where: { id: variantId }, select: { productId: true } });
    await db.stockBatch.create({
      data: {
        variantId,
        quantity: qty,
        initialQty: qty,
        expiresAt: optDate(form, "expiresAt"),
        costPrice: optNum(form, "costPrice"),
        note: str(form, "note") || null,
      },
    });
    revalidatePath(`/admin/products/${v.productId}`);
    revalidatePath("/", "layout");
    return "تمت إضافة الدفعة";
  });
}

export async function updateBatch(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const qty = optNum(form, "quantity");
    if (qty == null || !Number.isInteger(qty)) throw new UserError("الكمية لازم تكون رقم صحيح");
    await db.stockBatch.update({
      where: { id },
      data: { quantity: qty, expiresAt: optDate(form, "expiresAt"), costPrice: optNum(form, "costPrice") },
    });
    revalidatePath("/admin", "layout");
    revalidatePath("/", "layout");
    return "تم التعديل";
  });
}

export async function deleteBatch(id: string) {
  await requireAdmin();
  const used = await db.orderAllocation.count({ where: { batchId: id } });
  // الدفعة اللي انباع منها ما نحذفهاش، نصفّرها بس.
  // لو تلغى طلب بعدين، الكمية لازم ترجع لها
  if (used) await db.stockBatch.update({ where: { id }, data: { quantity: 0 } });
  else await db.stockBatch.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}
