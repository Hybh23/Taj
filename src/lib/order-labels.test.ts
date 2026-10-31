// اختبار إن أسماء الحالات وطرق الدفع مطابقة لقاعدة البيانات (01_tables.sql)
// لو زدنا حالة في القاعدة ونسيناها في texts.ts، لوحة التحكم تعرض خانة فاضية. ولو العكس، الحفظ يترفض.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "./order-labels";
import { paymentOptions } from "./payment-methods";

const tables = readFileSync(new URL("../../supabase/01_tables.sql", import.meta.url), "utf8");

/**
 * القيم المسموحة من check (col in ('a', 'b')).
 * عمود status موجود في أكثر من جدول (المنتجات والطلبات)، فنختاروا الـ check اللي فيه قيمة نعرفوها.
 */
function allowed(column: string, known: string): string[] {
  const checks = [...tables.matchAll(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\)`, "g"))];
  const m = checks.find((c) => c[1].includes(`'${known}'`));
  if (!m) throw new Error(`ما لقيتش check على ${column} فيه '${known}' في 01_tables.sql`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
}

describe("مطابقة قاعدة البيانات", () => {
  it("حالات الطلب", () => {
    expect(Object.keys(ORDER_STATUS_LABEL).sort()).toEqual(allowed("status", "delivered"));
  });

  it("طرق الدفع", () => {
    expect(Object.keys(PAYMENT_LABEL).sort()).toEqual(allowed("payment_method", "cod"));
  });

  it("حالات الدفع", () => {
    expect(Object.keys(PAYMENT_STATUS_LABEL).sort()).toEqual(allowed("payment_status", "paid"));
  });
});

describe("طرق الدفع اللي تظهر للزبون", () => {
  const all = paymentOptions({ pay_sadad: "1", pay_edfali: "1", pay_local_card: "1" });

  it("كل طريقة عندها اسم وشرح", () => {
    for (const o of all) {
      expect(o.label, o.method).toBeTruthy();
      expect(o.hint, o.method).toBeTruthy();
    }
    expect(all.map((o) => o.method)).toEqual(["cod", "sadad", "edfali", "local_card"]);
  });

  it("الدفع عند الاستلام ديما موجود، حتى لو الدفع الإلكتروني واقف", () => {
    expect(paymentOptions({}).map((o) => o.method)).toEqual(["cod"]);
  });

  it("تبان بس الطرق اللي خالي شغّلها من الإعدادات", () => {
    expect(paymentOptions({ pay_sadad: "1", pay_edfali: "", pay_local_card: "0" }).map((o) => o.method)).toEqual(["cod", "sadad"]);
  });
});
