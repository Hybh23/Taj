"use server";

// حفظ وحذف إعلانات الصفحة الرئيسية (صفحة «الإعلانات»).

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, optNum, refreshAllPages, str, UserError } from "@/lib/admin-form-helpers";
import { deleteImage, filesFrom, saveImage } from "@/lib/image-storage";
import type { ActionResult } from "@/components/admin/ActionForm";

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
    refreshAllPages();
    return "تم حفظ الإعلان";
  });
}

export async function deleteBanner(id: string) {
  await requireAdmin();
  const b = await db.banner.delete({ where: { id } });
  await deleteImage(b.image);
  refreshAllPages();
}
