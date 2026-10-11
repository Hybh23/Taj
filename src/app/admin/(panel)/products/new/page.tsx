import { brandOptions, categoryOptions } from "@/lib/admin-dropdown-options";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/AdminUI";
import { saveProduct } from "../../../actions/product-actions";

export const metadata = { title: "منتج جديد" };

export default async function NewProductPage() {
  const [categories, brands] = await Promise.all([categoryOptions(), brandOptions()]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="منتج جديد" />
      <ProductForm action={saveProduct} categories={categories} brands={brands} />
    </div>
  );
}
