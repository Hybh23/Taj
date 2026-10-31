// اختبار قراءة ملف المنتجات: التجميع والأخطاء، وإن القالب اللي نولّدوه ينقرا صح.

import { describe, expect, it } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";
import { categoryLabels, knownCategory, parseNumber, parseRows, parseYesNo, TEMPLATE_HEADERS, type Cell } from "./product-import";

const H = TEMPLATE_HEADERS;
const row = (o: Partial<Record<(typeof H)[number], Cell>>) => H.map((h) => o[h] ?? null);

describe("الأرقام ونعم/لا", () => {
  it("يفهم كذا شكل للسعر", () => {
    expect(parseNumber(150)).toBe(150);
    expect(parseNumber("150,5")).toBe(150.5);
    expect(parseNumber("١٢٠")).toBe(120);
    expect(parseNumber("99 د.ل")).toBe(99);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("غالي")).toBeNaN();
  });
  it("نعم ولا", () => {
    expect(parseYesNo("نعم")).toBe(true);
    expect(parseYesNo("لا")).toBe(false);
    expect(parseYesNo(true)).toBe(true);
    expect(parseYesNo("")).toBeNull();
  });
});

describe("parseRows", () => {
  it("السطور بنفس الاسم تولّي منتج واحد بأكثر من خيار", () => {
    const r = parseRows(
      [
        H,
        row({ "الاسم": "عطر ألف", "القسم": "عطور / عطور نسائية", "الخيار": "50 مل", "السعر": 120, "الوصف": "زهري", "مميز": "نعم", "الصور": "https://a.com/1.jpg, https://a.com/2.jpg" }),
        row({ "الاسم": "عطر ألف", "الخيار": "100 مل", "السعر": "180", "سعر التخفيض": 150, "متوفر": "لا" }),
        [],
        row({ "الاسم": "عطر باء", "القسم": "عطور", "السعر": 90 }),
      ],
      { requireCategory: true },
    );
    expect(r.errors).toEqual([]);
    expect(r.rowCount).toBe(3);
    expect(r.products).toHaveLength(2);
    const [a, b] = r.products;
    expect(a).toMatchObject({ row: 2, name: "عطر ألف", category: "عطور / عطور نسائية", description: "زهري", featured: true });
    expect(a.images).toEqual(["https://a.com/1.jpg", "https://a.com/2.jpg"]);
    expect(a.variants).toEqual([
      { name: "50 مل", price: 120, salePrice: null, isAvailable: null, barcode: "" },
      { name: "100 مل", price: 180, salePrice: 150, isAvailable: false, barcode: "" },
    ]);
    expect(b.variants).toHaveLength(1);
  });

  it("كل غلطة برقم سطرها، والسطر الغلط ما يتزادش", () => {
    const r = parseRows(
      [
        H,
        row({ "الاسم": "ع", "القسم": "عطور", "السعر": 10 }),
        row({ "الاسم": "عطر جيم", "القسم": "عطور", "السعر": "بلاش" }),
        row({ "الاسم": "عطر دال", "القسم": "عطور", "السعر": 50, "سعر التخفيض": 60 }),
        row({ "الاسم": "عطر هاء", "السعر": 50 }),
        row({ "الاسم": "عطر واو", "القسم": "عطور", "السعر": 50 }),
        row({ "الاسم": "عطر واو", "القسم": "عطور", "السعر": 55 }),
      ],
      { requireCategory: true },
    );
    expect(r.errors.map((e) => e.row).sort()).toEqual([2, 3, 4, 5, 7]);
    expect(r.products.map((p) => p.name)).toEqual(["عطر واو"]);
  });

  it("ملف من غير عمود السعر يتوقف من أوله", () => {
    const r = parseRows([["الاسم", "القسم"], ["عطر", "عطور"]], { requireCategory: true });
    expect(r.products).toEqual([]);
    expect(r.errors[0].row).toBe(1);
  });

  it("في وضع التحديث القسم مش لازم", () => {
    const r = parseRows([["الاسم", "السعر"], ["عطر قديم", 99]], { requireCategory: false });
    expect(r.errors).toEqual([]);
    expect(r.products[0].category).toBe("");
  });
});

describe("الأقسام", () => {
  const cats = [
    { id: "1", name: "العناية بالوجه", children: [{ id: "2", name: "مرطب" }] },
    { id: "3", name: "العناية بالجسم", children: [{ id: "4", name: "مرطب" }] },
    { id: "5", name: "عطور", children: [{ id: "6", name: "عطور نسائية" }] },
  ];
  it("الأب / الابن، والاسم لو مش مكرر، والـ slug", () => {
    expect(categoryLabels(cats)).toContain("العناية بالوجه / مرطب");
    expect(knownCategory("العناية بالوجه / مرطب", cats)).toBe(true);
    expect(knownCategory("العناية بالوجه/مرطب", cats)).toBe(true);
    expect(knownCategory("عطور نسائية", cats)).toBe(true);
    expect(knownCategory("مرطب", cats)).toBe(false);
    expect(knownCategory("قسم غلط", cats)).toBe(false);
    expect(knownCategory("women-perfumes", cats)).toBe(true);
  });
});

describe("القالب", () => {
  it("اللي نكتبوه في إكسل يرجع ينقرا بنفس الأعمدة", async () => {
    const buffer = await writeXlsxFile([H.map((h) => ({ value: h })), ["عطر ألف", "عطور", "50 مل", 120, null, "نعم", null, null, null, null]], {
      rightToLeft: true,
    }).toBuffer();
    const [sheet] = await readXlsxFile(buffer);
    const r = parseRows(sheet.data as Cell[][], { requireCategory: true });
    expect(r.errors).toEqual([]);
    expect(r.products[0]).toMatchObject({ name: "عطر ألف", category: "عطور", variants: [{ name: "50 مل", price: 120, isAvailable: true }] });
  });
});
