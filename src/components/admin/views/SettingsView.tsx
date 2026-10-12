"use client";

// الإعدادات: بيانات المحل، النسخة الاحتياطية، كلمة السر، وحسابات الإدارة

import { rpc, supabase } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import type { StoreSettings } from "@/lib/types";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { Badge, PageHeader } from "../AdminUI";
import { useAdmin } from "../AdminGate";
import { ErrorBox, Loading } from "../../DataState";

type AdminRow = { userId: string; name: string; role: "owner" | "staff"; email: string; isMe: boolean };

const saveSettings = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_save_settings", {
      p: Object.fromEntries(["whatsapp", "phone", "address", "instagram", "facebook"].map((k) => [k, str(form, k)])),
    });
    return "تم حفظ الإعدادات";
  });

const changePassword = (_: unknown, form: FormData) =>
  attempt(async () => {
    const next = String(form.get("next") ?? "");
    if (next.length < 8) throw new Error("كلمة السر الجديدة لازم 8 حروف على الأقل");
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) throw new Error(error.message);
    return "تم تغيير كلمة السر";
  });

const addAdmin = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_add_admin", { p_email: str(form, "email"), p_name: str(form, "name"), p_role: str(form, "role") });
    return "تمت إضافة الحساب";
  });

async function downloadBackup() {
  const data = await rpc<unknown>("admin_backup");
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `taj-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function SettingsView() {
  const owner = useAdmin().role === "owner";
  const settings = useRpc<StoreSettings>("get_settings");
  const admins = useRpc<AdminRow[]>(owner ? "admin_list_admins" : null);

  if (settings.error) return <ErrorBox message={settings.error} onRetry={settings.reload} />;
  if (!settings.data) return <Loading />;
  const s = settings.data;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="الإعدادات" />

      {owner && (
        <ActionForm action={saveSettings} onSuccess={settings.reload} className="card grid gap-3 p-4 sm:grid-cols-2">
          <h2 className="font-black sm:col-span-2">بيانات المحل</h2>
          <label><span className="label text-xs">رقم واتساب (يظهر للزبون)</span><input name="whatsapp" defaultValue={s.whatsapp} dir="ltr" className="input" placeholder="218912345678" /></label>
          <label><span className="label text-xs">رقم الهاتف</span><input name="phone" defaultValue={s.phone} dir="ltr" className="input" /></label>
          <label className="sm:col-span-2"><span className="label text-xs">العنوان</span><input name="address" defaultValue={s.address} className="input" /></label>
          <label><span className="label text-xs">رابط إنستغرام</span><input name="instagram" defaultValue={s.instagram} dir="ltr" className="input" /></label>
          <label><span className="label text-xs">رابط فيسبوك</span><input name="facebook" defaultValue={s.facebook} dir="ltr" className="input" /></label>
          <div className="sm:col-span-2"><Submit>حفظ</Submit></div>
        </ActionForm>
      )}

      {owner && (
        <section className="card p-4">
          <h2 className="font-black">نسخة احتياطية</h2>
          <p className="mb-3 text-sm text-muted">ملف فيه كل المنتجات والأقسام والطلبات والمدن والإعدادات. خزّنه في مكان آمن (Google Drive مثلاً). الصور ما تدخلش في الملف.</p>
          <button onClick={() => downloadBackup().catch((e) => alert(e.message))} className="btn-ghost">تحميل نسخة احتياطية</button>
        </section>
      )}

      <ActionForm action={changePassword} resetOnSuccess className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-black sm:col-span-2">تغيير كلمة السر</h2>
        <label className="sm:col-span-2"><span className="label text-xs">الجديدة</span><input name="next" type="password" className="input" dir="ltr" required minLength={8} autoComplete="new-password" /></label>
        <div className="sm:col-span-2"><Submit>تغيير</Submit></div>
      </ActionForm>

      {owner && (
        <section className="card p-4">
          <h2 className="mb-3 font-black">حسابات الإدارة</h2>
          <ul className="mb-4 divide-y divide-line text-sm">
            {admins.data?.map((a) => (
              <li key={a.userId} className="flex items-center gap-3 py-2.5">
                <span className="font-bold">{a.name}</span>
                <span dir="ltr" className="text-muted">{a.email}</span>
                <Badge tone={a.role === "owner" ? "brand" : "default"}>{a.role === "owner" ? "مدير" : "موظف"}</Badge>
                {!a.isMe && (
                  <ConfirmButton
                    action={async () => {
                      await rpc("admin_remove_admin", { p_user_id: a.userId });
                      admins.reload();
                    }}
                    message={`حذف حساب ${a.name}؟`}
                    className="ms-auto text-xs font-bold text-danger"
                  >
                    حذف
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
          <p className="mb-2 text-xs text-muted">أول حاجة تعمل الحساب في Supabase ← Authentication ← Users ← Add user، وبعدها تزيده هني بنفس الإيميل.</p>
          <ActionForm action={addAdmin} onSuccess={admins.reload} resetOnSuccess className="grid gap-3 rounded-xl bg-surface p-3 sm:grid-cols-2">
            <label><span className="label text-xs">الاسم</span><input name="name" className="input" required /></label>
            <label><span className="label text-xs">البريد</span><input name="email" type="email" dir="ltr" className="input" required /></label>
            <label className="sm:col-span-2">
              <span className="label text-xs">الصلاحية</span>
              <select name="role" className="input">
                <option value="staff">موظف (طلبات ومنتجات)</option>
                <option value="owner">مدير (كل شي)</option>
              </select>
            </label>
            <div className="sm:col-span-2"><Submit>إضافة حساب</Submit></div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
