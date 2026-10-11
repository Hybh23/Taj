import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { getSettings } from "@/lib/store-settings";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Badge, PageHeader } from "@/components/admin/AdminUI";
import { addAdmin, changePassword, removeAdmin, saveSettings } from "../../actions/settings-actions";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const me = await requireAdmin();
  const owner = me.role === "OWNER";
  const [settings, admins] = await Promise.all([getSettings(), owner ? db.adminUser.findMany({ orderBy: { createdAt: "asc" } }) : []]);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="الإعدادات" />

      {owner && (
        <ActionForm action={saveSettings} className="card grid gap-3 p-4 sm:grid-cols-2">
          <h2 className="font-black sm:col-span-2">بيانات المحل</h2>
          <label><span className="label text-xs">رقم واتساب (يظهر للزبون)</span><input name="whatsapp" defaultValue={settings.whatsapp} dir="ltr" className="input" placeholder="218912345678" /></label>
          <label><span className="label text-xs">رقم الهاتف</span><input name="phone" defaultValue={settings.phone} dir="ltr" className="input" /></label>
          <label className="sm:col-span-2"><span className="label text-xs">العنوان</span><input name="address" defaultValue={settings.address} className="input" /></label>
          <label><span className="label text-xs">رابط إنستغرام</span><input name="instagram" defaultValue={settings.instagram} dir="ltr" className="input" /></label>
          <label><span className="label text-xs">رابط فيسبوك</span><input name="facebook" defaultValue={settings.facebook} dir="ltr" className="input" /></label>
          <div className="sm:col-span-2"><Submit>حفظ</Submit></div>
        </ActionForm>
      )}

      {owner && (
        <section className="card p-4">
          <h2 className="font-black">نسخة احتياطية</h2>
          <p className="mb-3 text-sm text-muted">ملف فيه كل المنتجات والأقسام والطلبات والمدن والإعدادات. خزّنه في مكان آمن (Google Drive مثلاً). الصور ما تدخلش في الملف.</p>
          <a href="/admin/backup" className="btn-ghost">تحميل نسخة احتياطية</a>
        </section>
      )}

      <ActionForm action={changePassword} resetOnSuccess className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-black sm:col-span-2">تغيير كلمة السر</h2>
        <label><span className="label text-xs">الحالية</span><input name="current" type="password" className="input" dir="ltr" required autoComplete="current-password" /></label>
        <label><span className="label text-xs">الجديدة</span><input name="next" type="password" className="input" dir="ltr" required minLength={8} autoComplete="new-password" /></label>
        <div className="sm:col-span-2"><Submit>تغيير</Submit></div>
      </ActionForm>

      {owner && (
        <section className="card p-4">
          <h2 className="mb-3 font-black">حسابات الإدارة</h2>
          <ul className="mb-4 divide-y divide-line text-sm">
            {admins.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <span className="font-bold">{a.name}</span>
                <span dir="ltr" className="text-muted">{a.email}</span>
                <Badge tone={a.role === "OWNER" ? "brand" : "default"}>{a.role === "OWNER" ? "مدير" : "موظف"}</Badge>
                {a.id !== me.sub && (
                  <ConfirmButton action={removeAdmin.bind(null, a.id)} message={`حذف حساب ${a.name}؟`} className="ms-auto text-xs font-bold text-danger">حذف</ConfirmButton>
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={addAdmin} resetOnSuccess className="grid gap-3 rounded-xl bg-surface p-3 sm:grid-cols-2">
            <label><span className="label text-xs">الاسم</span><input name="name" className="input" required /></label>
            <label><span className="label text-xs">البريد</span><input name="email" type="email" dir="ltr" className="input" required /></label>
            <label><span className="label text-xs">كلمة السر</span><input name="password" type="password" dir="ltr" className="input" required minLength={8} /></label>
            <label>
              <span className="label text-xs">الصلاحية</span>
              <select name="role" className="input">
                <option value="STAFF">موظف (طلبات ومنتجات)</option>
                <option value="OWNER">مدير (كل شي)</option>
              </select>
            </label>
            <div className="sm:col-span-2"><Submit>إضافة حساب</Submit></div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
