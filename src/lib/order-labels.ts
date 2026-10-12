// أسماء حالات الطلب وطرق الدفع. الكلام نفسه في src/texts.ts.
// المفاتيح (new, cod...) هي نفسها اللي في قاعدة البيانات.

import { texts } from "@/texts";

export type OrderStatus = keyof typeof texts.orderStatus;
export type PaymentMethod = keyof typeof texts.paymentMethod;
export type PaymentStatus = keyof typeof texts.paymentStatus;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = texts.orderStatus;
export const PAYMENT_LABEL: Record<PaymentMethod, string> = texts.paymentMethod;
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = texts.paymentStatus;
