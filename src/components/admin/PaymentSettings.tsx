"use client";

// كرت «الدفع الإلكتروني (Plutu)» في الإعدادات: نشغّلوا كل طريقة لما تتفعّل في حساب Plutu،
// ونشوفوا إن المفاتيح محطوطة في أسرار Supabase (ما نشوفوهمش هما، بس «موجودين ولا لا»).

import { useEffect, useState } from "react";
import { texts } from "@/texts";
import { rpc } from "@/lib/supabase";
import { callPlutu, ONLINE_METHODS, type OnlineMethod } from "@/lib/payment-methods";
import type { StoreSettings } from "@/lib/types";
import { ActionForm, Submit, attempt } from "./ActionForm";

const T = texts.admin.payments;

export function PaymentSettings({ settings, onSaved }: { settings: StoreSettings; onSaved: () => void }) {
  const [keys, setKeys] = useState<boolean | null | "unknown">(null);

  useEffect(() => {
    callPlutu({ action: "status" }).then(
      (r) => setKeys(Boolean(r.configured)),
      () => setKeys("unknown"),
    );
  }, []);

  const save = (_: unknown, form: FormData) =>
    attempt(async () => {
      await rpc("admin_save_payments", { p: Object.fromEntries(ONLINE_METHODS.map((m) => [m, form.get(m) === "on"])) });
      return T.saved;
    });

  return (
    <ActionForm action={save} onSuccess={onSaved} className="card space-y-3 p-4">
      <h2 className="font-black">{T.title}</h2>
      <p className="text-sm text-muted">{T.help}</p>
      {keys !== null && (
        <p className={`text-sm font-bold ${keys === true ? "text-brand" : "text-danger"}`}>
          {keys === true ? T.keysOk : keys === false ? T.keysMissing : T.keysUnknown}
        </p>
      )}
      <div className="space-y-2">
        {ONLINE_METHODS.map((m: OnlineMethod) => (
          <label key={m} className="flex items-center gap-3 rounded-xl border border-line p-3 has-[:checked]:border-brand">
            <input type="checkbox" name={m} defaultChecked={settings[`pay_${m}`] === "1"} className="size-5 accent-[var(--brand)]" />
            <span className="font-bold">{texts.paymentOptions[m].label}</span>
            <span className="ms-auto text-xs text-muted">{texts.paymentOptions[m].hint}</span>
          </label>
        ))}
      </div>
      <Submit>{texts.common.save}</Submit>
    </ActionForm>
  );
}
