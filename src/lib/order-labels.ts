// أسماء حالات الطلب وطرق الدفع بالعربي، زي ما تظهر في الموقع ولوحة التحكم.
// المفاتيح (new, cod...) هي نفسها اللي في قاعدة البيانات.

export type OrderStatus = "new" | "confirmed" | "preparing" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentMethod = "cod" | "sadad" | "edfali" | "local_card";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: "جديد",
  confirmed: "مؤكد",
  preparing: "قيد التجهيز",
  shipped: "مع المندوب",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  returned: "مرجّع",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: "الدفع عند الاستلام",
  sadad: "سداد",
  edfali: "ادفعلي",
  local_card: "بطاقة مصرفية محلية",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "لم يُدفع",
  paid: "مدفوع",
  failed: "فشل",
  refunded: "مسترجع",
};
