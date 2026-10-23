"use client";

// إعلانات الصفحة الرئيسية. الشريحة الأولى دايماً الشعار، والإعلانات بعدها بالترتيب

import { texts } from "@/texts";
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
      <PageHeader title={texts.admin.banners.title} />
      <p className="text-sm text-muted">{texts.admin.banners.help}</p>
      <div className="card overflow-hidden">
        <div className="aspect-[21/8] max-h-40"><LogoHero /></div>
        <p className="p-3 text-xs text-muted">{texts.admin.banners.fixedSlide}</p>
      </div>
      <details className="card p-4" open={adding ?? data.length === 0} onToggle={(e) => setAdding(e.currentTarget.open)}>
        <summary className="cursor-pointer font-black text-brand">{texts.admin.banners.new}</summary>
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
            {!b.is_active && <span className="absolute top-2 left-2"><Badge tone="danger">{texts.common.hidden}</Badge></span>}
          </div>
          <details className="p-4">
            <summary className="cursor-pointer text-sm font-bold text-brand">{texts.common.edit}</summary>
            <BannerFields b={b} onSaved={reload} />
            <ConfirmButton
              action={async () => {
                const img = await rpc<string | null>("admin_delete_banner", { p_id: b.id });
                await deleteImages([img]);
                reload();
              }}
              message={texts.admin.banners.deleteConfirm}
              className="mt-2 text-sm font-bold text-danger"
            >
              {texts.common.delete}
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
      return texts.admin.banners.saved;
    });

  return (
    <ActionForm action={save} onSuccess={onSaved} resetOnSuccess={!b} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className="label text-xs">{texts.admin.banners.image}</span><input name="image" type="file" accept="image/*" className="input" /></label>
      <label><span className="label text-xs">{texts.admin.banners.bannerTitle}</span><input name="title" defaultValue={b?.title} className="input" placeholder={texts.admin.banners.titlePlaceholder} /></label>
      <label><span className="label text-xs">{texts.admin.banners.subtitle}</span><input name="subtitle" defaultValue={b?.subtitle} className="input" placeholder={texts.admin.banners.subtitlePlaceholder} /></label>
      <label><span className="label text-xs">{texts.admin.banners.link}</span><input name="link" defaultValue={b?.link ?? ""} dir="ltr" className="input" placeholder="/category/?slug=perfumes" /></label>
      <label><span className="label text-xs">{texts.admin.banners.bgColor}</span><input name="bgColor" type="color" defaultValue={b?.bg_color ?? "#F4ECE4"} className="input h-11 p-1" /></label>
      <label><span className="label text-xs">{texts.admin.banners.sortOrder}</span><input name="sortOrder" type="number" defaultValue={b?.sort_order ?? 0} className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-2.5 font-bold"><input type="checkbox" name="isActive" defaultChecked={b?.is_active ?? true} className="size-4 accent-[var(--brand)]" />{texts.common.visible}</label>
      <div className="sm:col-span-2"><Submit>{b ? texts.common.save : texts.common.add}</Submit></div>
    </ActionForm>
  );
}
