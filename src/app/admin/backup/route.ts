import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

/**
 * زر «تحميل نسخة احتياطية» في الإعدادات يجي هني.
 * يطلّع ملف JSON فيه كل البيانات. ما فيهش كلمات السر، والصور ما تدخلش (هي في Supabase).
 */
export async function GET() {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  const user = session && (await db.adminUser.findUnique({ where: { id: session.sub } }));
  if (!user || user.role !== "OWNER") return new Response("Forbidden", { status: 403 });

  const [categories, brands, products, productImages, variants, batches, regions, cities, orders, orderItems, allocations, banners, settings] =
    await Promise.all([
      db.category.findMany(),
      db.brand.findMany(),
      db.product.findMany(),
      db.productImage.findMany(),
      db.productVariant.findMany(),
      db.stockBatch.findMany(),
      db.region.findMany(),
      db.city.findMany(),
      db.order.findMany(),
      db.orderItem.findMany(),
      db.orderAllocation.findMany(),
      db.banner.findMany(),
      db.setting.findMany(),
    ]);

  const body = JSON.stringify(
    { version: 1, exportedAt: new Date().toISOString(), categories, brands, products, productImages, variants, batches, regions, cities, orders, orderItems, allocations, banners, settings },
    null,
    1,
  );
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="taj-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
