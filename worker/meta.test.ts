// اختبار اللي يحطه الـ Worker في صفحة المنتج والقسم وفي sitemap.xml (worker/meta.js)
// هذا اللي يشوفه واتساب وفيسبوك وGoogle لما حد يبعت رابط منتج.

import { describe, expect, it } from "vitest";
import { categoryMeta, clip, esc, metaTags, productMeta, sitemapXml } from "./meta";

const url = new URL("https://taj.example/product/?slug=rose");

const product = {
  name: "عطر ورد",
  slug: "rose",
  brand: "تاج",
  description: "عطر  خفيف\nللصيف",
  images: ["https://img/1.webp", "https://img/2.webp"],
  variants: [
    { price: "85.00", stock: 0 },
    { price: "45.5", stock: 3 },
  ],
  rating: { avg: 4.5, count: 12 },
};

describe("productMeta", () => {
  const m = productMeta(product, url);

  it("العنوان فيه اسم المنتج واسم المحل", () => {
    expect(m.title).toBe("عطر ورد | تاج");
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

  it("التقييم يطلع بس لو فيه تقييمات", () => {
    expect(m.ld.aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.5, reviewCount: 12 });
    expect(productMeta({ ...product, rating: { avg: 0, count: 0 } }, url).ld.aggregateRating).toBeUndefined();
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
    expect(m.title).toBe("عطور | تاج");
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

  it("من غير صورة ياخذ og.png الافتراضية", () => {
    const html = metaTags({ ...categoryMeta({ category: { name: "a", slug: "a" } }, url), image: undefined });
    expect(html).toContain('<meta property="og:image" content="https://taj.example/og.png">');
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
