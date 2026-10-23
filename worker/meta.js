// ════════════════════════════════════════════════════════════════
// المعلومات اللي يحطها الـ Worker في صفحة المنتج والقسم، ونص sitemap.xml
// ════════════════════════════════════════════════════════════════
//
// دوال عادية: تاخذ البيانات من Supabase وترجع نص. ما تكلمش النت ولا Cloudflare،
// فنختبروها بروحها في worker/meta.test.ts. اللي يجيب البيانات ويركّبها في الصفحة هو worker/index.js.

import { fill, texts } from "../src/texts";

export function productMeta(p, url) {
  const variants = p.variants || [];
  const prices = variants.map((v) => Number(v.price)).filter((n) => !Number.isNaN(n));
  const price = prices.length ? Math.min(...prices) : null;
  const priceText = price === null ? "" : `${formatPrice(price)} ${texts.site.currency}`;
  const description = clip(p.description) || fill(texts.seo.productDescription, { name: p.name, price: priceText });
  const image = (p.images || [])[0];
  const pageUrl = url.origin + url.pathname + "?slug=" + encodeURIComponent(p.slug);

  // بيانات منظمة لـ Google (يقدر يطلع السعر والتقييم تحت اسم المنتج في البحث)
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description,
    image: p.images || [],
    url: pageUrl,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: price.toFixed(2),
            priceCurrency: "LYD",
            availability: variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: pageUrl,
          },
        }
      : {}),
    ...(p.rating && p.rating.count
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.avg, reviewCount: p.rating.count } }
      : {}),
  };

  return { title: texts.site.titleTemplate.replace("%s", p.name), description, image, url: pageUrl, type: "product", ld };
}

export function categoryMeta(c, url) {
  const name = c.category.name;
  const pageUrl = url.origin + url.pathname + "?slug=" + encodeURIComponent(c.category.slug);
  const image = ((c.products || []).find((x) => x.image) || {}).image;
  return {
    title: texts.site.titleTemplate.replace("%s", name),
    description: fill(texts.seo.categoryDescription, { name }),
    image,
    url: pageUrl,
    type: "website",
  };
}

/** الوسوم اللي تنحط في <head>. كل نص جاي من قاعدة البيانات يتنظف بـ esc */
export function metaTags(m) {
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}">`,
    `<link rel="canonical" href="${esc(m.url)}">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:site_name" content="${esc(texts.site.name)}">`,
    `<meta property="og:locale" content="ar_LY">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    `<meta property="og:url" content="${esc(m.url)}">`,
    m.image ? `<meta property="og:image" content="${esc(m.image)}">` : `<meta property="og:image" content="${esc(new URL("/og.png", m.url).href)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    // < داخل JSON يتحول لـ \u003c، وإلا اسم منتج فيه </script> يقفل السكربت ويفتح باب لكود غريب
    m.ld ? `<script type="application/ld+json">${JSON.stringify(m.ld).replace(/</g, "\\u003c")}</script>` : "",
  ].join("");
}

/** نص sitemap.xml. data من get_sitemap، ولو null نرجعوا الصفحات الثابتة بس */
export function sitemapXml(base, data) {
  const pages = ["/", "/categories/", "/offers/", "/delivery/"].map((p) => ({ loc: base + p }));
  for (const slug of (data && data.categories) || []) pages.push({ loc: `${base}/category/?slug=${encodeURIComponent(slug)}` });
  for (const p of (data && data.products) || []) {
    pages.push({ loc: `${base}/product/?slug=${encodeURIComponent(p.slug)}`, lastmod: String(p.updatedAt).slice(0, 10) });
  }
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `<url><loc>${esc(p.loc)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ""}</url>`).join("\n") +
    `\n</urlset>\n`
  );
}

// ─── أدوات ───
export function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function clip(s, n = 160) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

// نفس شكل formatLYD في src/lib/money.ts: 1250 و12.5، من غير فاصل آلاف ولا صفر زايد
function formatPrice(n) {
  return String(Number(n.toFixed(2)));
}
