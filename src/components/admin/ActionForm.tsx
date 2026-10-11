"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";

export type ActionResult = { error?: string; ok?: string; at?: number };
type ServerAction = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

const PendingCtx = createContext(false);

/**
 * الفورم اللي نستعمله في كل صفحات لوحة التحكم.
 * يعرضلي رسالة الخطأ أو «تم الحفظ»، ويقفل الزر وهو يحفظ باش ما نضغطش مرتين.
 *
 * ملاحظة لروحي: نبعث بـ onSubmit مش action={...}، لأن React 19 يفضّي الفورم بعد كل إرسال،
 * ولو غلطت في خانة وحدة يمسحلي كل اللي كتبته.
 */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  confirm,
}: {
  action: ServerAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <PendingCtx.Provider value={pending}>{children}</PendingCtx.Provider>
      {state.error && <p className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-sm font-bold text-danger">{state.error}</p>}
      {state.ok && <p key={state.at} className="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-sm font-bold text-brand-strong">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", pendingText = "جاري الحفظ…" }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const pending = useContext(PendingCtx);
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
