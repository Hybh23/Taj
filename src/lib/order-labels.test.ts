// اختبار إن أسماء الحالات وطرق الدفع مطابقة لقاعدة البيانات (01_tables.sql)
// لو زدنا حالة في القاعدة ونسيناها في texts.ts، لوحة التحكم تعرض خانة فاضية. ولو العكس، الحفظ يترفض.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "./order-labels";
import { PAYMENT_OPTIONS } from "./payment-methods";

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
  it("كل طريقة عندها اسم وشرح", () => {
    for (const o of PAYMENT_OPTIONS) {
      expect(o.label, o.method).toBeTruthy();
      expect(o.hint, o.method).toBeTruthy();
    }
  });

  it("الدفع عند الاستلام مفعّل ديما، باش الزبون يقدر يطلب حتى لو الدفع الإلكتروني واقف", () => {
    expect(PAYMENT_OPTIONS.find((o) => o.method === "cod")?.enabled).toBe(true);
  });

  it("فيه طريقة وحدة مفعّلة على الأقل", () => {
    expect(PAYMENT_OPTIONS.some((o) => o.enabled)).toBe(true);
  });
});
