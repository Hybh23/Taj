"use client";

// الإعدادات: إشعارات الطلبات، إضافة منتجات من إكسل، بيانات المحل، الدفع الإلكتروني، النسخة الاحتياطية، كلمة السر، وحسابات الإدارة

import { fill, texts } from "@/texts";
import { rpc, supabase } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import type { StoreSettings } from "@/lib/types";
import { ActionForm, Submit, attempt, str } from "../ActionForm";
import { ConfirmButton } from "../ConfirmButton";
import { Badge, PageHeader } from "../AdminUI";
import { useAdmin } from "../AdminGate";
import { PushNotifications } from "../PushNotifications";
import { ProductImport } from "../ProductImport";
import { PaymentSettings } from "../PaymentSettings";
import { callAdminUsers } from "@/lib/admin-users";
import { ErrorBox, Loading } from "../../DataState";

type AdminRow = { userId: string; name: string; role: "owner" | "staff"; isSystem: boolean; isMe: boolean };

const saveSettings = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_save_settings", {
      p: Object.fromEntries(["whatsapp", "phone", "address", "instagram", "facebook"].map((k) => [k, str(form, k)])),
    });
    return texts.admin.settings.saved;
  });

const changePassword = (_: unknown, form: FormData) =>
  attempt(async () => {
    const next = String(form.get("next") ?? "");
    if (next.length < 8) throw new Error(texts.admin.settings.passwordTooShort);
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) {
      console.error("Password change failed", error);
      throw new Error(texts.common.unexpectedError);
    }
    return texts.admin.settings.passwordChanged;
  });

// الحساب يتعمل في Supabase (إيميل وكلمة سر)، وهني نربطوه باسم يدخل بيه
const addAdmin = (_: unknown, form: FormData) =>
  attempt(async () => {
    await rpc("admin_add_admin", { p_email: str(form, "email"), p_name: str(form, "name"), p_role: str(form, "role") });
    return texts.admin.settings.adminAdded;
  });

async function resetPassword(a: AdminRow) {
  const next = window.prompt(fill(texts.admin.settings.resetPrompt, { name: a.name }));
  if (next == null) return;
  try {
    await callAdminUsers({ action: "password", userId: a.userId, password: next });
    alert(texts.admin.settings.passwordReset);
  } catch (e) {
    alert(e instanceof Error ? e.message : String(e));
  }
}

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
  const settings = useRpc<StoreSettings>("get_settings", undefined, { live: true });
  const admins = useRpc<AdminRow[]>(owner ? "admin_list_admins" : null);

  if (settings.error) return <ErrorBox message={settings.error} onRetry={settings.reload} />;
  if (!settings.data) return <Loading />;
  const s = settings.data;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title={texts.admin.settings.title} />

      {/* فوق الكل: أول حاجة خالي يحتاجها من الموبايل */}
      <PushNotifications />
      <ProductImport />

      {owner && (
        <ActionForm action={saveSettings} onSuccess={settings.reload} className="card grid gap-3 p-4 sm:grid-cols-2">
          <h2 className="font-black sm:col-span-2">{texts.admin.settings.store}</h2>
          <label><span className="label text-xs">{texts.admin.settings.whatsapp}</span><input name="whatsapp" defaultValue={s.whatsapp} dir="ltr" className="input" placeholder="218912345678" /></label>
          <label><span className="label text-xs">{texts.admin.settings.phone}</span><input name="phone" defaultValue={s.phone} dir="ltr" className="input" /></label>
          <label className="sm:col-span-2"><span className="label text-xs">{texts.admin.settings.address}</span><input name="address" defaultValue={s.address} className="input" /></label>
          <label><span className="label text-xs">{texts.admin.settings.instagram}</span><input name="instagram" defaultValue={s.instagram} dir="ltr" className="input" /></label>
          <label><span className="label text-xs">{texts.admin.settings.facebook}</span><input name="facebook" defaultValue={s.facebook} dir="ltr" className="input" /></label>
          <div className="sm:col-span-2"><Submit>{texts.common.save}</Submit></div>
        </ActionForm>
      )}

      {owner && <PaymentSettings settings={s} onSaved={settings.reload} />}

      {owner && (
        <section className="card p-4">
          <h2 className="font-black">{texts.admin.settings.backup}</h2>
          <p className="mb-3 text-sm text-muted">{texts.admin.settings.backupHelp}</p>
          <button onClick={() => downloadBackup().catch((e) => alert(e.message))} className="btn-ghost">{texts.admin.settings.backupButton}</button>
        </section>
      )}

      <ActionForm action={changePassword} resetOnSuccess className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-black sm:col-span-2">{texts.admin.settings.changePassword}</h2>
        <label className="sm:col-span-2"><span className="label text-xs">{texts.admin.settings.newPassword}</span><input name="next" type="password" className="input" dir="ltr" required minLength={8} autoComplete="new-password" /></label>
        <div className="sm:col-span-2"><Submit>{texts.admin.settings.change}</Submit></div>
      </ActionForm>

      {owner && (
        <section className="card p-4">
          <h2 className="mb-3 font-black">{texts.admin.settings.admins}</h2>
          <ul className="mb-4 divide-y divide-line text-sm">
            {admins.data?.map((a) => (
              <li key={a.userId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="font-bold" dir="auto">{a.name}</span>
                <Badge tone={a.role === "owner" ? "brand" : "default"}>
                  {a.isSystem ? texts.admin.settings.system : a.role === "owner" ? texts.admin.settings.owner : texts.admin.settings.staff}
                </Badge>
                {/* حساب مدير النظام ما يتلمسش من هني */}
                {!a.isSystem && !a.isMe && (
                  <button onClick={() => resetPassword(a)} className="ms-auto text-xs font-bold text-brand">{texts.admin.settings.resetPassword}</button>
                )}
                {!a.isSystem && !a.isMe && (
                  <ConfirmButton
                    action={async () => {
                      await rpc("admin_remove_admin", { p_user_id: a.userId });
                      admins.reload();
                    }}
                    message={fill(texts.admin.settings.removeConfirm, { name: a.name })}
                    className="text-xs font-bold text-danger"
                  >
                    {texts.common.delete}
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={addAdmin} onSuccess={admins.reload} resetOnSuccess className="grid gap-3 rounded-xl bg-surface p-3 sm:grid-cols-2">
            <label><span className="label text-xs">{texts.admin.settings.name}</span><input name="name" dir="auto" className="input" maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" required /></label>
            <label><span className="label text-xs">{texts.admin.settings.email}</span><input name="email" type="email" dir="ltr" className="input" autoComplete="off" required /></label>
            <label className="sm:col-span-2">
              <span className="label text-xs">{texts.admin.settings.role}</span>
              <select name="role" className="input">
                <option value="staff">{texts.admin.settings.roleStaff}</option>
                <option value="owner">{texts.admin.settings.roleOwner}</option>
              </select>
            </label>
            <div className="sm:col-span-2"><Submit>{texts.admin.settings.addAdmin}</Submit></div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
