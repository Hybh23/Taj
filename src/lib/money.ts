import type { Prisma } from "@prisma/client";

type Num = number | Prisma.Decimal | string;

export function toNumber(v: Num | null | undefined): number {
  if (v == null) return 0;
  return typeof v === "number" ? v : Number(v.toString());
}

const fmt = new Intl.NumberFormat("ar-LY-u-nu-latn", { maximumFractionDigits: 2 });

/** 12.5 ← «12.5 د.ل». خليت الأرقام 123 مش ١٢٣ لأنها اللي يستعملها الناس في ليبيا للأسعار */
export function formatLYD(v: Num | null | undefined): string {
  return `${fmt.format(toNumber(v))} د.ل`;
}
