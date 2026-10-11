"use client";

// قسم «الدفعات» في صفحة المنتج: الكميات وتواريخ الصلاحية وسعر الشراء لكل شحنة.

import { addBatch, deleteBatch, updateBatch } from "@/app/admin/actions/product-actions";
import { ActionForm, Submit } from "./ActionForm";
import { ConfirmButton } from "./ConfirmButton";

type Batch = { id: string; quantity: number; initialQty: number; expiresAt: string; costPrice: string; receivedAt: string; note: string };

function expiryTone(date: string) {
  if (!date) return "";
  const days = (new Date(date).getTime() - Date.now()) / 864e5;
  if (days < 0) return "text-danger font-bold";
  if (days < 60) return "text-warn font-bold";
  return "";
}

export function BatchManager({ variants }: { variants: { id: string; name: string; batches: Batch[] }[] }) {
  return (
    <section className="card space-y-4 p-4">
      <div>
        <h2 className="font-black">الدفعات (المخزون والصلاحية)</h2>
        <p className="text-xs text-muted">كل شحنة تجي سجّلها كدفعة بتاريخ صلاحيتها. البيع يخصم تلقائي من الدفعة اللي صلاحيتها أقرب، والمنتهية ما تنباعش.</p>
      </div>

      {variants.map((v) => (
        <div key={v.id} className="rounded-xl border border-line">
          {(variants.length > 1 || v.name) && <h3 className="border-b border-line bg-surface px-3 py-2 text-sm font-black">{v.name || "عادي"}</h3>}
          {v.batches.length > 0 && (
            <div className="divide-y divide-line">
              {v.batches.map((b) => (
                <ActionForm key={b.id} action={updateBatch} className="grid grid-cols-2 items-end gap-2 p-3 text-sm sm:grid-cols-[1fr_1.4fr_1fr_auto]">
                  <input type="hidden" name="id" value={b.id} />
                  <label>
                    <span className="text-xs text-muted">الكمية (من {b.initialQty})</span>
                    <input name="quantity" type="number" min={0} defaultValue={b.quantity} className="input py-1.5" />
                  </label>
                  <label>
                    <span className={`text-xs text-muted ${expiryTone(b.expiresAt)}`}>الصلاحية</span>
                    <input name="expiresAt" type="date" defaultValue={b.expiresAt} className="input py-1.5" />
                  </label>
                  <label>
                    <span className="text-xs text-muted">سعر الشراء</span>
                    <input name="costPrice" inputMode="decimal" defaultValue={b.costPrice} className="input py-1.5" />
                  </label>
                  <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                    <Submit className="btn-ghost py-1.5" pendingText="…">حفظ</Submit>
                    <ConfirmButton action={() => deleteBatch(b.id)} message="حذف الدفعة؟" className="text-xs font-bold text-danger">حذف</ConfirmButton>
                  </div>
                  <p className="col-span-full text-xs text-muted">استلام {b.receivedAt}{b.note && ` · ${b.note}`}</p>
                </ActionForm>
              ))}
            </div>
          )}
          <ActionForm action={addBatch} resetOnSuccess className="grid grid-cols-2 items-end gap-2 border-t border-dashed border-line bg-brand-soft/40 p-3 text-sm sm:grid-cols-[1fr_1.4fr_1fr_1.2fr_auto]">
            <input type="hidden" name="variantId" value={v.id} />
            <label>
              <span className="text-xs font-bold">كمية جديدة</span>
              <input name="quantity" type="number" min={1} required className="input py-1.5" />
            </label>
            <label>
              <span className="text-xs font-bold">الصلاحية</span>
              <input name="expiresAt" type="date" className="input py-1.5" />
            </label>
            <label>
              <span className="text-xs font-bold">سعر الشراء</span>
              <input name="costPrice" inputMode="decimal" className="input py-1.5" />
            </label>
            <label>
              <span className="text-xs font-bold">ملاحظة</span>
              <input name="note" className="input py-1.5" placeholder="المورد، رقم الفاتورة" />
            </label>
            <Submit className="btn-primary col-span-2 py-1.5 sm:col-span-1" pendingText="…">+ دفعة</Submit>
          </ActionForm>
        </div>
      ))}
    </section>
  );
}
