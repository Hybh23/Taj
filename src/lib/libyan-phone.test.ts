// اختبار أرقام الموبايل الليبية (libyan-phone.ts). الرقم هذا يوصل للمحل في كل طلب، فلو تخربط الطلب يضيع.

import { describe, expect, it } from "vitest";
import { displayPhone, normalizeLibyanPhone, waLink } from "./libyan-phone";

describe("normalizeLibyanPhone", () => {
  it("كل الصيغ اللي يكتبها الزبون توصل لنفس الرقم", () => {
    for (const raw of ["0912345678", "912345678", "+218912345678", "00218912345678", "091 234 5678", "091-234-5678"]) {
      expect(normalizeLibyanPhone(raw), raw).toBe("218912345678");
    }
  });

  it("أرقام عربية (٠٩١...) ما تتقبلش توا", () => {
    // لو زبون كتب بأرقام عربية يطلعله خطأ. لو نبوا نقبلوها، نحولوها في normalizeLibyanPhone ونبدلوا الاختبار هذا.
    expect(normalizeLibyanPhone("٠٩١٢٣٤٥٦٧٨")).toBeNull();
  });

  it("الرقم الناقص ولا الزايد ولا الأرضي يرجع null", () => {
    expect(normalizeLibyanPhone("09123456")).toBeNull();
    expect(normalizeLibyanPhone("091234567890")).toBeNull();
    expect(normalizeLibyanPhone("0213334444")).toBeNull();
    expect(normalizeLibyanPhone("")).toBeNull();
  });

  it("رقم من دولة ثانية ما يتقبلش", () => {
    expect(normalizeLibyanPhone("+201012345678")).toBeNull();
  });
});

describe("displayPhone", () => {
  it("يرجع الرقم بالصيغة اللي يعرفها الناس 09...", () => {
    expect(displayPhone("218912345678")).toBe("0912345678");
  });
});

describe("waLink", () => {
  it("رابط واتساب بالأرقام بس، والرسالة مشفرة صح", () => {
    expect(waLink("+218 91 234 5678")).toBe("https://wa.me/218912345678");
    expect(waLink("218912345678", "طلب رقم #12 & شكراً")).toBe(
      `https://wa.me/218912345678?text=${encodeURIComponent("طلب رقم #12 & شكراً")}`,
    );
  });
});
