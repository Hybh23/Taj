import { db } from "@/lib/db";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PageHeader } from "@/components/admin/AdminUI";
import { deleteBrand, saveBrand } from "../../actions/brand-actions";

export const metadata = { title: "الماركات" };

export default async function BrandsAdmin() {
  const brands = await db.brand.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="الماركات" />
      <ActionForm action={saveBrand} resetOnSuccess className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex-1"><span className="label text-xs">ماركة جديدة</span><input name="name" className="input" required /></label>
        <label className="flex-1"><span className="label text-xs">شعار (اختياري)</span><input name="logo" type="file" accept="image/*" className="input" /></label>
        <Submit>إضافة</Submit>
      </ActionForm>
      <div className="card divide-y divide-line">
        {brands.length === 0 && <p className="p-6 text-center text-muted">ما فيش ماركات لسه. تقدر تضيفها كمان من فورم المنتج.</p>}
        {brands.map((b) => (
          <details key={b.id}>
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
              {b.logo ? <img src={b.logo} alt="" className="size-9 rounded-lg object-contain" /> : <span className="grid size-9 place-items-center rounded-lg bg-surface font-black text-muted">{b.name[0]}</span>}
              <span className="font-bold">{b.name}</span>
              <span className="text-xs text-muted">{b._count.products} منتج</span>
              <span className="ms-auto text-xs font-bold text-brand">تعديل</span>
            </summary>
            <div className="px-4 pb-4">
              <ActionForm action={saveBrand} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={b.id} />
                <label className="flex-1"><span className="label text-xs">الاسم</span><input name="name" defaultValue={b.name} className="input" required /></label>
                <label className="flex-1"><span className="label text-xs">شعار جديد</span><input name="logo" type="file" accept="image/*" className="input" /></label>
                <Submit>حفظ</Submit>
              </ActionForm>
              <ConfirmButton action={deleteBrand.bind(null, b.id)} message={`حذف «${b.name}»؟ المنتجات تبقى بدون ماركة.`} className="mt-2 text-sm font-bold text-danger">حذف</ConfirmButton>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
