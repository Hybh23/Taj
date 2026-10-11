import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { brandOptions, categoryOptions, toDateInput } from "@/lib/admin-dropdown-options";
import { fefoOrder } from "@/lib/stock-batches";
import { ProductForm } from "@/components/admin/ProductForm";
import { BatchManager } from "@/components/admin/BatchManager";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PageHeader } from "@/components/admin/AdminUI";
import { deleteProduct, deleteProductImage, makeImageCover, saveProduct } from "../../../actions/product-actions";

export const metadata = { title: "تعديل منتج" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const [p, categories, brands] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" }, include: { batches: { orderBy: fefoOrder } } },
      },
    }),
    categoryOptions(),
    brandOptions(),
  ]);
  if (!p) notFound();

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={p.name} />
      {sp.saved && <p className="rounded-xl bg-brand-soft p-3 text-sm font-bold text-brand-strong">تم حفظ التعديلات.</p>}
      {sp.created && <p className="rounded-xl bg-brand-soft p-3 text-sm font-bold text-brand-strong">تمت إضافة المنتج. <Link href={`/product/${p.slug}`} target="_blank" className="underline">شوفه في المتجر</Link></p>}

      {p.images.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-3 font-black">الصور</h2>
          <div className="flex flex-wrap gap-3">
            {p.images.map((img, i) => (
              <div key={img.id} className="w-28">
                <img src={img.url} alt="" className="aspect-square w-full rounded-xl border border-line object-cover" />
                <div className="mt-1 flex justify-between text-xs font-bold">
                  {i === 0 ? (
                    <span className="text-brand">الرئيسية</span>
                  ) : (
                    <form action={makeImageCover.bind(null, img.id)}><button className="text-ink/70 hover:text-brand">اجعلها رئيسية</button></form>
                  )}
                  <ConfirmButton action={deleteProductImage.bind(null, img.id)} message="حذف الصورة؟" className="text-danger">حذف</ConfirmButton>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProductForm
        key={p.updatedAt.getTime()}
        action={saveProduct}
        categories={categories}
        brands={brands}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          categoryId: p.categoryId,
          brandId: p.brandId ?? "",
          status: p.status,
          isFeatured: p.isFeatured,
          tags: p.tags.join("، "),
          lowStockThreshold: p.lowStockThreshold,
          variants: p.variants.map((v) => ({
            id: v.id,
            name: v.name,
            price: v.price.toString(),
            salePrice: v.salePrice?.toString() ?? "",
            saleEndsAt: toDateInput(v.saleEndsAt),
            sku: v.sku ?? "",
            barcode: v.barcode ?? "",
            stock: "",
            expiresAt: "",
            cost: "",
          })),
        }}
      />

      <BatchManager
        variants={p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          batches: v.batches.map((b) => ({
            id: b.id,
            quantity: b.quantity,
            initialQty: b.initialQty,
            expiresAt: toDateInput(b.expiresAt),
            costPrice: b.costPrice?.toString() ?? "",
            receivedAt: toDateInput(b.receivedAt),
            note: b.note ?? "",
          })),
        }))}
      />

      <section className="card border-danger/30 p-4">
        <h2 className="font-black text-danger">حذف المنتج</h2>
        <p className="mb-3 text-sm text-muted">الطلبات القديمة تبقى محفوظة باسم المنتج. لو تبي توقف بيعه بس، خليه «مخفي».</p>
        <ConfirmButton action={deleteProduct.bind(null, p.id)} message="حذف المنتج نهائياً مع صوره ومخزونه؟" className="btn-danger">حذف نهائي</ConfirmButton>
      </section>
    </div>
  );
}
