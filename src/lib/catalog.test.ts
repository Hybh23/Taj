// اختبار الكتالوج الثابت: نفس شكل وترتيب دوال Supabase القديمة، من غير ما نكلموا Supabase.

import { describe, expect, it, vi } from "vitest";
import { texts } from "@/texts";
import {
  catalogCards,
  catalogCart,
  catalogCategory,
  catalogHome,
  catalogOffers,
  catalogProduct,
  catalogRpc,
  catalogSearch,
  isCatalogRpc,
  loadCatalog,
  normalizeCatalog,
  resetCatalogCache,
} from "./catalog";

const now = new Date("2027-01-02T12:00:00Z");
const img = (name: string) => ({ src: `/catalog-images/${name}.webp`, thumb: `/catalog-images/${name}-thumb.webp` });
const variant = (id: string, price: number, extra: Record<string, unknown> = {}) => ({
  id,
  name: "",
  sku: null,
  barcode: null,
  basePrice: price,
  salePrice: null,
  saleEndsAt: null,
  stock: 20,
  sortOrder: 0,
  ...extra,
});
const product = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `منتج ${id}`,
  slug: `p-${id}`,
  description: "",
  categoryId: "child",
  tags: [],
  isFeatured: false,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-02T00:00:00Z",
  images: [img(id)],
  variants: [variant(`v-${id}`, 50)],
  ...extra,
});

function fixture(products: unknown[] = [product("a")]) {
  return normalizeCatalog({
    version: 1,
    generatedAt: "2027-01-02T00:00:00Z",
    source: "fixture",
    fixture: true,
    settings: { whatsapp: "2189", pay_sadad: "1", secret: "ما يطلعش" },
    banners: [{ id: "b1", title: "إعلان", subtitle: "", image: img("banner"), link: null, bgColor: "#fff", sortOrder: 0 }],
    categories: [
      { id: "top", name: "عطور", slug: "perfumes", image: img("top"), parentId: null, sortOrder: 0, isActive: true },
      { id: "child", name: "نسائية", slug: "women", image: null, parentId: "top", sortOrder: 0, isActive: true },
      { id: "sibling", name: "رجالية", slug: "men", image: null, parentId: "top", sortOrder: 1, isActive: true },
      { id: "hidden", name: "مخفي", slug: "hidden", image: null, parentId: null, sortOrder: 2, isActive: false },
    ],
    products,
    delivery: [{ name: "الغربية", cities: [{ id: "tripoli", name: "طرابلس", fee: 10, time: "يوم" }] }],
  });
}

describe("normalizeCatalog", () => {
  it("يشيل الإعدادات اللي مش للعرض", () => {
    expect(fixture().settings).toEqual({ whatsapp: "2189", pay_sadad: "1" });
  });

  it("يرفض نسخة ولا منتج من غير خيارات", () => {
    expect(() => normalizeCatalog({ version: 2 })).toThrow();
    expect(() => fixture([product("x", { variants: [] })])).toThrow();
  });

  it("ملف التجربة ما يخدمش برا الجهاز، والغياب يطلع صيانة عربية", async () => {
    resetCatalogCache();
    const fetchFixture = vi.fn(async () => Response.json({ ...fixture(), fixture: true }));
    await expect(loadCatalog(fetchFixture as typeof fetch, "preview.example")).rejects.toThrow(texts.common.maintenance);
    resetCatalogCache();
    const fetchMissing = vi.fn(async () => new Response("no", { status: 404 }));
    await expect(loadCatalog(fetchMissing as typeof fetch, "localhost")).rejects.toThrow(texts.common.maintenance);
  });
});

describe("catalogHome", () => {
  it("نفس حدود وترتيب SQL في الجديد والعروض", () => {
    const products = Array.from({ length: 14 }, (_, i) =>
      product(String(i), {
        createdAt: `2026-12-${String(i + 1).padStart(2, "0")}T00:00:00Z`,
        isFeatured: i < 10,
        variants: [variant(`v-${i}`, 100, i === 13 ? { stock: 0, salePrice: 10 } : i === 12 ? { salePrice: 90 } : {})],
      }),
    );
    const home = catalogHome(fixture(products), now);
    expect(home.featured).toHaveLength(8);
    expect(home.latest).toHaveLength(12);
    expect(home.latest[0].id).toBe("12"); // أحدث واحد خالص، فالمتوفر يطلع قبله
    expect(home.offers.map((p) => p.id)).toEqual(["12"]); // عرض الخالص ما يطلعش في الرئيسية
    expect(home.categories[0].image).toBe("/catalog-images/top-thumb.webp");
    expect(home.banners[0].image).toBe("/catalog-images/banner.webp");
  });
});

describe("القسم والمنتج", () => {
  it("القسم الرئيسي يجمع منتجات فروعه، والفرز بالاسم يخدم", () => {
    const c = fixture([
      product("b", { name: "باء" }),
      product("a", { name: "ألف", categoryId: "sibling" }),
      product("z", { name: "زاي", variants: [variant("v-z", 10, { stock: 0 })] }),
    ]);
    expect(catalogCategory(c, "perfumes", "name", now)?.products.map((p) => p.id)).toEqual(["a", "b", "z"]);
    expect(catalogCategory(c, "women", "new", now)?.siblings.map((s) => s.slug)).toEqual(["women", "men"]);
    expect(catalogCategory(c, "hidden", "new", now)).toBeNull();
  });

  it("المنتج يرجع الصور الكبيرة والخيارات والقريب منه، والتخفيض المنتهي يوقف", () => {
    const c = fixture([
      product("a", {
        variants: [
          variant("v-a", 100, { name: "كبير", salePrice: 80, saleEndsAt: "2027-01-01T00:00:00Z" }),
          variant("v-a2", 60, { name: "صغير", salePrice: 45, sortOrder: 1 }),
        ],
      }),
      product("same"),
      product("sibling", { categoryId: "sibling" }),
    ]);
    const p = catalogProduct(c, "p-a", now);
    expect(p?.images).toEqual(["/catalog-images/a.webp"]);
    expect(p?.variants).toEqual([
      { id: "v-a", name: "كبير", price: 100, compareAt: null, stock: 20 },
      { id: "v-a2", name: "صغير", price: 45, compareAt: 60, stock: 20 },
    ]);
    expect(p?.related.map((x) => x.id)).toEqual(["same", "sibling"]);
    expect(p?.parent?.slug).toBe("perfumes");
  });
});

describe("العروض والبحث والمفضلة والسلة", () => {
  const c = fixture([
    product("rose", {
      name: "عطر ورد",
      description: "خفيف",
      tags: ["صيف"],
      variants: [variant("v-rose", 100, { sku: "ROSE-1", barcode: "123", salePrice: 50 })],
    }),
    product("oud", { name: "عود", variants: [variant("v-oud", 100, { salePrice: 90, stock: 0 })] }),
    product("plain", { name: "كريم 100%" }),
  ]);

  it("العروض المتوفرة قبل الخالصة وبنسبة التخفيض", () => {
    expect(catalogOffers(c, now).map((p) => p.id)).toEqual(["rose", "oud"]);
  });

  it("البحث بالاسم والوسم وSKU والباركود، وعلامة % حرف عادي", () => {
    expect(catalogSearch(c, "ورد", now).map((p) => p.id)).toEqual(["rose"]);
    expect(catalogSearch(c, "صيف", now).map((p) => p.id)).toEqual(["rose"]);
    expect(catalogSearch(c, "ROSE-1", now).map((p) => p.id)).toEqual(["rose"]);
    expect(catalogSearch(c, "123", now).map((p) => p.id)).toEqual(["rose"]);
    expect(catalogSearch(c, "%", now).map((p) => p.id)).toEqual(["plain"]);
    expect(catalogSearch(c, "", now)).toHaveLength(3);
  });

  it("المفضلة بنفس ترتيب الجهاز ومن غير تكرار", () => {
    expect(catalogCards(c, ["oud", "rose", "oud", "missing"], now).map((p) => p.id)).toEqual(["oud", "rose"]);
  });

  it("السلة تجيب السعر والتوفر والصورة المصغرة", () => {
    expect(catalogCart(c, ["v-oud", "v-rose", "missing"], now)).toMatchObject([
      { variantId: "v-oud", available: false, price: 90 },
      { variantId: "v-rose", available: true, price: 50, image: "/catalog-images/rose-thumb.webp" },
    ]);
  });
});

describe("توجيه RPC", () => {
  it("قراءات العرض بس من الكتالوج، والحي يقعد برا", async () => {
    for (const fn of ["get_settings", "get_home", "get_categories_tree", "get_category", "get_product", "get_offers", "search_products", "get_cards", "get_cart", "get_delivery", "get_sitemap"]) {
      expect(isCatalogRpc(fn), fn).toBe(true);
    }
    for (const fn of ["place_order", "get_order", "get_my_orders", "order_pay_cod", "admin_products", "admin_backup", "admin_push_status"]) {
      expect(isCatalogRpc(fn), fn).toBe(false);
    }
    await expect(catalogRpc("get_delivery", {}, fixture(), now)).resolves.toEqual(fixture().delivery);
    await expect(catalogRpc("place_order", {}, fixture(), now)).rejects.toThrow(texts.common.maintenance);
  });
});
