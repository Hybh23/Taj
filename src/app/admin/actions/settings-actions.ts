"use server";

// صفحة «الإعدادات»: بيانات المحل، كلمة السر، وحسابات الموظفين.

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, str, UserError } from "@/lib/admin-form-helpers";
import { SETTING_KEYS } from "@/lib/store-settings";
import type { ActionResult } from "@/components/admin/ActionForm";

export async function saveSettings(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin("OWNER");
  return guard(async () => {
    await db.$transaction(
      Object.entries(SETTING_KEYS).map(([field, key]) => {
        const value = str(form, field).slice(0, 300);
        return db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
      }),
    );
    revalidatePath("/", "layout");
    return "تم حفظ الإعدادات";
  });
}

export async function changePassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  return guard(async () => {
    const user = await db.adminUser.findUniqueOrThrow({ where: { id: me.sub } });
    if (!(await bcrypt.compare(str(form, "current"), user.passwordHash))) throw new UserError("كلمة السر الحالية غلط");
    const next = String(form.get("next") ?? "");
    if (next.length < 8) throw new UserError("كلمة السر الجديدة لازم 8 حروف على الأقل");
    await db.adminUser.update({ where: { id: me.sub }, data: { passwordHash: await bcrypt.hash(next, 12) } });
    return "تم تغيير كلمة السر";
  });
}

export async function addAdmin(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin("OWNER");
  return guard(async () => {
    const password = String(form.get("password") ?? "");
    if (password.length < 8) throw new UserError("كلمة السر لازم 8 حروف على الأقل");
    const role = str(form, "role") === "OWNER" ? "OWNER" : "STAFF";
    await db.adminUser.create({
      data: { name: str(form, "name") || "موظف", email: str(form, "email").toLowerCase(), role, passwordHash: await bcrypt.hash(password, 12) },
    });
    revalidatePath("/admin/settings");
    return "تمت إضافة الحساب";
  });
}

export async function removeAdmin(id: string) {
  const me = await requireAdmin("OWNER");
  if (id === me.sub) return;
  await db.adminUser.delete({ where: { id } });
  revalidatePath("/admin/settings");
}
