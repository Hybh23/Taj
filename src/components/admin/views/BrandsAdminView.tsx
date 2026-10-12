"use client";

// الماركات: إضافة، تعديل الاسم والشعار، وحذف (المنتجات تقعد بدون ماركة)

import { fill, texts } from "@/texts";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { deleteImages, filesFrom, uploadImage } from "@/lib/image-upload";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { PageHeader } from "../AdminUI";
import { ErrorBox, Loading } from "../../DataState";

type Brand = { id: string; name: string; logo: string | null; productCount: number };

const saveBrand = (id: string | null, oldLogo: string | null) => (_: unknown, form: FormData) =>
  attempt(async () => {
    const [file] = filesFrom(form, "logo");
    const logo = file ? await uploadImage(file, "brands") : null;
    await rpc("admin_save_brand", { p: { id, name: str(form, "name"), logo } });
    if (logo && oldLogo) await deleteImages([oldLogo]);
  });

export function BrandsAdminView() {
  const { data, error, reload } = useRpc<Brand[]>("admin_brands");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title={texts.admin.brands.title} />
      <ActionForm action={saveBrand(null, null)} onSuccess={reload} resetOnSuccess className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex-1"><span className="label text-xs">{texts.admin.brands.new}</span><input name="name" className="input" required /></label>
        <label className="flex-1"><span className="label text-xs">{texts.admin.brands.logoOptional}</span><input name="logo" type="file" accept="image/*" className="input" /></label>
        <Submit>{texts.common.add}</Submit>
      </ActionForm>
      <div className="card divide-y divide-line">
        {data.length === 0 && <p className="p-6 text-center text-muted">{texts.admin.brands.empty}</p>}
        {data.map((b) => (
          <details key={b.id}>
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
              {b.logo ? <img src={b.logo} alt="" className="size-9 rounded-lg object-contain" /> : <span className="grid size-9 place-items-center rounded-lg bg-surface font-black text-muted">{b.name[0]}</span>}
              <span className="font-bold">{b.name}</span>
              <span className="text-xs text-muted">{fill(texts.admin.brands.productCount, { count: b.productCount })}</span>
              <span className="ms-auto text-xs font-bold text-brand">{texts.common.edit}</span>
            </summary>
            <div className="px-4 pb-4">
              <ActionForm action={saveBrand(b.id, b.logo)} onSuccess={reload} className="flex flex-wrap items-end gap-3">
                <label className="flex-1"><span className="label text-xs">{texts.admin.brands.name}</span><input name="name" defaultValue={b.name} className="input" required /></label>
                <label className="flex-1"><span className="label text-xs">{texts.admin.brands.newLogo}</span><input name="logo" type="file" accept="image/*" className="input" /></label>
                <Submit>{texts.common.save}</Submit>
              </ActionForm>
              <ConfirmButton
                action={async () => {
                  const logo = await rpc<string | null>("admin_delete_brand", { p_id: b.id });
                  await deleteImages([logo]);
                  reload();
                }}
                message={fill(texts.admin.brands.deleteConfirm, { name: b.name })}
                className="mt-2 text-sm font-bold text-danger"
              >
                {texts.common.delete}
              </ConfirmButton>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
