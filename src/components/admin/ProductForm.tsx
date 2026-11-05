"use client";

// فورم إضافة وتعديل المنتج في لوحة التحكم.

import { fill, texts } from "@/texts";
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
  // خالي ما يحسبش الكميات: الخيار يا متوفر يا خالص
  available: boolean;
};

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  status: "active" | "hidden";
  isFeatured: boolean;
  tags: string;
  variants: VariantRow[];
};

export type CategoryOption = { id: string; name: string; children: { id: string; name: string }[] };

const emptyVariant = (): VariantRow => ({ name: "", price: "", salePrice: "", saleEndsAt: "", sku: "", barcode: "", available: true });

export function ProductForm({
  action,
  initial,
  categories,
  onSaved,
}: {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  onSaved?: () => void;
  initial?: ProductFormValues;
  categories: CategoryOption[];
}) {
  const [variants, setVariants] = useState<VariantRow[]>(initial?.variants.length ? initial.variants : [emptyVariant()]);
  // خانة اسم الخيار ما تطلعش إلا لما يزيد لون ولا حجم، باش المنتج العادي يقعد اسم وسعر وبس
  const [multi, setMulti] = useState(variants.length > 1 || variants.some((v) => v.name));
  const isNew = !initial?.id;
  const F = texts.admin.productForm;

  const set = (i: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const addVariant = () => {
    setMulti(true);
    setVariants((vs) => [...vs, emptyVariant()]);
  };

  return (
    <ActionForm action={action} onSuccess={onSaved} className="space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <section className="card space-y-4 p-4">
        <Field label={F.name}>
          <input name="name" className="input" defaultValue={initial?.name} required maxLength={160} />
        </Field>
        <Field label={F.category}>
          <select name="categoryId" className="input" defaultValue={initial?.categoryId ?? ""} required>
            <option value="">{F.choose}</option>
            {categories.map((c) =>
              c.children.length ? (
                <optgroup key={c.id} label={c.name}>
                  <option value={c.id}>{fill(F.categoryGeneral, { name: c.name })}</option>
                  {c.children.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </optgroup>
              ) : (
                <option key={c.id} value={c.id}>{c.name}</option>
              ),
            )}
          </select>
        </Field>
        <Field label={isNew ? F.images : F.addImages}>
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple className="input file:me-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:font-bold file:text-brand" />
        </Field>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-black">{multi ? F.multiTitle : F.price}</h2>
        {variants.map((v, i) => (
          <VariantBox
            key={v.id ?? `new-${i}`}
            v={v}
            multi={multi}
            onChange={(patch) => set(i, patch)}
            onDelete={
              variants.length > 1
                ? () => {
                    if (!v.id || confirm(F.deleteVariantConfirm)) setVariants((vs) => vs.filter((_, j) => j !== i));
                  }
                : undefined
            }
          />
        ))}
        <button type="button" onClick={addVariant} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-3 text-sm font-bold text-brand">
          <PlusIcon /> {multi ? F.addAnother : F.addVariant}
        </button>
      </section>

      <section className="card p-4">
        <Field label={F.description}>
          <textarea name="description" className="input min-h-24" defaultValue={initial?.description} maxLength={5000} placeholder={texts.common.optional} />
        </Field>
      </section>

      {/* الحاجات اللي نادراً نحتاجوها مقفولة، تنفتح بس لما نضغطوا */}
      <details className="card p-4" open={initial?.status === "hidden" || undefined}>
        <summary className="cursor-pointer font-bold text-muted">{F.more}</summary>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label={F.status}>
            <select name="status" className="input" defaultValue={initial?.status ?? "active"}>
              <option value="active">{F.statusActive}</option>
              <option value="hidden">{F.statusHidden}</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2.5 font-bold">
            <input type="checkbox" name="isFeatured" defaultChecked={initial?.isFeatured} className="size-4 accent-[var(--brand)]" />
            {F.featured}
          </label>
          <Field label={F.tags}>
            <input name="tags" className="input" defaultValue={initial?.tags} />
          </Field>
          <Field label={F.slug}>
            <input name="slug" className="input" dir="ltr" defaultValue={initial?.slug} />
          </Field>
        </div>
      </details>

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur lg:-mx-6 lg:px-6">
        <Submit className="btn-primary w-full sm:w-auto sm:px-10">{isNew ? F.submitNew : F.submitEdit}</Submit>
      </div>
    </ActionForm>
  );
}

// خيار واحد: الاسم (لو فيه أكثر من واحد) والسعر ومتوفر. التخفيض والباركود مقفولين لين يضغط
function VariantBox({ v, multi, onChange, onDelete }: { v: VariantRow; multi: boolean; onChange: (p: Partial<VariantRow>) => void; onDelete?: () => void }) {
  const F = texts.admin.productForm;
  const [extra, setExtra] = useState(Boolean(v.salePrice || v.saleEndsAt || v.sku || v.barcode));
  return (
    <div className={multi ? "rounded-xl border border-line p-3" : ""}>
      <div className={multi ? "grid grid-cols-[1fr_7rem] gap-2" : ""}>
        {multi && (
          <Field label={F.variantName}>
            <input className="input" value={v.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={F.variantNamePlaceholder} required />
          </Field>
        )}
        <Field label={multi ? F.price : ""}>
          <input className="input" inputMode="decimal" value={v.price} onChange={(e) => onChange({ price: e.target.value })} placeholder={multi ? "" : F.pricePlaceholder} required />
        </Field>
      </div>

      {extra && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label={F.salePrice}>
            <input className="input" inputMode="decimal" value={v.salePrice} onChange={(e) => onChange({ salePrice: e.target.value })} />
          </Field>
          <Field label={F.saleEnds}>
            <input type="date" className="input" value={v.saleEndsAt} onChange={(e) => onChange({ saleEndsAt: e.target.value })} />
          </Field>
          <Field label={F.sku}>
            <input className="input" dir="ltr" value={v.sku} onChange={(e) => onChange({ sku: e.target.value })} />
          </Field>
          <Field label={F.barcode}>
            <input className="input" dir="ltr" value={v.barcode} onChange={(e) => onChange({ barcode: e.target.value })} />
          </Field>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={v.available} onChange={(e) => onChange({ available: e.target.checked })} className="size-4 accent-[var(--brand)]" />
          {F.available}
        </label>
        {!extra && (
          <button type="button" onClick={() => setExtra(true)} className="font-bold text-brand">{F.extra}</button>
        )}
        {onDelete && (
          <button type="button" onClick={onDelete} className="ms-auto inline-flex items-center gap-1 font-bold text-danger" aria-label={F.deleteVariant}>
            <TrashIcon className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label text-xs">{label}</span>}
      {children}
    </label>
  );
}
