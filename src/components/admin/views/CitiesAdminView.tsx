"use client";

// المدن وأسعار التوصيل: تعديل السعر والمدة لكل مدينة، إضافة مدن ومناطق

import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { PageHeader } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type City = { id: string; name: string; delivery_fee: number; delivery_time: string; is_active: boolean };
type Region = { id: string; name: string; cities: City[] };

const saveCity = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_save_city", {
      p: {
        id: str(form, "id") || null,
        regionId: str(form, "regionId"),
        name: str(form, "name"),
        deliveryFee: str(form, "deliveryFee"),
        deliveryTime: str(form, "deliveryTime"),
        isActive: form.get("isActive") === "on",
      },
    });
    return str(form, "id") ? "تم" : "تمت إضافة المدينة";
  });

const addRegion = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_add_region", { p_name: str(form, "name") });
    return "تمت إضافة المنطقة";
  });

export function CitiesAdminView() {
  const { data, error, reload } = useRpc<Region[]>("admin_cities");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="المدن وأسعار التوصيل" />
      {data.map((r) => (
        <section key={r.id} className="card overflow-hidden">
          <h2 className="bg-brand-soft px-4 py-2.5 font-black text-brand-strong">{r.name} <span className="text-xs font-bold opacity-70">({r.cities.length})</span></h2>
          <div className="divide-y divide-line">
            {r.cities.map((c) => (
              <ActionForm key={c.id} action={saveCity} onSuccess={reload} className="grid grid-cols-[1fr_5rem] items-center gap-2 px-4 py-2 text-sm sm:grid-cols-[1.3fr_6rem_1fr_auto_auto_auto]">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="regionId" value={r.id} />
                <input name="name" defaultValue={c.name} className="input py-1.5" />
                <input name="deliveryFee" defaultValue={String(c.delivery_fee)} inputMode="decimal" className="input py-1.5 text-center" aria-label="السعر" />
                <input name="deliveryTime" defaultValue={c.delivery_time} className="input py-1.5" placeholder="مدة التوصيل" />
                <label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" name="isActive" defaultChecked={c.is_active} className="accent-[var(--brand)]" />مفعّل</label>
                <Submit className="btn-ghost py-1.5" pendingText="…">حفظ</Submit>
                <ConfirmButton
                  action={async () => {
                    await rpc("admin_delete_city", { p_id: c.id });
                    reload();
                  }}
                  message={`حذف ${c.name}؟`}
                  className="text-xs font-bold text-danger"
                >
                  حذف
                </ConfirmButton>
              </ActionForm>
            ))}
            <ActionForm action={saveCity} onSuccess={reload} resetOnSuccess className="grid grid-cols-[1fr_5rem] items-center gap-2 bg-surface/60 px-4 py-2 text-sm sm:grid-cols-[1.3fr_6rem_1fr_auto]">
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
      <ActionForm action={addRegion} onSuccess={reload} resetOnSuccess className="card flex items-end gap-3 p-4">
        <label className="flex-1"><span className="label text-xs">منطقة جديدة</span><input name="name" className="input" required /></label>
        <Submit>إضافة منطقة</Submit>
      </ActionForm>
    </div>
  );
}
