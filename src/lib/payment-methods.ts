import { texts } from "@/texts";
import type { PaymentMethod } from "./order-labels";

// طرق الدفع اللي تظهر للزبون في صفحة إتمام الطلب. الكلام في src/texts.ts (paymentOptions).
// سداد وادفعلي والبطاقات المحلية نفعّلهم (enabled: true) لما يتفتح حساب Plutu،
// ونزيدوا ليهم Supabase Edge Function تخبي مفاتيح Plutu.
const ENABLED: Record<PaymentMethod, boolean> = { cod: true, sadad: false, edfali: false, local_card: false };

export const PAYMENT_OPTIONS = (Object.keys(ENABLED) as PaymentMethod[]).map((method) => ({
  method,
  ...texts.paymentOptions[method],
  enabled: ENABLED[method],
}));
