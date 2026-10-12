"use client";

// إعلانات الصفحة الرئيسية. الشريحة الأولى دايماً الشعار، والإعلانات بعدها بالترتيب

import { useState } from "react";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { deleteImages, filesFrom, uploadImage } from "@/lib/image-upload";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { Badge, PageHeader } from "../AdminUI";
import { LogoHero } from "../../Logo";
import { ErrorBox, Loading } from "../../DataState";

type Banner = { id: string; title: string; subtitle: string; image: string | null; link: string | null; bg_color: string; sort_order: number; is_active: boolean };

export function BannersAdminView() {
  const { data, error, reload } = useRpc<Banner[]>("admin_banners");
  // فورم «إعلان جديد» يقعد مفتوح بعد الحفظ باش رسالة «تم» تبان
  const [adding, setAdding] = useState<boolean | null>(null);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="الإعلانات (شرائح الصفحة الرئيسية)" />
      <p className="text-sm text-muted">الشريحة الأولى دايماً شعار تاج. الإعلانات تظهر بعدها بالترتيب وتتحرك يمين ويسار. المقاس المناسب للصورة 1600×600.</p>
      <div className="card overflow-hidden">
        <div className="aspect-[21/8] max-h-40"><LogoHero /></div>
        <p className="p-3 text-xs text-muted">الشريحة الثابتة: الشعار</p>
      </div>
      <details className="card p-4" open={adding ?? data.length === 0} onToggle={(e) => setAdding(e.currentTarget.open)}>
        <summary className="cursor-pointer font-black text-brand">+ إعلان جديد</summary>
        <BannerFields onSaved={reload} />
      </details>
      {data.map((b) => (
        <div key={b.id} className="card overflow-hidden">
          <div className="relative aspect-[21/8] max-h-48" style={{ backgroundColor: b.bg_color }}>
            {b.image && <img src={b.image} alt="" className="h-full w-full object-cover" />}
            <div className="absolute bottom-2 right-3 text-white drop-shadow">
              <p className="font-black">{b.title}</p>
              <p className="text-sm">{b.subtitle}</p>
            </div>
            {!b.is_active && <span className="absolute top-2 left-2"><Badge tone="danger">مخفي</Badge></span>}
          </div>
          <details className="p-4">
            <summary className="cursor-pointer text-sm font-bold text-brand">تعديل</summary>
            <BannerFields b={b} onSaved={reload} />
            <ConfirmButton
              action={async () => {
                const img = await rpc<string | null>("admin_delete_banner", { p_id: b.id });
                await deleteImages([img]);
                reload();
              }}
              message="حذف الإعلان؟"
              className="mt-2 text-sm font-bold text-danger"
            >
              حذف
            </ConfirmButton>
          </details>
        </div>
      ))}
    </div>
  );
}

function BannerFields({ b, onSaved }: { b?: Banner; onSaved: () => void }) {
  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      const [file] = filesFrom(form, "image");
      const image = file ? await uploadImage(file, "banners") : null;
      await rpc("admin_save_banner", {
        p: {
          id: b?.id ?? null,
          title: str(form, "title"),
          subtitle: str(form, "subtitle"),
          link: str(form, "link"),
          bgColor: str(form, "bgColor"),
          sortOrder: Number(str(form, "sortOrder") || 0),
          isActive: form.get("isActive") === "on",
          image,
        },
      });
      if (image && b?.image) await deleteImages([b.image]);
      return "تم حفظ الإعلان";
    });

  return (
    <ActionForm action={save} onSuccess={onSaved} resetOnSuccess={!b} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className="label text-xs">الصورة</span><input name="image" type="file" accept="image/*" className="input" /></label>
      <label><span className="label text-xs">العنوان</span><input name="title" defaultValue={b?.title} className="input" placeholder="تخفيضات الصيف" /></label>
      <label><span className="label text-xs">نص صغير</span><input name="subtitle" defaultValue={b?.subtitle} className="input" placeholder="لين 30% على العطور" /></label>
      <label><span className="label text-xs">الرابط لما يضغط عليه</span><input name="link" defaultValue={b?.link ?? ""} dir="ltr" className="input" placeholder="/category/?slug=perfumes" /></label>
      <label><span className="label text-xs">لون الخلفية</span><input name="bgColor" type="color" defaultValue={b?.bg_color ?? "#F6E7A6"} className="input h-11 p-1" /></label>
      <label><span className="label text-xs">الترتيب</span><input name="sortOrder" type="number" defaultValue={b?.sort_order ?? 0} className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-2.5 font-bold"><input type="checkbox" name="isActive" defaultChecked={b?.is_active ?? true} className="size-4 accent-[var(--brand)]" />ظاهر</label>
      <div className="sm:col-span-2"><Submit>{b ? "حفظ" : "إضافة"}</Submit></div>
    </ActionForm>
  );
}
