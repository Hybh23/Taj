// اختبار روابط الصفحات (links.ts). الـ slug ممكن يكون عربي أو فيه رموز، فلازم يتشفر.

import { describe, expect, it } from "vitest";
import { adminOrderHref, categoryHref, orderHref, productHref } from "./links";

describe("الروابط", () => {
  it("slug عربي يتشفر ويرجع زي ما هو", () => {
    const href = productHref("عطر-ورد");
    expect(href.startsWith("/product/?slug=")).toBe(true);
    expect(new URL(href, "https://x.ly").searchParams.get("slug")).toBe("عطر-ورد");
  });

  it("رمز & في الـ slug ما يكسرش الرابط", () => {
    const href = categoryHref("a&b=c");
    expect(new URL(href, "https://x.ly").searchParams.get("slug")).toBe("a&b=c");
  });

  it("رابط الطلب ورابط الإدارة", () => {
    expect(orderHref("tok123")).toBe("/order/?token=tok123");
    expect(adminOrderHref("id-1")).toBe("/admin/orders/view/?id=id-1");
  });
});
