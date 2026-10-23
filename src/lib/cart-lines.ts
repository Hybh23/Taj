// حساب السلة: زيادة منتج، تغيير الكمية، والمجموع. يستعملهم CartProvider.tsx.
// خليتهم دوال عادية بعيد عن React باش نختبروهم بروحهم (cart-lines.test.ts).

export type CartLine = {
  variantId: string;
  quantity: number;
  // هذي نسخة للعرض بس. السعر اللي ينحسب فعلاً ناخذه من قاعدة البيانات وقت الطلب.
  productName: string;
  variantName: string;
  slug: string;
  image: string | null;
  price: number;
};

// أكثر كمية من نفس المنتج في الطلب الواحد. لو تبدلت، نبدلوها هني بس.
export const MAX_QTY = 20;

/** يزيد منتج للسلة. لو موجود نزيدوا على كميته، وما نعدوش MAX_QTY */
export function addLine(lines: CartLine[], line: Omit<CartLine, "quantity">, qty = 1): CartLine[] {
  const found = lines.find((l) => l.variantId === line.variantId);
  if (found) {
    return lines.map((l) =>
      l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(MAX_QTY, l.quantity + qty) } : l,
    );
  }
  return [...lines, { ...line, quantity: Math.min(MAX_QTY, qty) }];
}

/** يبدل كمية منتج. صفر أو أقل يعني نشيلوه من السلة */
export function setLineQty(lines: CartLine[], variantId: string, qty: number): CartLine[] {
  if (qty <= 0) return lines.filter((l) => l.variantId !== variantId);
  return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, qty) } : l));
}

/** عدد القطع والمجموع (للعرض بس، السعر الحقيقي من السيرفر) */
export function cartTotals(lines: CartLine[]) {
  return {
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + l.quantity * l.price, 0),
  };
}

/** يقرا السلة المحفوظة. أي حاجة مش سلة (نص خربان، كائن، سطر من غير variantId) نتجاهلوها */
export function parseCart(raw: string | null): CartLine[] {
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.variantId === "string") : [];
  } catch {
    return [];
  }
}
