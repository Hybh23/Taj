"use client";

// إضافة منتج جديد. بعد الحفظ يمشي لصفحة تعديله (باش نزيدوا دفعات أو صور)

import { texts } from "@/texts";
import { useRouter } from "next/navigation";
import { useRpc } from "@/lib/use-rpc";
import { adminProductHref } from "@/lib/links";
import { attempt } from "../ActionForm";
import { PageHeader } from "../AdminUI";
import { ProductForm, type CategoryOption } from "../ProductForm";
import { saveProductFromForm } from "../save-product";
import { ErrorBox, Loading } from "../../DataState";

type Options = { categories: CategoryOption[]; brands: { id: string; name: string }[] };

export function NewProductView() {
  const router = useRouter();
  const { data, error, reload } = useRpc<Options>("admin_form_options");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      const id = await saveProductFromForm(form);
      router.replace(adminProductHref(id) + "&created=1");
      return texts.admin.products.added;
    });

  return (
    <div className="max-w-4xl">
      <PageHeader title={texts.pageTitles.adminNewProduct} />
      <ProductForm action={save} categories={data.categories} brands={data.brands} />
    </div>
  );
}
