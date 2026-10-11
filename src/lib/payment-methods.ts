import type { PaymentMethod } from "@prisma/client";

// طرق الدفع اللي تظهر للزبون في صفحة إتمام الطلب.
// سداد وادفعلي والبطاقات المحلية نفعّلهم (enabled: true) لما يتفتح حساب Plutu.
export const PAYMENT_OPTIONS: { method: PaymentMethod; label: string; hint: string; enabled: boolean }[] = [
  { method: "CASH_ON_DELIVERY", label: "الدفع عند الاستلام", hint: "كاش للمندوب لما يوصلك الطلب", enabled: true },
  { method: "SADAD", label: "سداد", hint: "قريباً", enabled: false },
  { method: "EDFALI", label: "ادفعلي", hint: "قريباً", enabled: false },
  { method: "LOCAL_CARD", label: "بطاقة مصرفية محلية", hint: "قريباً", enabled: false },
];

export const ENABLED_METHODS = PAYMENT_OPTIONS.filter((p) => p.enabled).map((p) => p.method);
