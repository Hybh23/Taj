"use server";

// حفظ وحذف الأقسام (صفحة «الأقسام»).

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, optNum, refreshAllPages, str, UserError } from "@/lib/admin-form-helpers";
import { deleteImage, filesFrom, saveImage } from "@/lib/image-storage";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/components/admin/ActionForm";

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
    refreshAllPages();
    return "تم حفظ القسم";
  });
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const [children, products] = await Promise.all([
    db.category.count({ where: { parentId: id } }),
    db.product.count({ where: { categoryId: id } }),
  ]);
  if (children || products) return; // زر الحذف أصلاً مخفي في الحالة هذي
  const c = await db.category.delete({ where: { id } });
  await deleteImage(c.image);
  refreshAllPages();
}
