// حالات التحميل والخطأ، نفس الشكل في المتجر ولوحة التحكم

import { texts } from "@/texts";
export function Loading({ className = "h-64" }: { className?: string }) {
  return (
    <div className={`grid place-items-center ${className}`} aria-busy>
      <span className="size-8 animate-spin rounded-full border-[3px] border-line border-t-brand" />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="status" className="mx-auto my-10 max-w-md rounded-2xl border border-line bg-brand-soft p-5 text-center">
      <p className="font-bold text-brand-strong">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost mt-3">
          {texts.common.retry}
        </button>
      )}
    </div>
  );
}

export function NotFound({ text = texts.common.pageNotFound }: { text?: string }) {
  return <p className="py-20 text-center text-lg font-bold text-muted">{text}</p>;
}
