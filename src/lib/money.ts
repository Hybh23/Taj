// تنسيق الأسعار بالدينار الليبي

import { texts } from "@/texts";

type Num = number | string;

export function toNumber(v: Num | null | undefined): number {
  if (v == null || v === "") return 0;
  return typeof v === "number" ? v : Number(v);
}

// أرقام 123 مش ١٢٣، وما فيش فاصل للآلاف: «1.250» ينقرا دينار وربع (الدينار 1000 درهم).
// en-US باش الكسر ديما بنقطة، لأن ar-LY يكتبه بفاصلة (12,5). نفس الشكل في formatPrice في worker/meta.js.
const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, useGrouping: false });

/** 1250 ← «1250 د.ل»، و12.5 ← «12.5 د.ل» */
export function formatLYD(v: Num | null | undefined): string {
  return `${fmt.format(toNumber(v))} ${texts.site.currency}`;
}
