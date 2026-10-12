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
          <label className="label">{texts.admin.productForm.name}</label>
          <input name="name" className="input" defaultValue={initial?.name} required maxLength={160} />
        </div>
        <div>
          <label className="label">{texts.admin.productForm.category}</label>
          <select name="categoryId" className="input" defaultValue={initial?.categoryId ?? ""} required>
            <option value="">{texts.admin.productForm.choose}</option>
            {categories.map((c) =>
              c.children.length ? (
                <optgroup key={c.id} label={c.name}>
                  <option value={c.id}>{fill(texts.admin.productForm.categoryGeneral, { name: c.name })}</option>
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
            <label className="label">{texts.admin.productForm.brand}</label>
            <button type="button" className="mb-1.5 text-xs font-bold text-brand" onClick={() => setBrandMode((m) => (m === "pick" ? "new" : "pick"))}>
              {brandMode === "pick" ? texts.admin.productForm.newBrand : texts.admin.productForm.pickBrand}
            </button>
          </div>
          {brandMode === "pick" ? (
            <select name="brandId" className="input" defaultValue={initial?.brandId ?? ""}>
              <option value="">{texts.admin.productForm.noBrand}</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          ) : (
            <input name="newBrand" className="input" placeholder={texts.admin.productForm.brandPlaceholder} maxLength={60} autoFocus />
          )}
        </div>
        <div className="md:col-span-2">
          <label className="label">{texts.admin.productForm.description}</label>
          <textarea name="description" className="input min-h-32" defaultValue={initial?.description} maxLength={5000} placeholder={texts.admin.productForm.descriptionPlaceholder} />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-black">{texts.admin.productForm.pricesTitle}</h2>
            <p className="text-xs text-muted">{texts.admin.productForm.pricesHelp}</p>
          </div>
          <button type="button" className="btn-ghost shrink-0" onClick={() => setVariants((vs) => [...vs, emptyVariant()])}>
            <PlusIcon /> {texts.admin.productForm.addVariant}
          </button>
        </div>
        {variants.map((v, i) => (
          <div key={v.id ?? `new-${i}`} className="rounded-xl border border-line p-3">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {multi && (
                <Field label={texts.admin.productForm.variantName} className="col-span-2 md:col-span-1">
                  <input className="input" value={v.name} onChange={(e) => set(i, { name: e.target.value })} placeholder={texts.admin.productForm.variantNamePlaceholder} />
                </Field>
              )}
              <Field label={texts.admin.productForm.price}>
                <input className="input" inputMode="decimal" value={v.price} onChange={(e) => set(i, { price: e.target.value })} required />
              </Field>
              <Field label={texts.admin.productForm.salePrice}>
                <input className="input" inputMode="decimal" value={v.salePrice} onChange={(e) => set(i, { salePrice: e.target.value })} placeholder={texts.common.optional} />
              </Field>
              <Field label={texts.admin.productForm.saleEnds}>
                <input type="date" className="input" value={v.saleEndsAt} onChange={(e) => set(i, { saleEndsAt: e.target.value })} />
              </Field>
              <Field label={texts.admin.productForm.sku}>
                <input className="input" dir="ltr" value={v.sku} onChange={(e) => set(i, { sku: e.target.value })} placeholder={texts.common.optional} />
              </Field>
              <Field label={texts.admin.productForm.barcode}>
                <input className="input" dir="ltr" value={v.barcode} onChange={(e) => set(i, { barcode: e.target.value })} placeholder={texts.common.optional} />
              </Field>
            </div>
            {!v.id && (
              <div className="mt-3 grid grid-cols-3 gap-3 rounded-lg bg-surface p-3">
                <Field label={texts.admin.productForm.stock}>
                  <input className="input" inputMode="numeric" value={v.stock} onChange={(e) => set(i, { stock: e.target.value })} placeholder="0" />
                </Field>
                <Field label={texts.admin.productForm.expiresAt}>
                  <input type="date" className="input" value={v.expiresAt} onChange={(e) => set(i, { expiresAt: e.target.value })} />
                </Field>
                <Field label={texts.admin.productForm.cost}>
                  <input className="input" inputMode="decimal" value={v.cost} onChange={(e) => set(i, { cost: e.target.value })} placeholder={texts.admin.productForm.costPlaceholder} />
                </Field>
              </div>
            )}
            {variants.length > 1 && (
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-danger"
                onClick={() => {
                  if (!v.id || confirm(texts.admin.productForm.deleteVariantConfirm)) setVariants((vs) => vs.filter((_, j) => j !== i));
                }}
              >
                <TrashIcon className="size-3.5" /> {texts.admin.productForm.deleteVariant}
              </button>
            )}
          </div>
        ))}
        {!isNew && <p className="text-xs text-muted">{texts.admin.productForm.existingStockNote}</p>}
      </section>

      <section className="card grid gap-4 p-4 md:grid-cols-2">
        <Field label={isNew ? texts.admin.productForm.images : texts.admin.productForm.addImages}>
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple className="input file:me-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:font-bold file:text-brand" />
        </Field>
        <Field label={texts.admin.productForm.tags}>
          <input name="tags" className="input" defaultValue={initial?.tags} placeholder={texts.admin.productForm.tagsPlaceholder} />
        </Field>
        <Field label={texts.admin.productForm.slug}>
          <input name="slug" className="input" dir="ltr" defaultValue={initial?.slug} placeholder={texts.admin.productForm.slugPlaceholder} />
        </Field>
        <Field label={texts.admin.productForm.lowStock}>
          <input name="lowStockThreshold" type="number" min={0} className="input" defaultValue={initial?.lowStockThreshold ?? 3} />
        </Field>
        <Field label={texts.admin.productForm.status}>
          <select name="status" className="input" defaultValue={initial?.status ?? "active"}>
            <option value="active">{texts.admin.productForm.statusActive}</option>
            <option value="hidden">{texts.admin.productForm.statusHidden}</option>
          </select>
        </Field>
        <label className="flex items-center gap-2 self-end pb-2.5 font-bold">
          <input type="checkbox" name="isFeatured" defaultChecked={initial?.isFeatured} className="size-4 accent-[var(--brand)]" />
          {texts.admin.productForm.featured}
        </label>
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur lg:-mx-6 lg:px-6">
        <Submit className="btn-primary w-full sm:w-auto sm:px-10">{isNew ? texts.admin.productForm.submitNew : texts.admin.productForm.submitEdit}</Submit>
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
