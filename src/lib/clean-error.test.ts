import { describe, expect, it } from "vitest";
import { texts } from "@/texts";
import { cleanError } from "./clean-error";

describe("cleanError", () => {
  it("ما يعرضش خطأ الخدمة الخام للزبون", () => {
    const raw =
      "Service for this project is restricted due to the following violations: exceed_cached_egress_quota. " +
      "The project owner must upgrade their plan or remove spend caps to restore service.";
    expect(cleanError(raw)).toBe(texts.common.maintenance);
  });

  it("يحافظ على رسائل الأخطاء المعروفة", () => {
    expect(cleanError("phone_invalid")).toBe(texts.errors.phone_invalid);
    expect(cleanError("not_enough_stock:عطر")).toContain("عطر");
  });
});
