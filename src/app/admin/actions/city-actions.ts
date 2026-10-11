"use server";

// المدن والمناطق وأسعار التوصيل (صفحة «المدن والتوصيل»).

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, optNum, refreshAllPages, str, UserError } from "@/lib/admin-form-helpers";
import type { ActionResult } from "@/components/admin/ActionForm";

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
    refreshAllPages();
    return id ? "تم" : "تمت إضافة المدينة";
  });
}

export async function deleteCity(id: string) {
  await requireAdmin();
  await db.city.delete({ where: { id } }); // الطلبات القديمة ما تتأثرش، اسم المدينة محفوظ فيها
  refreshAllPages();
}

export async function saveRegion(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const name = str(form, "name");
    if (!name) throw new UserError("اكتب اسم المنطقة");
    const max = await db.region.aggregate({ _max: { sortOrder: true } });
    await db.region.create({ data: { name, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    refreshAllPages();
    return "تمت إضافة المنطقة";
  });
}
