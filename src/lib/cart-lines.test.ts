// اختبار حساب السلة (cart-lines.ts)

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addLine, cartTotals, MAX_QTY, parseCart, setLineQty, type CartLine } from "./cart-lines";

const rose = { variantId: "v1", productName: "عطر ورد", variantName: "50 مل", slug: "rose", image: null, price: 45 };
const oud = { variantId: "v2", productName: "عود", variantName: "100 مل", slug: "oud", image: null, price: 120.5 };

describe("addLine", () => {
  it("منتج جديد يدخل بالكمية المطلوبة", () => {
    expect(addLine([], rose, 2)).toEqual([{ ...rose, quantity: 2 }]);
  });

  it("نفس المنتج مرة ثانية يزيد على الكمية، ما يتكررش", () => {
    const lines = addLine(addLine([], rose), rose, 3);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(4);
  });

  it("ما يعديش الحد، حتى لو زاد مرتين", () => {
    const lines = addLine(addLine([], rose, MAX_QTY - 1), rose, 5);
    expect(lines[0].quantity).toBe(MAX_QTY);
  });

  it("السعر والاسم يتحدثوا لآخر نسخة (لو السعر تبدل من آخر مرة)", () => {
    const lines = addLine(addLine([], rose), { ...rose, price: 50 });
    expect(lines[0].price).toBe(50);
  });

  it("ما يبدلش المصفوفة الأصلية (React يعتمد على هذا)", () => {
    const before: CartLine[] = [{ ...rose, quantity: 1 }];
    addLine(before, rose);
    expect(before[0].quantity).toBe(1);
  });
});

describe("setLineQty", () => {
  const lines: CartLine[] = [
    { ...rose, quantity: 2 },
    { ...oud, quantity: 1 },
  ];

  it("يبدل كمية منتج واحد بس", () => {
    expect(setLineQty(lines, "v1", 5).map((l) => l.quantity)).toEqual([5, 1]);
  });

  it("صفر ولا سالب يشيل المنتج", () => {
    expect(setLineQty(lines, "v1", 0).map((l) => l.variantId)).toEqual(["v2"]);
    expect(setLineQty(lines, "v2", -3).map((l) => l.variantId)).toEqual(["v1"]);
  });

  it("ما يعديش الحد", () => {
    expect(setLineQty(lines, "v1", 999)[0].quantity).toBe(MAX_QTY);
  });
});

describe("cartTotals", () => {
  it("العدد والمجموع", () => {
    expect(cartTotals([{ ...rose, quantity: 2 }, { ...oud, quantity: 1 }])).toEqual({ count: 3, subtotal: 210.5 });
  });

  it("السلة الفاضية صفر", () => {
    expect(cartTotals([])).toEqual({ count: 0, subtotal: 0 });
  });
});

describe("parseCart", () => {
  it("السلة المحفوظة ترجع زي ما هي", () => {
    const saved = [{ ...rose, quantity: 2 }];
    expect(parseCart(JSON.stringify(saved))).toEqual(saved);
  });

  it("أي حاجة خربانة ترجع سلة فاضية بدل ما الصفحة تطيح", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("{not json")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
    expect(parseCart('[null, 5, {"quantity":1}]')).toEqual([]);
  });
});

describe("الحد نفسه في السلة وفي قاعدة البيانات", () => {
  it("MAX_QTY = الحد اللي ترفضه دالة الطلب في 02_functions.sql", () => {
    // لو تبدل واحد من غير الثاني، الزبون يحط في سلته كمية والطلب يترفض وقت التأكيد
    const sql = readFileSync(new URL("../../supabase/02_functions.sql", import.meta.url), "utf8");
    const match = sql.match(/v_line\.qty > (\d+) then raise exception 'quantity_invalid'/);
    expect(match, "ما لقيتش فحص الكمية في 02_functions.sql").not.toBeNull();
    expect(Number(match![1])).toBe(MAX_QTY);
  });
});
