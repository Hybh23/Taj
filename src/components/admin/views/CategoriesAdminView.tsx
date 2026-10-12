"use client";

// الأقسام: رئيسية وتحتها فرعية. إضافة، تعديل، إخفاء، وحذف (لو فاضي)

import { fill, texts } from "@/texts";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { deleteImages, filesFrom, uploadImage } from "@/lib/image-upload";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { Badge, PageHeader } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Cat = {
  id: string; name: string; slug: string; image: string | null; parent_id: string | null;
  sort_order: number; is_active: boolean; productCount: number; childCount: number;
};

export function CategoriesAdminView() {
  const { data, error, reload } = useRpc<Cat[]>("admin_categories");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const roots = data.filter((c) => !c.parent_id);

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title={texts.admin.categories.title} />
      <details className="card p-4">
        <summary className="cursor-pointer font-black text-brand">{texts.admin.categories.new}</summary>
        <CategoryFields roots={roots} onSaved={reload} />
      </details>
      <div className="space-y-3">
        {roots.map((r) => (
          <section key={r.id} className="card overflow-hidden">
            <Row c={r} roots={roots} onSaved={reload} />
            <div className="divide-y divide-line border-t border-line bg-surface/50 ps-6">
              {data.filter((c) => c.parent_id === r.id).map((c) => <Row key={c.id} c={c} roots={roots} onSaved={reload} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Row({ c, roots, onSaved }: { c: Cat; roots: Cat[]; onSaved: () => void }) {
  const deletable = c.productCount === 0 && c.childCount === 0;
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
        {c.image ? <img src={c.image} alt="" className="size-9 rounded-lg object-cover" /> : <span className="size-9 rounded-lg bg-surface" />}
        <span className={`font-bold ${c.parent_id ? "" : "text-lg"}`}>{c.name}</span>
        <span className="text-xs text-muted">{fill(texts.admin.categories.productCount, { count: c.productCount })}</span>
        {!c.is_active && <Badge tone="danger">{texts.common.hidden}</Badge>}
        <span className="ms-auto text-xs font-bold text-brand group-open:hidden">{texts.common.edit}</span>
      </summary>
      <div className="border-t border-dashed border-line px-4 pb-4">
        <CategoryFields c={c} roots={roots} onSaved={onSaved} />
        {deletable ? (
          <ConfirmButton
            action={async () => {
              const img = await rpc<string | null>("admin_delete_category", { p_id: c.id });
              await deleteImages([img]);
              onSaved();
            }}
            message={fill(texts.admin.categories.deleteConfirm, { name: c.name })}
            className="mt-2 text-sm font-bold text-danger"
          >
            {texts.admin.categories.deleteButton}
          </ConfirmButton>
        ) : (
          <p className="mt-2 text-xs text-muted">{texts.admin.categories.cannotDelete}</p>
        )}
      </div>
    </details>
  );
}

function CategoryFields({ c, roots, onSaved }: { c?: Cat; roots: Cat[]; onSaved: () => void }) {
  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      const [file] = filesFrom(form, "image");
      const image = file ? await uploadImage(file, "categories") : null;
      await rpc("admin_save_category", {
        p: {
          id: c?.id ?? null,
          name: str(form, "name"),
          slug: str(form, "slug"),
          parentId: str(form, "parentId") || null,
          sortOrder: Number(str(form, "sortOrder") || 0),
          isActive: form.get("isActive") === "on",
          image,
        },
      });
      if (image && c?.image) await deleteImages([c.image]);
      return texts.admin.categories.saved;
    });

  return (
    <ActionForm action={save} onSuccess={onSaved} resetOnSuccess={!c} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label><span className="label text-xs">{texts.admin.categories.name}</span><input name="name" defaultValue={c?.name} className="input" required /></label>
      <label>
        <span className="label text-xs">{texts.admin.categories.parent}</span>
        <select name="parentId" defaultValue={c?.parent_id ?? ""} className="input">
          <option value="">{texts.admin.categories.noParent}</option>
          {roots.filter((r) => r.id !== c?.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      <label><span className="label text-xs">{texts.admin.categories.slug}</span><input name="slug" defaultValue={c?.slug} dir="ltr" className="input" placeholder={texts.admin.categories.slugPlaceholder} /></label>
      <label><span className="label text-xs">{texts.admin.categories.sortOrder}</span><input name="sortOrder" type="number" defaultValue={c?.sort_order ?? 0} className="input" /></label>
      <label><span className="label text-xs">{texts.admin.categories.image}</span><input name="image" type="file" accept="image/*" className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-2.5 font-bold"><input type="checkbox" name="isActive" defaultChecked={c?.is_active ?? true} className="size-4 accent-[var(--brand)]" />{texts.common.visible}</label>
      <div className="sm:col-span-2"><Submit>{c ? texts.common.save : texts.common.add}</Submit></div>
    </ActionForm>
  );
}
