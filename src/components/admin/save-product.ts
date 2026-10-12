// حفظ المنتج من الفورم: نرفع الصور الجديدة، ونبعث البيانات لدالة admin_save_product

import { rpc } from "@/lib/supabase";
import { filesFrom, uploadImage } from "@/lib/image-upload";
import { str } from "./ActionForm";
import type { VariantRow } from "./ProductForm";

export async function saveProductFromForm(form: FormData): Promise<string> {
  const variants = JSON.parse(str(form, "variants") || "[]") as VariantRow[];
  const id = await rpc<string>("admin_save_product", {
    p: {
      id: str(form, "id") || null,
      name: str(form, "name"),
      slug: str(form, "slug"),
      description: str(form, "description"),
      categoryId: str(form, "categoryId"),
      brandId: str(form, "brandId"),
      newBrand: str(form, "newBrand"),
      status: str(form, "status") || "active",
      isFeatured: form.get("isFeatured") === "on",
      tags: str(form, "tags").split(/[,،]/).map((t) => t.trim()).filter(Boolean).slice(0, 20),
      lowStockThreshold: Number(str(form, "lowStockThreshold") || 3),
      variants: variants.map((v) => ({
        id: v.id,
        name: v.name.trim(),
        price: v.price === "" ? null : Number(v.price),
        salePrice: v.salePrice,
        saleEndsAt: v.saleEndsAt,
        sku: v.sku,
        barcode: v.barcode,
        stock: v.stock,
        expiresAt: v.expiresAt,
        cost: v.cost,
      })),
    },
  });

  const files = filesFrom(form, "images");
  if (files.length) {
    const urls: string[] = [];
    for (const f of files) urls.push(await uploadImage(f, "products"));
    await rpc("admin_add_images", { p_product_id: id, p_urls: urls });
  }
  return id;
}
