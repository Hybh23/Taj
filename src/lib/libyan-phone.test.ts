// اختبار أرقام الموبايل الليبية (libyan-phone.ts). الرقم هذا يوصل للمحل في كل طلب، فلو تخربط الطلب يضيع.

import { readFileSync } from "node:fs";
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

  it("091 لين 094 بس: 095 والباقي ما يتقبلوش", () => {
    for (const prefix of ["091", "092", "093", "094"]) expect(normalizeLibyanPhone(`${prefix}2345678`), prefix).not.toBeNull();
    for (const prefix of ["095", "096", "090", "099"]) expect(normalizeLibyanPhone(`${prefix}2345678`), prefix).toBeNull();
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

describe("نفس القاعدة في السيرفر", () => {
  it("normalize_ly_phone في 02_functions.sql تقبل نفس البدايات (091 لين 094)", () => {
    // لو تبدلت جهة وحدة، الموقع يقبل رقم والسيرفر يرفض الطلب، ولا العكس
    const sql = readFileSync(new URL("../../supabase/02_functions.sql", import.meta.url), "utf8");
    const fn = sql.slice(sql.indexOf("function normalize_ly_phone"));
    expect(fn).toContain("'^9[1-4][0-9]{7}$'");
  });
});
