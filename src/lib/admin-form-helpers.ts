import "server-only";

// أدوات مشتركة لكل actions لوحة التحكم: قراية الخانات، رسائل الأخطاء، وتحديث الصفحات بعد الحفظ.

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { UploadError } from "./image-storage";
import { OrderError } from "./order-service";
import type { ActionResult } from "@/components/admin/ActionForm";

/** يلف أي حفظ في الأدمن: لو صار خطأ معروف يطلعلي رسالة بالعربي بدل ما الصفحة تطيح */
export async function guard(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const ok = await fn();
    return { ok: ok || "تم الحفظ", at: Date.now() };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ZodError) return { error: e.issues[0]?.message ?? "البيانات غير صحيحة" };
    if (e instanceof UploadError || e instanceof OrderError || e instanceof UserError) return { error: e.message };
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return { error: "القيمة هذي مستعملة قبل (اسم أو رابط أو SKU مكرر)" };
      if (e.code === "P2003") return { error: "ما ينفعش الحذف لأن فيه بيانات مربوطة بيه" };
      if (e.code === "P2025") return { error: "العنصر مش موجود" };
    }
    console.error(e);
    return { error: "صار خطأ غير متوقع" };
  }
}

export class UserError extends Error {}

export function str(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function optNum(form: FormData, key: string): number | null {
  const s = str(form, key);
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new UserError(`قيمة غير صحيحة: ${s}`);
  return n;
}

export function optDate(form: FormData, key: string): Date | null {
  const s = str(form, key);
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) throw new UserError("تاريخ غير صحيح");
  return d;
}

export function refreshAllPages() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}
