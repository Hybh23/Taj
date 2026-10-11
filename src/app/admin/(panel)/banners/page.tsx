import { db } from "@/lib/db";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Badge, PageHeader } from "@/components/admin/AdminUI";
import { LogoHero } from "@/components/Logo";
import { deleteBanner, saveBanner } from "../../actions/banner-actions";

export const metadata = { title: "الإعلانات" };

type B = { id: string; title: string; subtitle: string; image: string | null; link: string | null; bgColor: string; sortOrder: number; isActive: boolean };

export default async function BannersAdmin() {
  const banners = await db.banner.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="الإعلانات (شرائح الصفحة الرئيسية)" />
      <p className="text-sm text-muted">الشريحة الأولى دايماً شعار تاج. الإعلانات تظهر بعدها بالترتيب وتتحرك يمين ويسار. المقاس المناسب للصورة 1600×600.</p>
      <div className="card overflow-hidden">
        <div className="aspect-[21/8] max-h-40"><LogoHero /></div>
        <p className="p-3 text-xs text-muted">الشريحة الثابتة: الشعار</p>
      </div>
      <details className="card p-4" open={banners.length === 0}>
        <summary className="cursor-pointer font-black text-brand">+ إعلان جديد</summary>
        <BannerFields />
      </details>
      {banners.map((b) => (
        <div key={b.id} className="card overflow-hidden">
          <div className="relative aspect-[21/8] max-h-48" style={{ backgroundColor: b.bgColor }}>
            {b.image && <img src={b.image} alt="" className="h-full w-full object-cover" />}
            <div className="absolute bottom-2 right-3 text-white drop-shadow">
              <p className="font-black">{b.title}</p>
              <p className="text-sm">{b.subtitle}</p>
            </div>
            {!b.isActive && <span className="absolute top-2 left-2"><Badge tone="danger">مخفي</Badge></span>}
          </div>
          <details className="p-4">
            <summary className="cursor-pointer text-sm font-bold text-brand">تعديل</summary>
            <BannerFields b={b} />
            <ConfirmButton action={deleteBanner.bind(null, b.id)} message="حذف الإعلان؟" className="mt-2 text-sm font-bold text-danger">حذف</ConfirmButton>
          </details>
        </div>
      ))}
    </div>
  );
}

function BannerFields({ b }: { b?: B }) {
  return (
    <ActionForm action={saveBanner} resetOnSuccess={!b} className="mt-3 grid gap-3 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <label className="sm:col-span-2"><span className="label text-xs">الصورة</span><input name="image" type="file" accept="image/*" className="input" /></label>
      <label><span className="label text-xs">العنوان</span><input name="title" defaultValue={b?.title} className="input" placeholder="تخفيضات الصيف" /></label>
      <label><span className="label text-xs">نص صغير</span><input name="subtitle" defaultValue={b?.subtitle} className="input" placeholder="لين 30% على العطور" /></label>
      <label><span className="label text-xs">الرابط لما يضغط عليه</span><input name="link" defaultValue={b?.link ?? ""} dir="ltr" className="input" placeholder="/category/perfumes" /></label>
      <label><span className="label text-xs">لون الخلفية</span><input name="bgColor" type="color" defaultValue={b?.bgColor ?? "#F6E7A6"} className="input h-11 p-1" /></label>
      <label><span className="label text-xs">الترتيب</span><input name="sortOrder" type="number" defaultValue={b?.sortOrder ?? 0} className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-2.5 font-bold"><input type="checkbox" name="isActive" defaultChecked={b?.isActive ?? true} className="size-4 accent-[var(--brand)]" />ظاهر</label>
      <div className="sm:col-span-2"><Submit>{b ? "حفظ" : "إضافة"}</Submit></div>
    </ActionForm>
  );
}
