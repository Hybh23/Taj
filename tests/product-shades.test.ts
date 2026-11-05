// السعر الواحد والدرجات: نفس الخيارات ترجع كيف ما تحفظت
import { describe, expect, it } from "vitest";
import { fromVariants, toVariants, type VariantRow } from "../src/components/admin/ProductForm";

const v = (name: string, price: string, available = true, id?: string): VariantRow => ({ id, name, price, salePrice: "", saleEndsAt: "", sku: "", barcode: "", available });

describe("درجات المنتج", () => {
  it("السعر اللي يتكرر هو سعر المنتج، والمختلف يقعد للدرجة بروحها", () => {
    const p = fromVariants([v("أحمر", "95", true, "a"), v("بني", "110", true, "b"), v("بينك", "95", false, "c")]);
    expect(p.price).toBe("95");
    expect(p.shades.map((s) => s.price)).toEqual(["", "110", ""]);
    expect(toVariants(p).map((x) => [x.name, x.price, x.available, x.id])).toEqual([
      ["أحمر", "95", true, "a"], ["بني", "110", true, "b"], ["بينك", "95", false, "c"],
    ]);
  });

  it("منتج من غير درجات يقعد خيار واحد من غير اسم", () => {
    const p = fromVariants([v("", "50", true, "x")]);
    expect(p.shades).toEqual([]);
    expect(toVariants({ ...p, price: "60" })).toMatchObject([{ id: "x", name: "", price: "60" }]);
  });

  it("الخانات الفاضية ما تتحسبش، وأول درجة تاخذ مكان الخيار القديم", () => {
    const p = fromVariants([v("", "50", true, "x")]);
    const out = toVariants({ ...p, shades: [{ ...p.single, id: undefined, name: " أحمر " }, { ...p.single, id: undefined, name: "" }] });
    expect(out.map((o) => [o.id, o.name, o.price])).toEqual([["x", "أحمر", "50"]]);
  });
});
