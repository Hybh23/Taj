"use client";

import { texts } from "@/texts";
import { useTransition } from "react";

/** زر يسألني «متأكد؟» قبل ما ينفذ (نستعمله للحذف) */
export function ConfirmButton({
  action,
  message,
  className = "",
  children,
}: {
  action: () => Promise<void>;
  message: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={`${className} disabled:opacity-50`}
      onClick={() => {
        if (confirm(message)) start(() => action());
      }}
    >
      {pending ? texts.common.working : children}
    </button>
  );
}
