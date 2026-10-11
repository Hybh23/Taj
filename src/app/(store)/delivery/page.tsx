import { db } from "@/lib/db";
import { formatLYD } from "@/lib/money";

export const metadata = { title: "أسعار التوصيل" };

export default async function DeliveryPage() {
  const regions = await db.region.findMany({
    orderBy: { sortOrder: "asc" },
    include: { cities: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">أسعار التوصيل</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {regions.filter((r) => r.cities.length).map((r) => (
          <section key={r.id} className="card overflow-hidden">
            <h2 className="bg-brand-soft px-4 py-2.5 font-black text-brand-strong">{r.name}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {r.cities.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2 font-medium">{c.name}</td>
                    <td className="px-4 py-2 text-muted">{c.deliveryTime}</td>
                    <td className="px-4 py-2 text-left font-bold">{formatLYD(c.deliveryFee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </div>
  );
}
