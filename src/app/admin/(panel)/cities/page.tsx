import { db } from "@/lib/db";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PageHeader } from "@/components/admin/AdminUI";
import { deleteCity, saveCity, saveRegion } from "../../actions/city-actions";

export const metadata = { title: "المدن والتوصيل" };

export default async function CitiesAdmin() {
  const regions = await db.region.findMany({
    orderBy: { sortOrder: "asc" },
    include: { cities: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] } },
  });
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="المدن وأسعار التوصيل" />
      {regions.map((r) => (
        <section key={r.id} className="card overflow-hidden">
          <h2 className="bg-brand-soft px-4 py-2.5 font-black text-brand-strong">{r.name} <span className="text-xs font-bold opacity-70">({r.cities.length})</span></h2>
          <div className="divide-y divide-line">
            {r.cities.map((c) => (
              <ActionForm key={c.id} action={saveCity} className="grid grid-cols-[1fr_5rem] items-center gap-2 px-4 py-2 text-sm sm:grid-cols-[1.3fr_6rem_1fr_auto_auto_auto]">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="regionId" value={r.id} />
                <input name="name" defaultValue={c.name} className="input py-1.5" />
                <input name="deliveryFee" defaultValue={c.deliveryFee.toString()} inputMode="decimal" className="input py-1.5 text-center" aria-label="السعر" />
                <input name="deliveryTime" defaultValue={c.deliveryTime} className="input py-1.5" placeholder="مدة التوصيل" />
                <label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" name="isActive" defaultChecked={c.isActive} className="accent-[var(--brand)]" />مفعّل</label>
                <Submit className="btn-ghost py-1.5" pendingText="…">حفظ</Submit>
                <ConfirmButton action={deleteCity.bind(null, c.id)} message={`حذف ${c.name}؟`} className="text-xs font-bold text-danger">حذف</ConfirmButton>
              </ActionForm>
            ))}
            <ActionForm action={saveCity} resetOnSuccess className="grid grid-cols-[1fr_5rem] items-center gap-2 bg-surface/60 px-4 py-2 text-sm sm:grid-cols-[1.3fr_6rem_1fr_auto]">
              <input type="hidden" name="regionId" value={r.id} />
              <input type="hidden" name="isActive" value="on" />
              <input name="name" className="input py-1.5" placeholder="مدينة جديدة" required />
              <input name="deliveryFee" inputMode="decimal" className="input py-1.5 text-center" placeholder="السعر" required />
              <input name="deliveryTime" className="input py-1.5" placeholder="2-3 أيام" />
              <Submit className="btn-primary py-1.5" pendingText="…">+ إضافة</Submit>
            </ActionForm>
          </div>
        </section>
      ))}
      <ActionForm action={saveRegion} resetOnSuccess className="card flex items-end gap-3 p-4">
        <label className="flex-1"><span className="label text-xs">منطقة جديدة</span><input name="name" className="input" required /></label>
        <Submit>إضافة منطقة</Submit>
      </ActionForm>
    </div>
  );
}
