"use server";

// تحديث حالة الطلب والدفع والملاحظة (صفحة الطلب).

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { guard, str } from "@/lib/admin-form-helpers";
import { setOrderStatus } from "@/lib/order-service";
import type { ActionResult } from "@/components/admin/ActionForm";

const statusSchema = z.enum(["NEW", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"]);
const paymentStatusSchema = z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]);

export async function updateOrder(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  return guard(async () => {
    const id = str(form, "id");
    const status = statusSchema.parse(str(form, "status"));
    const paymentStatus = paymentStatusSchema.parse(str(form, "paymentStatus"));
    const current = await db.order.findUniqueOrThrow({ where: { id }, select: { status: true } });
    if (current.status !== status) await setOrderStatus(id, status);
    await db.order.update({ where: { id }, data: { paymentStatus, adminNote: str(form, "adminNote").slice(0, 2000) } });
    revalidatePath("/admin", "layout");
    revalidatePath("/", "layout");
    return "تم تحديث الطلب";
  });
}
