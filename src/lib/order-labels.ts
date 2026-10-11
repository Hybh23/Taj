// أسماء حالات الطلب وطرق الدفع بالعربي، زي ما تظهر في الموقع ولوحة التحكم.

import type { OrderStatus, PaymentMethod } from "@prisma/client";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "جديد",
  CONFIRMED: "مؤكد",
  PREPARING: "قيد التجهيز",
  SHIPPED: "مع المندوب",
  DELIVERED: "تم التسليم",
  CANCELLED: "ملغي",
  RETURNED: "مرجّع",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "الدفع عند الاستلام",
  SADAD: "سداد",
  EDFALI: "ادفعلي",
  LOCAL_CARD: "بطاقة مصرفية محلية",
};
