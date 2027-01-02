// اختبار اللي يحطه الـ Worker في صفحة المنتج والقسم وفي sitemap.xml (worker/meta.js)
// هذا اللي يشوفه واتساب وفيسبوك وGoogle لما حد يبعت رابط منتج.

import { describe, expect, it } from "vitest";
import { texts } from "../src/texts";
import { catalogCategoryForMeta, catalogProductForMeta, catalogSitemapData, categoryMeta, clip, esc, metaTags, productMeta, shortLinkRedirect, sitemapXml } from "./meta";

const url = new URL("https://taj.example/product/?slug=rose");

const product = {
  name: "عطر ورد",
  slug: "rose",
  description: "عطر  خفيف\nللصيف",
  images: ["https://img/1.webp", "https://img/2.webp"],
  variants: [
    { price: "85.00", stock: 0 },
    { price: "45.5", stock: 3 },
  ],
};

describe("shortLinkRedirect", () => {
  it("رابط القسم المختصر يرجع لصيغة slug ويحافظ على باقي الـ query", () => {
    expect(shortLinkRedirect(new URL("https://taj.example/category/perfumes?utm_source=share&x=1"))).toBe(
      "/category/?utm_source=share&x=1&slug=perfumes",
    );
  });

  it("رابط المنتج العربي يتفك ويتعاود تشفيره صح، وslug المسار يغلب القديم", () => {
    const slug = "طقم-زاركون";
    expect(shortLinkRedirect(new URL(`https://taj.example/product/${encodeURIComponent(slug)}/?slug=old&ref=wa`))).toBe(
      `/product/?slug=${encodeURIComponent(slug)}&ref=wa`,
    );
  });

  it("الصيغة الحالية والمسارات الزايدة ما تتحولش", () => {
    expect(shortLinkRedirect(new URL("https://taj.example/product/?slug=rose"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/category/"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/product/rose/extra"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/offers/rose"))).toBeNull();
  });

  it("ملفات Next الداخلية .txt ما تتعاملش كـ slug", () => {
    expect(shortLinkRedirect(new URL("https://taj.example/product/index.txt?slug=خمرة-واحة"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/category/index.txt?slug=perfumes"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/product/__next._full.txt?slug=rose"))).toBeNull();
    expect(shortLinkRedirect(new URL("https://taj.example/category/__next._tree.txt"))).toBeNull();
  });
});

describe("productMeta", () => {
  const m = productMeta(product, url);

  it("العنوان فيه اسم المنتج واسم المحل", () => {
    expect(m.title).toBe(`عطر ورد | ${texts.site.name}`);
  });

  it("الوصف من وصف المنتج، والمسافات والأسطر تتنظف", () => {
    expect(m.description).toBe("عطر خفيف للصيف");
  });

  it("الصورة الأولى للمعاينة، والرابط بالـ slug", () => {
    expect(m.image).toBe("https://img/1.webp");
    expect(m.url).toBe("https://taj.example/product/?slug=rose");
  });

  it("Google ياخذ أقل سعر، بالدينار، ومتوفر لو فيه نوع واحد في المخزن", () => {
    expect(m.ld.offers).toMatchObject({ price: "45.50", priceCurrency: "LYD", availability: "https://schema.org/InStock" });
  });

  it("لو كل الأنواع خالصة يقول OutOfStock", () => {
    const out = productMeta({ ...product, variants: [{ price: 10, stock: 0 }] }, url);
    expect(out.ld.offers?.availability).toBe("https://schema.org/OutOfStock");
  });

  it("ما فيهاش ماركة ولا تقييم (شلناهم من الموقع)", () => {
    expect(m.ld).not.toHaveProperty("brand");
    expect(m.ld).not.toHaveProperty("aggregateRating");
  });

  it("منتج من غير وصف ياخذ وصف جاهز فيه الاسم والسعر", () => {
    const d = productMeta({ ...product, description: "" }, url).description;
    expect(d).toContain("عطر ورد");
    expect(d).toContain("45.5 د.ل");
  });

  it("السعر في الوصف بنفس شكل الموقع: من غير فاصل آلاف", () => {
    const d = productMeta({ ...product, description: "", variants: [{ price: "1250.00", stock: 1 }] }, url).description;
    expect(d).toContain("1250 د.ل");
  });

  it("منتج من غير أسعار ما يطيحش وما يحطش offers", () => {
    const bare = productMeta({ name: "x", slug: "x" }, url);
    expect(bare.ld.offers).toBeUndefined();
    expect(bare.image).toBeUndefined();
  });
});

describe("categoryMeta", () => {
  it("الاسم في العنوان، والصورة من أول منتج عنده صورة", () => {
    const m = categoryMeta(
      { category: { name: "عطور", slug: "perfume" }, products: [{ image: null }, { image: "https://img/p.webp" }] },
      new URL("https://taj.example/category/?slug=perfume"),
    );
    expect(m.title).toBe(`عطور | ${texts.site.name}`);
    expect(m.image).toBe("https://img/p.webp");
    expect(m.url).toBe("https://taj.example/category/?slug=perfume");
    expect(m.description).toContain("عطور");
  });
});

describe("metaTags", () => {
  it("اسم منتج فيه HTML ما يدخلش كـ HTML للصفحة", () => {
    const m = productMeta({ ...product, name: '"><script>alert(1)</script>' }, url);
    const html = metaTags(m);
    expect(html).not.toContain("<script>alert");
    // حتى داخل JSON-LD: لازم </script> ما يقفلش السكربت
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });

  it("من غير صورة ياخذ صورة المشاركة الافتراضية", () => {
    const html = metaTags({ ...categoryMeta({ category: { name: "a", slug: "a" } }, url), image: undefined });
    expect(html).toContain('<meta property="og:image" content="https://taj.example/share-taj.jpg">');
  });
});

describe("sitemapXml", () => {
  it("الصفحات الثابتة ديما موجودة، حتى لو Supabase ما ردش", () => {
    const xml = sitemapXml("https://taj.example", null);
    expect(xml).toContain("<loc>https://taj.example/</loc>");
    expect(xml).toContain("<loc>https://taj.example/offers/</loc>");
    expect(xml.startsWith('<?xml version="1.0"')).toBe(true);
  });

  it("المنتجات والأقسام بروابط مشفرة وتاريخ آخر تعديل", () => {
    const xml = sitemapXml("https://taj.example", {
      categories: ["عطور"],
      products: [{ slug: "a&b", updatedAt: "2026-10-01T10:00:00Z" }],
    });
    expect(xml).toContain(`<loc>https://taj.example/category/?slug=${encodeURIComponent("عطور")}</loc>`);
    // & لازم تولي &amp; وإلا Google يرفض الملف كامل
    expect(xml).toContain("<loc>https://taj.example/product/?slug=a%26b</loc><lastmod>2026-10-01</lastmod>");
    expect(xml).not.toMatch(/&(?!amp;)/);
  });
});

describe("أدوات", () => {
  it("esc", () => {
    expect(esc(`<a href="x">&</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
    expect(esc(null)).toBe("");
  });

  it("clip يقص الطويل ويحط …", () => {
    expect(clip("قصير")).toBe("قصير");
    const long = clip("ا".repeat(300));
    expect(long).toHaveLength(160);
    expect(long.endsWith("…")).toBe(true);
  });
});


describe("الكتالوج الثابت في الـ Worker", () => {
  const catalog = {
    categories: [
      { id: "top", name: "عطور", slug: "perfumes", parentId: null, isActive: true },
      { id: "child", name: "نسائية", slug: "women", parentId: "top", isActive: true },
    ],
    products: [
      {
        id: "p1",
        name: "عطر ورد",
        slug: "rose",
        description: "خفيف",
        categoryId: "child",
        updatedAt: "2026-12-01T00:00:00Z",
        images: [{ src: "/catalog-images/rose.webp", thumb: "/catalog-images/rose-thumb.webp" }],
        variants: [{ basePrice: 100, salePrice: 80, saleEndsAt: null, stock: 20 }],
      },
    ],
  };

  it("صورة المنتج تولي رابط كامل على نفس الدومين", () => {
    const p = catalogProductForMeta(catalog, "rose");
    const m = productMeta(p, url);
    expect(m.image).toBe("https://taj.example/catalog-images/rose.webp");
    expect(m.ld.image).toEqual(["https://taj.example/catalog-images/rose.webp"]);
    expect(m.ld.offers?.price).toBe("80.00");
  });

  it("القسم الرئيسي يلقى صورة منتج فرعه، والـ sitemap من الكتالوج", () => {
    const withNewerSoldOut = {
      ...catalog,
      products: [
        {
          ...catalog.products[0],
          id: "p0",
          createdAt: "2026-12-02T00:00:00Z",
          images: [{ src: "/catalog-images/sold-out.webp", thumb: "/catalog-images/sold-out-thumb.webp" }],
          variants: [{ basePrice: 90, salePrice: null, saleEndsAt: null, stock: 0 }],
        },
        { ...catalog.products[0], createdAt: "2026-12-01T00:00:00Z" },
      ],
    };
    expect(catalogCategoryForMeta(withNewerSoldOut, "perfumes")?.products[0].image).toBe("/catalog-images/rose-thumb.webp");
    expect(catalogSitemapData(catalog)).toEqual({
      categories: ["perfumes", "women"],
      products: [{ slug: "rose", updatedAt: "2026-12-01T00:00:00Z" }],
    });
  });
});
