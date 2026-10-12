import type { PaymentMethod } from "./order-labels";

// طرق الدفع اللي تظهر للزبون في صفحة إتمام الطلب.
// سداد وادفعلي والبطاقات المحلية نفعّلهم (enabled: true) لما يتفتح حساب Plutu،
// ونزيدوا ليهم Supabase Edge Function تخبي مفاتيح Plutu.
export const PAYMENT_OPTIONS: { method: PaymentMethod; label: string; hint: string; enabled: boolean }[] = [
  { method: "cod", label: "الدفع عند الاستلام", hint: "كاش للمندوب لما يوصلك الطلب", enabled: true },
  { method: "sadad", label: "سداد", hint: "قريباً", enabled: false },
  { method: "edfali", label: "ادفعلي", hint: "قريباً", enabled: false },
  { method: "local_card", label: "بطاقة مصرفية محلية", hint: "قريباً", enabled: false },
];
