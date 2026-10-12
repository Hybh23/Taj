// السطر اللي في آخر كل صفحة: الحقوق ومين صنع الموقع. الكلام في src/texts.ts (footer.copyright و footer.madeBy)

import { fill, texts } from "@/texts";

export function Copyright({ className = "" }: { className?: string }) {
  return (
    <p dir="ltr" className={`text-center text-xs text-muted ${className}`}>
      {fill(texts.footer.copyright, { year: new Date().getFullYear() })}
      <span className="mx-1.5 opacity-50">·</span>
      {texts.footer.madeBy}
    </p>
  );
}
