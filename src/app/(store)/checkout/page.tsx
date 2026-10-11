import { db } from "@/lib/db";
import { toNumber } from "@/lib/money";
import { PAYMENT_OPTIONS } from "@/lib/payment-methods";
import { CheckoutForm } from "@/components/cart/CheckoutForm";

export const metadata = { title: "إتمام الطلب" };

export default async function CheckoutPage() {
  const regions = await db.region.findMany({
    orderBy: { sortOrder: "asc" },
    include: { cities: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
  return (
    <CheckoutForm
      regions={regions
        .filter((r) => r.cities.length)
        .map((r) => ({
          name: r.name,
          cities: r.cities.map((c) => ({ id: c.id, name: c.name, fee: toNumber(c.deliveryFee), time: c.deliveryTime })),
        }))}
      payments={PAYMENT_OPTIONS}
    />
  );
}
