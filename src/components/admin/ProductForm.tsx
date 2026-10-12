"use client";

// فورم إضافة وتعديل المنتج في لوحة التحكم.

import { useState } from "react";
import { ActionForm, Submit, type ActionResult } from "./ActionForm";
import { PlusIcon, TrashIcon } from "../Icons";

export type VariantRow = {
  id?: string;
  name: string;
  price: string;
  salePrice: string;
  saleEndsAt: string;
  sku: string;
  barcode: string;
  stock: string;
  expiresAt: string;
  cost: string;
};

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  brandId: string;
  status: "active" | "hidden";
  isFeatured: boolean;
  tags: string;
  lowStockThreshold: number;
  variants: VariantRow[];
};

export type CategoryOption = { id: string; name: string; children: { id: string; name: string }[] };

const emptyVariant = (): VariantRow => ({ name: "", price: "", salePrice: "", saleEndsAt: "", sku: "", barcode: "", stock: "", expiresAt: "", cost: "" });

export function ProductForm({
  action,
  initial,
  categories,
  brands,
  onSaved,
}: {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  onSaved?: () => void;
  initial?: ProductFormValues;
  categories: CategoryOption[];
  brands: { id: string; name: string }[];
}) {
  const [variants, setVariants] = useState<VariantRow[]>(initial?.variants.length ? initial.variants : [emptyVariant()]);
  const [brandMode, setBrandMode] = useState<"pick" | "new">("pick");
  const multi = variants.length > 1 || variants.some((v) => v.name);
  const isNew = !initial?.id;

  const set = (i: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <ActionForm action={action} onSuccess={onSaved} className="space-y-5">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <section className="card grid gap-4 p-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label">اسم المنتج</label>
          <input name="name" className="input" defaultValue={initial?.name} required maxLength={160} />
        </div>
        <div>
          <label className="label">القسم</label>
          <select name="categoryId" className="input" defaultValue={initial?.categoryId ?? ""} required>
            <option value="">اختار</option>
            {categories.map((c) =>
              c.children.length ? (
                <optgroup key={c.id} label={c.name}>
                  <option value={c.id}>{c.name} (عام)</option>
                  {c.children.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </optgroup>
              ) : (
                <option key={c.id} value={c.id}>{c.name}</option>
              ),
            )}
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label">الماركة</label>
            <button type="button" className="mb-1.5 text-xs font-bold text-brand" onClick={() => setBrandMode((m) => (m === "pick" ? "new" : "pick"))}>
              {brandMode === "pick" ? "+ ماركة جديدة" : "اختار من الموجود"}
            </button>
          </div>
          {brandMode === "pick" ? (
            <select name="brandId" className="input" defaultValue={initial?.brandId ?? ""}>
              <option value="">بدون ماركة</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          ) : (
            <input name="newBrand" className="input" placeholder="اسم الماركة" maxLength={60} autoFocus />
          )}
        </div>
        <div className="md:col-span-2">
          <label className="label">الوصف</label>
          <textarea name="description" className="input min-h-32" defaultValue={initial?.description} maxLength={5000} placeholder="المكونات، طريقة الاستعمال، نوع البشرة…" />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-black">السعر والخيارات</h2>
            <p className="text-xs text-muted">لو المنتج عنده أحجام أو درجات لون، زيد خيار لكل وحدة. لو ما عندهش، خلّي خانة الاسم فاضية.</p>
          </div>
          <button type="button" className="btn-ghost shrink-0" onClick={() => setVariants((vs) => [...vs, emptyVariant()])}>
            <PlusIcon /> خيار
          </button>
        </div>
        {variants.map((v, i) => (
          <div key={v.id ?? `new-${i}`} className="rounded-xl border border-line p-3">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {multi && (
                <Field label="اسم الخيار" className="col-span-2 md:col-span-1">
                  <input className="input" value={v.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="100 مل / درجة 220" />
                </Field>
              )}
              <Field label="السعر (د.ل)">
                <input className="input" inputMode="decimal" value={v.price} onChange={(e) => set(i, { price: e.target.value })} required />
              </Field>
              <Field label="سعر التخفيض">
                <input className="input" inputMode="decimal" value={v.salePrice} onChange={(e) => set(i, { salePrice: e.target.value })} placeholder="اختياري" />
              </Field>
              <Field label="التخفيض لين تاريخ">
                <input type="date" className="input" value={v.saleEndsAt} onChange={(e) => set(i, { saleEndsAt: e.target.value })} />
              </Field>
              <Field label="SKU">
                <input className="input" dir="ltr" value={v.sku} onChange={(e) => set(i, { sku: e.target.value })} placeholder="اختياري" />
              </Field>
              <Field label="باركود">
                <input className="input" dir="ltr" value={v.barcode} onChange={(e) => set(i, { barcode: e.target.value })} placeholder="اختياري" />
              </Field>
            </div>
            {!v.id && (
              <div className="mt-3 grid grid-cols-3 gap-3 rounded-lg bg-surface p-3">
                <Field label="الكمية">
                  <input className="input" inputMode="numeric" value={v.stock} onChange={(e) => set(i, { stock: e.target.value })} placeholder="0" />
                </Field>
                <Field label="تاريخ انتهاء الصلاحية">
                  <input type="date" className="input" value={v.expiresAt} onChange={(e) => set(i, { expiresAt: e.target.value })} />
                </Field>
                <Field label="سعر الشراء">
                  <input className="input" inputMode="decimal" value={v.cost} onChange={(e) => set(i, { cost: e.target.value })} placeholder="للتقارير" />
                </Field>
              </div>
            )}
            {variants.length > 1 && (
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-danger"
                onClick={() => {
                  if (!v.id || confirm("حذف الخيار يحذف مخزونه كمان. متأكد؟")) setVariants((vs) => vs.filter((_, j) => j !== i));
                }}
              >
                <TrashIcon className="size-3.5" /> حذف الخيار
              </button>
            )}
          </div>
        ))}
        {!isNew && <p className="text-xs text-muted">المخزون وتواريخ الصلاحية للخيارات الموجودة تتعدل من قسم «الدفعات» تحت.</p>}
      </section>

      <section className="card grid gap-4 p-4 md:grid-cols-2">
        <Field label={isNew ? "الصور" : "إضافة صور"}>
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple className="input file:me-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:font-bold file:text-brand" />
        </Field>
        <Field label="وسوم (مفصولة بفاصلة)">
          <input name="tags" className="input" defaultValue={initial?.tags} placeholder="أصلي، هدية، صيفي" />
        </Field>
        <Field label="رابط المنتج (اختياري)">
          <input name="slug" className="input" dir="ltr" defaultValue={initial?.slug} placeholder="يتعمل تلقائي من الاسم" />
        </Field>
        <Field label="تنبيه لما المخزون يوصل">
          <input name="lowStockThreshold" type="number" min={0} className="input" defaultValue={initial?.lowStockThreshold ?? 3} />
        </Field>
        <Field label="الحالة">
          <select name="status" className="input" defaultValue={initial?.status ?? "active"}>
            <option value="active">ظاهر في المتجر</option>
            <option value="hidden">مخفي</option>
          </select>
        </Field>
        <label className="flex items-center gap-2 self-end pb-2.5 font-bold">
          <input type="checkbox" name="isFeatured" defaultChecked={initial?.isFeatured} className="size-4 accent-[var(--brand)]" />
          يظهر في «مختارات تاج»
        </label>
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur lg:-mx-6 lg:px-6">
        <Submit className="btn-primary w-full sm:w-auto sm:px-10">{isNew ? "إضافة المنتج" : "حفظ التعديلات"}</Submit>
      </div>
    </ActionForm>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label text-xs">{label}</label>
      {children}
    </div>
  );
}
