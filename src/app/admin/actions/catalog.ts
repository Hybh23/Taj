"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { guard, optNum, str, UserError } from "@/lib/admin-action";
import { deleteImage, filesFrom, saveImage } from "@/lib/storage";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/components/admin/Form";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

// ─── الأقسام ─────────────────────────────────────

export async function saveCategory(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const name = str(form, "name");
    if (name.length < 2) throw new UserError("اكتب اسم القسم");
    const parentId = str(form, "parentId") || null;
    if (id && parentId === id) throw new UserError("القسم ما يكونش تحت نفسه");
    if (parentId) {
      const parent = await db.category.findUniqueOrThrow({ where: { id: parentId } });
      if (parent.parentId) throw new UserError("الأقسام مستويين بس: رئيسي وفرعي");
      if (id && (await db.category.count({ where: { parentId: id } }))) throw new UserError("القسم هذا عنده أقسام فرعية، ما ينفعش يصير فرعي");
    }
    const [file] = filesFrom(form, "image");
    const image = file ? await saveImage(file, "categories") : undefined;
    const data = {
      name,
      slug: slugify(str(form, "slug") || name),
      parentId,
      sortOrder: optNum(form, "sortOrder") ?? 0,
      isActive: form.get("isActive") === "on",
      ...(image && { image }),
    };
    if (id) {
      const old = await db.category.update({ where: { id }, data, select: { image: true } });
      if (image) await deleteImage(old.image);
    } else {
      await db.category.create({ data });
    }
    refresh();
    return "تم حفظ القسم";
  });
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const [children, products] = await Promise.all([
    db.category.count({ where: { parentId: id } }),
    db.product.count({ where: { categoryId: id } }),
  ]);
  if (children || products) return; // الواجهة تخفي الزر في الحالة هذي
  const c = await db.category.delete({ where: { id } });
  await deleteImage(c.image);
  refresh();
}

// ─── الماركات ────────────────────────────────────

export async function saveBrand(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const name = str(form, "name");
    if (!name) throw new UserError("اكتب اسم الماركة");
    const [file] = filesFrom(form, "logo");
    const logo = file ? await saveImage(file, "brands") : undefined;
    const data = { name, slug: slugify(name), ...(logo && { logo }) };
    if (id) await db.brand.update({ where: { id }, data });
    else await db.brand.create({ data });
    refresh();
    return "تم الحفظ";
  });
}

export async function deleteBrand(id: string) {
  await requireAdmin();
  const b = await db.brand.delete({ where: { id } }); // المنتجات تبقى بدون ماركة (SetNull)
  await deleteImage(b.logo);
  refresh();
}

// ─── الإعلانات ───────────────────────────────────

export async function saveBanner(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const [file] = filesFrom(form, "image");
    const image = file ? await saveImage(file, "banners") : undefined;
    const link = str(form, "link");
    if (link && !link.startsWith("/") && !/^https?:\/\//.test(link)) throw new UserError("الرابط لازم يبدا بـ / أو https://");
    const bgColor = str(form, "bgColor");
    const data = {
      title: str(form, "title").slice(0, 80),
      subtitle: str(form, "subtitle").slice(0, 140),
      link: link || null,
      bgColor: /^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor : "#F6E7A6",
      sortOrder: optNum(form, "sortOrder") ?? 0,
      isActive: form.get("isActive") === "on",
      ...(image && { image }),
    };
    if (!id && !image && !data.title) throw new UserError("حط صورة أو عنوان للإعلان");
    if (id) {
      const old = await db.banner.update({ where: { id }, data, select: { image: true } });
      if (image) await deleteImage(old.image);
    } else {
      await db.banner.create({ data });
    }
    refresh();
    return "تم حفظ الإعلان";
  });
}

export async function deleteBanner(id: string) {
  await requireAdmin();
  const b = await db.banner.delete({ where: { id } });
  await deleteImage(b.image);
  refresh();
}

// ─── المدن ───────────────────────────────────────

export async function saveCity(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const name = str(form, "name");
    const fee = optNum(form, "deliveryFee");
    if (!name) throw new UserError("اكتب اسم المدينة");
    if (fee == null) throw new UserError("اكتب سعر التوصيل");
    const data = {
      name,
      deliveryFee: fee,
      deliveryTime: str(form, "deliveryTime").slice(0, 40),
      isActive: form.get("isActive") === "on",
      regionId: str(form, "regionId"),
    };
    if (id) await db.city.update({ where: { id }, data });
    else await db.city.create({ data: { ...data, sortOrder: 999 } });
    refresh();
    return id ? "تم" : "تمت إضافة المدينة";
  });
}

export async function deleteCity(id: string) {
  await requireAdmin();
  await db.city.delete({ where: { id } }); // الطلبات القديمة تحتفظ باسم المدينة
  refresh();
}

export async function saveRegion(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const name = str(form, "name");
    if (!name) throw new UserError("اكتب اسم المنطقة");
    const max = await db.region.aggregate({ _max: { sortOrder: true } });
    await db.region.create({ data: { name, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    refresh();
    return "تمت إضافة المنطقة";
  });
}
