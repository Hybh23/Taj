// قراءة ملف المنتجات (إكسل) وتجميعه قبل ما نبعتوه لـ admin_import_products.
// هني منطق بس (من غير React ولا Supabase) باش نختبروه في product-import.test.ts.
//
// كل سطر في الملف = خيار واحد (حجم ولا لون). السطور اللي ليها نفس الاسم = منتج واحد بأكثر من خيار.

import { texts } from "@/texts";

const T = texts.admin.import;

export type Cell = string | number | boolean | Date | null | undefined;

export type ImportVariant = { name: string; price: number; salePrice: number | null; isAvailable: boolean | null; barcode: string };
export type ImportProduct = {
  row: number;
  name: string;
  category: string;
  description: string;
  featured: boolean | null;
  images: string[];
  variants: ImportVariant[];
};
export type RowError = { row: number; message: string };
export type ParseResult = { products: ImportProduct[]; errors: RowError[]; rowCount: number };

// أسماء الأعمدة: نقبلوا أكثر من كلمة لنفس العمود، لأن الناس تكتب بطرق مختلفة
export const COLUMNS = {
  name: ["الاسم", "اسم المنتج", "المنتج"],
  category: ["القسم"],
  variant: ["الخيار", "الحجم", "اللون"],
  price: ["السعر"],
  salePrice: ["سعر التخفيض", "سعر العرض", "السعر بعد التخفيض"],
  available: ["متوفر", "التوفر"],
  description: ["الوصف"],
  images: ["الصور", "روابط الصور", "رابط الصورة", "الصورة"],
  featured: ["مميز"],
  barcode: ["الباركود", "باركود"],
} as const;
type Key = keyof typeof COLUMNS;

// عناوين ملف القالب بالترتيب (أول كلمة من كل عمود)
export const TEMPLATE_HEADERS = (Object.keys(COLUMNS) as Key[]).map((k) => COLUMNS[k][0]);

const clean = (s: string) => s.replace(/[*:‏‎]/g, "").replace(/\s+/g, " ").trim();

function text(c: Cell): string {
  if (c == null) return "";
  if (c instanceof Date) return c.toISOString().slice(0, 10);
  return String(c).trim();
}

/** 150 ولا "150" ولا "150,5" ولا "150 د.ل" ← رقم. فاضي ← null. غلط ← NaN */
export function parseNumber(c: Cell): number | null {
  if (typeof c === "number") return c;
  const s = text(c)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/د\.?\s*ل|lyd/gi, "")
    .replace(/٫|,/g, ".")
    .replace(/\s/g, "");
  if (!s) return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/** نعم/لا. فاضي ← null (يعني «خليه كيف ما هو») */
export function parseYesNo(c: Cell): boolean | null {
  if (typeof c === "boolean") return c;
  const s = text(c).toLowerCase();
  if (!s) return null;
  if (["نعم", "اي", "ايه", "إيه", "أيوه", "ايوه", "yes", "y", "true", "1", "✓", "متوفر"].includes(s)) return true;
  if (["لا", "no", "n", "false", "0", "خالص", "مش متوفر"].includes(s)) return false;
  return null;
}

/** يقرا الجدول (أول سطر عناوين) ويرجع المنتجات مجمّعة وأخطاء كل سطر */
export function parseRows(rows: Cell[][], opts: { requireCategory: boolean }): ParseResult {
  const errors: RowError[] = [];
  const header = (rows[0] ?? []).map((c) => clean(text(c)));
  const col = {} as Record<Key, number>;
  for (const k of Object.keys(COLUMNS) as Key[]) {
    col[k] = header.findIndex((h) => (COLUMNS[k] as readonly string[]).includes(h));
  }
  const missing = (["name", "price"] as Key[]).concat(opts.requireCategory ? ["category"] : []).filter((k) => col[k] < 0);
  if (missing.length) {
    return { products: [], rowCount: 0, errors: [{ row: 1, message: T.missingColumns.replace("{cols}", missing.map((k) => COLUMNS[k][0]).join("، ")) }] };
  }

  const byName = new Map<string, ImportProduct>();
  let rowCount = 0;
  rows.slice(1).forEach((r, i) => {
    const row = i + 2; // رقم السطر زي ما يشوفه في إكسل
    const get = (k: Key) => (col[k] >= 0 ? r[col[k]] : null);
    if (r.every((c) => text(c) === "")) return;
    rowCount++;

    const name = text(get("name"));
    if (name.length < 2) return void errors.push({ row, message: T.errName });
    const price = parseNumber(get("price"));
    if (price === null || Number.isNaN(price)) return void errors.push({ row, message: T.errPrice });
    const salePrice = parseNumber(get("salePrice"));
    if (Number.isNaN(salePrice)) return void errors.push({ row, message: T.errSalePrice });
    if (salePrice !== null && salePrice >= price) return void errors.push({ row, message: T.errSaleHigher });

    const key = name.toLowerCase();
    let p = byName.get(key);
    if (!p) {
      p = { row, name, category: "", description: "", featured: null, images: [], variants: [] };
      byName.set(key, p);
    }
    // الخانات المشتركة (القسم، الوصف...) ناخذوها من أول سطر فيه قيمة
    p.category ||= text(get("category"));
    p.description ||= text(get("description"));
    p.featured ??= parseYesNo(get("featured"));
    if (!p.images.length) p.images = text(get("images")).split(/[\s,،]+/).filter((u) => /^https:\/\//.test(u));

    const vName = text(get("variant"));
    if (p.variants.some((v) => v.name.toLowerCase() === vName.toLowerCase())) {
      return void errors.push({ row, message: T.errDuplicateVariant });
    }
    p.variants.push({ name: vName, price, salePrice, isAvailable: parseYesNo(get("available")), barcode: text(get("barcode")) });
  });

  const products = [...byName.values()];
  if (opts.requireCategory) {
    for (const p of products) if (!p.category) errors.push({ row: p.row, message: T.errCategory });
  }
  return { products: products.filter((p) => p.variants.length && (!opts.requireCategory || p.category)), errors, rowCount };
}

/** قائمة الأقسام بالشكل اللي يتكتب في الملف: «الأب» و«الأب / الابن» */
export type CategoryOption = { id: string; name: string; children: { id: string; name: string }[] };
export function categoryLabels(cats: CategoryOption[]): string[] {
  return cats.flatMap((c) => [c.name, ...c.children.map((s) => `${c.name} / ${s.name}`)]);
}

/** نتأكدوا من القسم قبل الإرسال (نفس قاعدة import_find_category في قاعدة البيانات) */
export function knownCategory(value: string, cats: CategoryOption[]): boolean {
  const v = value.trim();
  if (!v) return true;
  // slug بالإنجليزي: قاعدة البيانات تتأكد منه
  if (/^[a-z0-9-]+$/.test(v)) return true;
  if (v.includes("/")) {
    const [parent, ...rest] = v.split("/");
    return categoryLabels(cats).includes(`${parent.trim()} / ${rest.join("/").trim()}`);
  }
  // الاسم بروحه يصلح بس لو مش مكرر (فيه «مرطب» للوجه و«مرطب» للجسم)
  const all = cats.flatMap((c) => [c.name, ...c.children.map((x) => x.name)]);
  return all.filter((n) => n === v).length === 1;
}
