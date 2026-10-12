"use client";

// جدول أسعار التوصيل لكل المدن

import { texts } from "@/texts";
import { useRpc } from "@/lib/use-rpc";
import { formatLYD } from "@/lib/money";
import { ErrorBox, Loading } from "../../DataState";

type Region = { name: string; cities: { id: string; name: string; fee: number; time: string }[] };

export function DeliveryView() {
  const { data, error, reload } = useRpc<Region[]>("get_delivery");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">{texts.deliveryPage.title}</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {data.map((r) => (
          <section key={r.name} className="card overflow-hidden">
            <h2 className="bg-brand-soft px-4 py-2.5 font-black text-brand-strong">{r.name}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {r.cities.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2 font-medium">{c.name}</td>
                    <td className="px-4 py-2 text-muted">{c.time}</td>
                    <td className="px-4 py-2 text-left font-bold">{formatLYD(c.fee)}</td>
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
