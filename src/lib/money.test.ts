// اختبار تنسيق الأسعار (money.ts)

import { describe, expect, it } from "vitest";
import { formatLYD, toNumber } from "./money";

describe("toNumber", () => {
  it("يحول النص اللي يجي من Supabase (numeric يوصل نص) لرقم", () => {
    expect(toNumber("12.50")).toBe(12.5);
    expect(toNumber(7)).toBe(7);
  });

  it("الفاضي والـ null صفر، مش NaN", () => {
    expect(toNumber(null)).toBe(0);
    expect(toNumber(undefined)).toBe(0);
    expect(toNumber("")).toBe(0);
  });
});

describe("formatLYD", () => {
  // شكل الفاصلة نفسه (12,5 ولا 12.5) ما نقفلوهش هني: لغة ar-LY تكتب الكسر بفاصلة والآلاف بنقطة،
  // و«1.250» ممكن تنقرا دينار وربع. لو قررنا شكل ثابت، نبدلوه في money.ts ونزيدوا اختباره هني.

  it("أرقام 123 مش ١٢٣، والعملة بعد الرقم", () => {
    expect(formatLYD(150)).toBe("150 د.ل");
    expect(formatLYD("12.5")).toMatch(/^12[.,]5 د\.ل$/);
    expect(formatLYD(1250)).not.toMatch(/[٠-٩]/);
  });

  it("ما يطلعش أكثر من رقمين بعد الفاصلة", () => {
    expect(formatLYD(9.999)).toBe("10 د.ل");
    expect(formatLYD(9.456)).toMatch(/^9[.,]46 د\.ل$/);
  });

  it("الفاضي صفر، مش NaN", () => {
    expect(formatLYD(null)).toBe("0 د.ل");
  });
});
