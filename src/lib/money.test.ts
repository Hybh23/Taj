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
  it("أرقام 123 مش ١٢٣، والعملة بعد الرقم", () => {
    expect(formatLYD(150)).toBe("150 د.ل");
    expect(formatLYD(1250)).not.toMatch(/[٠-٩]/);
  });

  it("ما فيش فاصل للآلاف، لأن «1.250» ينقرا دينار وربع", () => {
    expect(formatLYD(1250)).toBe("1250 د.ل");
    expect(formatLYD(1250000)).toBe("1250000 د.ل");
  });

  it("الكسر بنقطة مش فاصلة", () => {
    expect(formatLYD("12.5")).toBe("12.5 د.ل");
    expect(formatLYD("45.50")).toBe("45.5 د.ل");
  });

  it("ما يطلعش أكثر من رقمين بعد النقطة", () => {
    expect(formatLYD(9.999)).toBe("10 د.ل");
    expect(formatLYD(9.456)).toBe("9.46 د.ل");
  });

  it("الفاضي صفر، مش NaN", () => {
    expect(formatLYD(null)).toBe("0 د.ل");
  });
});
