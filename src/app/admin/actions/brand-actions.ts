"use server";

// حفظ وحذف الماركات (صفحة «الماركات»).

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, refreshAllPages, str, UserError } from "@/lib/admin-form-helpers";
import { deleteImage, filesFrom, saveImage } from "@/lib/image-storage";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/components/admin/ActionForm";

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
    refreshAllPages();
    return "تم الحفظ";
  });
}

export async function deleteBrand(id: string) {
  await requireAdmin();
  const b = await db.brand.delete({ where: { id } }); // منتجاتها ما تنحذفش، تقعد بدون ماركة
  await deleteImage(b.logo);
  refreshAllPages();
}
