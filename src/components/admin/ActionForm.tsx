"use client";

import { texts } from "@/texts";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";

export type ActionResult = { error?: string; ok?: string; at?: number };
type FormAction = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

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
  onSuccess,
}: {
  action: FormAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
  /** بعد الحفظ (مثلاً نعاودوا نجيبوا البيانات) */
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok) return;
    if (resetOnSuccess) ref.current?.reset();
    onSuccess?.();
    // نبي ننفذ بس لما state تتبدل (كل حفظ ناجح عنده at جديد)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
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

export function Submit({ children, className = "btn-primary", pendingText = texts.common.saving }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const pending = useContext(PendingCtx);
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

/** يلف أي حفظ: لو نجح يرجع «تم الحفظ» (أو الرسالة اللي ترجعها fn)، ولو فشل يرجع رسالة الخطأ */
export async function attempt(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const ok = await fn();
    return { ok: ok || texts.common.saved, at: Date.now() };
  } catch (e) {
    return { error: (e as Error).message || texts.common.unexpectedError };
  }
}

/** قراية خانة نصية من الفورم */
export function str(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}
