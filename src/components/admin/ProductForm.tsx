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
  // سعر واحد للمنتج، والدرجات (ولا الأحجام) أسماء بس. كل درجة تاخذ نفس السعر إلا لو بدلناه ليها
  const [prices, setPrices] = useState(() => fromVariants(initial?.variants ?? []));
  const isNew = !initial?.id;
  const F = texts.admin.productForm;

  return (
    <ActionForm action={action} onSuccess={onSaved} className="space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(toVariants(prices))} />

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

      <PriceSection value={prices} onChange={setPrices} />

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

// ─── السعر والدرجات ───
type Shade = { id?: string; name: string; price: string; available: boolean; sku: string; barcode: string };
type Prices = {
  price: string;
  salePrice: string;
  saleEndsAt: string;
  // لما ما فيش درجات: المنتج نفسه خيار واحد من غير اسم
  single: Shade;
  shades: Shade[];
};

const blankShade = (name = ""): Shade => ({ name, price: "", available: true, sku: "", barcode: "" });

// من الخيارات المحفوظة للفورم: السعر اللي يتكرر أكثر هو سعر المنتج، والباقي «سعر مختلف»
export function fromVariants(vs: VariantRow[]): Prices {
  const counts = new Map<string, number>();
  for (const v of vs) counts.set(v.price, (counts.get(v.price) ?? 0) + 1);
  const price = [...counts].sort((x, y) => y[1] - x[1])[0]?.[0] ?? "";
  const first = vs[0];
  const toShade = (v: VariantRow): Shade => ({ id: v.id, name: v.name, price: v.price === price ? "" : v.price, available: v.available, sku: v.sku, barcode: v.barcode });
  const named = vs.length > 1 || vs.some((v) => v.name);
  return {
    price,
    salePrice: first?.salePrice ?? "",
    saleEndsAt: first?.saleEndsAt ?? "",
    single: !named && first ? toShade(first) : blankShade(),
    shades: named ? vs.map(toShade) : [],
  };
}

export function toVariants(p: Prices): VariantRow[] {
  // الخانات الفاضية ما نحسبوهمش. لو ما فيش ولا درجة باسم، المنتج خيار واحد من غير اسم
  const named = p.shades.filter((s) => s.name.trim());
  const rows = named.length ? named.map((s, i) => (i === 0 && !named.some((x) => x.id) && p.single.id ? { ...s, id: p.single.id } : s)) : [p.single];
  return rows.map((s) => ({
    id: s.id,
    name: named.length ? s.name.trim() : "",
    price: s.price || p.price,
    salePrice: p.salePrice,
    saleEndsAt: p.saleEndsAt,
    sku: s.sku,
    barcode: s.barcode,
    available: s.available,
  }));
}

function PriceSection({ value: p, onChange }: { value: Prices; onChange: (p: Prices) => void }) {
  const F = texts.admin.productForm;
  const [sale, setSale] = useState(Boolean(p.salePrice));
  const [focus, setFocus] = useState(-1);

  const setShade = (i: number, patch: Partial<Shade>) => onChange({ ...p, shades: p.shades.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const add = () => {
    setFocus(p.shades.length);
    onChange({ ...p, shades: [...p.shades, blankShade()] });
  };
  const remove = (i: number) => {
    const s = p.shades[i];
    if (s.id && !confirm(F.deleteVariantConfirm)) return;
    onChange({ ...p, shades: p.shades.filter((_, j) => j !== i) });
  };

  return (
    <section className="card space-y-4 p-4">
      <Field label={F.price}>
        <input className="input" inputMode="decimal" value={p.price} onChange={(e) => onChange({ ...p, price: e.target.value })} required />
      </Field>

      {p.shades.length > 0 && (
        <div className="space-y-3">
          <span className="label text-xs">{F.shades}</span>
          {p.shades.map((s, i) => (
            <ShadeRow key={s.id ?? `n${i}`} s={s} mainPrice={p.price} autoFocus={i === focus} onChange={(patch) => setShade(i, patch)} onRemove={() => remove(i)} />
          ))}
        </div>
      )}

      <button type="button" onClick={add} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-3 text-sm font-bold text-brand">
        <PlusIcon /> {p.shades.length ? F.addAnotherShade : F.addShade}
      </button>

      {p.shades.length === 0 && (
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={!p.single.available} onChange={(e) => onChange({ ...p, single: { ...p.single, available: !e.target.checked } })} className="size-4 accent-[var(--brand)]" />
          {F.soldOut}
        </label>
      )}

      {sale ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label={F.salePrice}>
            <input className="input" inputMode="decimal" value={p.salePrice} onChange={(e) => onChange({ ...p, salePrice: e.target.value })} />
          </Field>
          <Field label={F.saleEnds}>
            <input type="date" className="input" value={p.saleEndsAt} onChange={(e) => onChange({ ...p, saleEndsAt: e.target.value })} />
          </Field>
        </div>
      ) : (
        <button type="button" onClick={() => setSale(true)} className="text-sm font-bold text-brand">{F.addSale}</button>
      )}
    </section>
  );
}

// درجة وحدة: خانة للاسم بس. السعر المختلف يطلع لما يضغط عليه
function ShadeRow({ s, mainPrice, autoFocus, onChange, onRemove }: { s: Shade; mainPrice: string; autoFocus: boolean; onChange: (p: Partial<Shade>) => void; onRemove: () => void }) {
  const F = texts.admin.productForm;
  const [other, setOther] = useState(Boolean(s.price));
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="flex gap-2">
        <input className="input" value={s.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={F.shadePlaceholder} autoFocus={autoFocus} />
        <button type="button" onClick={onRemove} className="grid size-11 shrink-0 place-items-center text-danger" aria-label={F.deleteVariant}>
          <TrashIcon className="size-5" />
        </button>
      </div>
      {other && (
        <div className="mt-2">
          <Field label={F.otherPrice}>
            <input className="input" inputMode="decimal" value={s.price} onChange={(e) => onChange({ price: e.target.value })} placeholder={mainPrice} />
          </Field>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" checked={!s.available} onChange={(e) => onChange({ available: !e.target.checked })} className="size-4 accent-[var(--brand)]" />
          {F.soldOut}
        </label>
        {!other && (
          <button type="button" onClick={() => setOther(true)} className="font-bold text-brand">{F.otherPrice}</button>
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
