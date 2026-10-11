import { db } from "@/lib/db";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Badge, PageHeader } from "@/components/admin/AdminUI";
import { deleteCategory, saveCategory } from "../../actions/category-actions";

export const metadata = { title: "الأقسام" };

type Cat = { id: string; name: string; slug: string; image: string | null; sortOrder: number; isActive: boolean; parentId: string | null; _count: { products: number; children: number } };

export default async function CategoriesAdmin() {
  const all = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true, children: true } } },
  });
  const roots = all.filter((c) => !c.parentId);

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="الأقسام" />
      <details className="card p-4">
        <summary className="cursor-pointer font-black text-brand">+ قسم جديد</summary>
        <CategoryFields roots={roots} />
      </details>
      <div className="space-y-3">
        {roots.map((r) => (
          <section key={r.id} className="card overflow-hidden">
            <Row c={r} roots={roots} />
            <div className="divide-y divide-line border-t border-line bg-surface/50 ps-6">
              {all.filter((c) => c.parentId === r.id).map((c) => <Row key={c.id} c={c} roots={roots} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Row({ c, roots }: { c: Cat; roots: Cat[] }) {
  const deletable = c._count.products === 0 && c._count.children === 0;
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
        {c.image ? <img src={c.image} alt="" className="size-9 rounded-lg object-cover" /> : <span className="size-9 rounded-lg bg-surface" />}
        <span className={`font-bold ${c.parentId ? "" : "text-lg"}`}>{c.name}</span>
        <span className="text-xs text-muted">{c._count.products} منتج</span>
        {!c.isActive && <Badge tone="danger">مخفي</Badge>}
        <span className="ms-auto text-xs font-bold text-brand group-open:hidden">تعديل</span>
      </summary>
      <div className="border-t border-dashed border-line px-4 pb-4">
        <CategoryFields c={c} roots={roots} />
        {deletable ? (
          <ConfirmButton action={deleteCategory.bind(null, c.id)} message={`حذف قسم «${c.name}»؟`} className="mt-2 text-sm font-bold text-danger">حذف القسم</ConfirmButton>
        ) : (
          <p className="mt-2 text-xs text-muted">ما ينفعش يتحذف لأن فيه منتجات أو أقسام فرعية. تقدر تخفيه.</p>
        )}
      </div>
    </details>
  );
}

function CategoryFields({ c, roots }: { c?: Cat; roots: Cat[] }) {
  return (
    <ActionForm action={saveCategory} resetOnSuccess={!c} className="mt-3 grid gap-3 sm:grid-cols-2">
      {c && <input type="hidden" name="id" value={c.id} />}
      <label><span className="label text-xs">الاسم</span><input name="name" defaultValue={c?.name} className="input" required /></label>
      <label>
        <span className="label text-xs">تحت قسم</span>
        <select name="parentId" defaultValue={c?.parentId ?? ""} className="input">
          <option value="">— قسم رئيسي —</option>
          {roots.filter((r) => r.id !== c?.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      <label><span className="label text-xs">رابط (slug)</span><input name="slug" defaultValue={c?.slug} dir="ltr" className="input" placeholder="تلقائي" /></label>
      <label><span className="label text-xs">الترتيب</span><input name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} className="input" /></label>
      <label><span className="label text-xs">صورة</span><input name="image" type="file" accept="image/*" className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-2.5 font-bold"><input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} className="size-4 accent-[var(--brand)]" />ظاهر</label>
      <div className="sm:col-span-2"><Submit>{c ? "حفظ" : "إضافة"}</Submit></div>
    </ActionForm>
  );
}
