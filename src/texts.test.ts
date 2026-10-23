// اختبار fill: يحط القيم مكان {name} في نصوص texts.ts

import { describe, expect, it } from "vitest";
import { fill, texts } from "./texts";

describe("fill", () => {
  it("يحط القيم في مكانها", () => {
    expect(fill("طلب رقم #{number} بـ{total}", { number: 12, total: "50 د.ل" })).toBe("طلب رقم #12 بـ50 د.ل");
  });

  it("الكلمة اللي ما عطيناهاش قيمة تقعد زي ما هي، باش نلاحظوها", () => {
    expect(fill("{a} و {b}", { a: 1 })).toBe("1 و {b}");
  });

  it("رسالة واتساب الطلب ما فيهاش كلمة ناقصة", () => {
    expect(fill(texts.orderPage.whatsappMessage, { number: 7 })).not.toMatch(/\{\w+\}/);
  });
});
