"use client";

// تعديل منتج (/admin/products/edit/?id=...): الصور، البيانات، الدفعات، والحذف

import { texts } from "@/texts";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { deleteImages } from "@/lib/image-upload";
import { productHref } from "@/lib/links";
import { attempt } from "../ActionForm";
import { PageHeader } from "../AdminUI";
import { BatchManager } from "../BatchManager";
import { ConfirmButton } from "../ConfirmButton";
import { ProductForm, type CategoryOption } from "../ProductForm";
import { saveProductFromForm } from "../save-product";
import { ErrorBox, Loading, NotFound } from "../../DataState";

type Batch = { id: string; quantity: number; initial_qty: number; expires_at: string | null; cost_price: number | null; received_at: string; note: string | null };
type Product = {
  id: string; name: string; slug: string; description: string; category_id: string; brand_id: string | null;
  status: "active" | "hidden"; is_featured: boolean; tags: string[]; low_stock_threshold: number; updated_at: string;
  images: { id: string; url: string }[];
  variants: {
    id: string; name: string; price: number; sale_price: number | null; sale_ends_at: string | null;
    sku: string | null; barcode: string | null; batches: Batch[];
  }[];
} | null;
type Options = { categories: CategoryOption[]; brands: { id: string; name: string }[] };

const day = (d: string | null) => (d ? d.slice(0, 10) : "");

export function EditProductView() {
  const sp = useSearchParams();
  const router = useRouter();
  const id = sp.get("id") ?? "";
  const { data: p, error, loading, reload } = useRpc<Product>(id ? "admin_product" : null, { p_id: id });
  const options = useRpc<Options>("admin_form_options");
  const [saved, setSaved] = useState(0);

  if (!id) return <NotFound />;
  if (error || options.error) return <ErrorBox message={(error || options.error)!} onRetry={reload} />;
  if (loading || !options.data) return <Loading />;
  if (!p) return <NotFound text={texts.admin.editProduct.notFound} />;

  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      await saveProductFromForm(form);
      return texts.admin.editProduct.saved;
    });

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={p.name} />
      {saved > 0 && <p key={saved} className="rounded-xl bg-brand-soft p-3 text-sm font-bold text-brand-strong">{texts.admin.editProduct.saved}</p>}
      {sp.get("created") && !saved && (
        <p className="rounded-xl bg-brand-soft p-3 text-sm font-bold text-brand-strong">
          {texts.admin.editProduct.created} <Link href={productHref(p.slug)} target="_blank" className="underline">{texts.admin.editProduct.viewInStore}</Link>
        </p>
      )}

      {p.images.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-3 font-black">{texts.admin.editProduct.images}</h2>
          <div className="flex flex-wrap gap-3">
            {p.images.map((img, i) => (
              <div key={img.id} className="w-28">
                <img src={img.url} alt="" className="aspect-square w-full rounded-xl border border-line object-cover" />
                <div className="mt-1 flex justify-between text-xs font-bold">
                  {i === 0 ? (
                    <span className="text-brand">{texts.admin.editProduct.cover}</span>
                  ) : (
                    <button onClick={() => rpc("admin_cover_image", { p_id: img.id }).then(reload)} className="text-ink/70 hover:text-brand">
                      {texts.admin.editProduct.makeCover}
                    </button>
                  )}
                  <ConfirmButton
                    action={async () => {
                      const url = await rpc<string>("admin_delete_image", { p_id: img.id });
                      await deleteImages([url]);
                      reload();
                    }}
                    message={texts.admin.editProduct.deleteImageConfirm}
                    className="text-danger"
                  >
                    {texts.common.delete}
                  </ConfirmButton>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProductForm
        // بعد كل حفظ، updated_at يتبدل والفورم يتحمل من جديد بالخيارات المحفوظة (بأرقامها)، فما يتكررش شي
        key={p.updated_at}
        action={save}
        onSaved={() => {
          setSaved(Date.now());
          reload();
        }}
        categories={options.data.categories}
        brands={options.data.brands}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          categoryId: p.category_id,
          brandId: p.brand_id ?? "",
          status: p.status,
          isFeatured: p.is_featured,
          tags: p.tags.join("، "),
          lowStockThreshold: p.low_stock_threshold,
          variants: p.variants.map((v) => ({
            id: v.id,
            name: v.name,
            price: String(v.price),
            salePrice: v.sale_price == null ? "" : String(v.sale_price),
            saleEndsAt: day(v.sale_ends_at),
            sku: v.sku ?? "",
            barcode: v.barcode ?? "",
            stock: "",
            expiresAt: "",
            cost: "",
          })),
        }}
      />

      <BatchManager
        onChange={reload}
        variants={p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          batches: v.batches.map((b) => ({
            id: b.id,
            quantity: b.quantity,
            initialQty: b.initial_qty,
            expiresAt: day(b.expires_at),
            costPrice: b.cost_price == null ? "" : String(b.cost_price),
            receivedAt: day(b.received_at),
            note: b.note ?? "",
          })),
        }))}
      />

      <section className="card border-danger/30 p-4">
        <h2 className="font-black text-danger">{texts.admin.editProduct.deleteTitle}</h2>
        <p className="mb-3 text-sm text-muted">{texts.admin.editProduct.deleteHelp}</p>
        <ConfirmButton
          action={async () => {
            const urls = await rpc<string[]>("admin_delete_product", { p_id: p.id });
            await deleteImages(urls);
            router.replace("/admin/products/");
          }}
          message={texts.admin.editProduct.deleteConfirm}
          className="btn-danger"
        >
          {texts.admin.editProduct.deleteButton}
        </ConfirmButton>
      </section>
    </div>
  );
}
