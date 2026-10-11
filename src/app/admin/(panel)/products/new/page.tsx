import { brandOptions, categoryOptions } from "@/lib/admin-data";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { saveProduct } from "../../../actions/products";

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
