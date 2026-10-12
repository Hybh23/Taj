// تنسيق الأسعار بالدينار الليبي

import { texts } from "@/texts";

type Num = number | string;

export function toNumber(v: Num | null | undefined): number {
  if (v == null || v === "") return 0;
  return typeof v === "number" ? v : Number(v);
}

const fmt = new Intl.NumberFormat("ar-LY-u-nu-latn", { maximumFractionDigits: 2 });

/** 12.5 ← «12.5 د.ل». خليت الأرقام 123 مش ١٢٣ لأنها اللي يستعملها الناس في ليبيا للأسعار */
export function formatLYD(v: Num | null | undefined): string {
  return `${fmt.format(toNumber(v))} ${texts.site.currency}`;
}
