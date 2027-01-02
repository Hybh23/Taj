// ════════════════════════════════════════════════════════════════
// المعلومات اللي يحطها الـ Worker في صفحة المنتج والقسم، ونص sitemap.xml
// ════════════════════════════════════════════════════════════════
//
// دوال عادية: تاخذ البيانات من الكتالوج الثابت وترجع نص. ما تكلمش النت ولا Cloudflare،
// فنختبروها بروحها في worker/meta.test.ts. اللي يجيب البيانات ويركّبها في الصفحة هو worker/index.js.

import { fill, texts } from "../src/texts";
import { SHARE_IMAGE } from "../src/lib/site";

/** روابط المشاركة المختصرة ترجع لصيغة الموقع الحالية، وباقي الـ query يقعد زي ما هو */
export function shortLinkRedirect(url) {
  const match = url.pathname.match(/^\/(product|category)\/([^/]+)\/?$/);
  if (!match) return null;
  let slug;
  try {
    slug = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  if (!slug.trim()) return null;
  // Next يطلب ملفات .txt (index.txt و__next.*.txt) للتنقل الداخلي، هذي مش slug
  if (/\.txt$/i.test(slug)) return null;
  const target = new URL(`/${match[1]}/`, url.origin);
  target.search = url.search;
  target.searchParams.set("slug", slug);
  return target.pathname + target.search;
}

export function productMeta(p, url) {
  const variants = p.variants || [];
  const prices = variants.map((v) => Number(v.price)).filter((n) => !Number.isNaN(n));
  const price = prices.length ? Math.min(...prices) : null;
  const priceText = price === null ? "" : `${formatPrice(price)} ${texts.site.currency}`;
  const description = clip(p.description) || fill(texts.seo.productDescription, { name: p.name, price: priceText });
  const image = absoluteImage((p.images || [])[0], url);
  const pageUrl = url.origin + url.pathname + "?slug=" + encodeURIComponent(p.slug);

  // بيانات منظمة لـ Google (يقدر يطلع السعر تحت اسم المنتج في البحث)
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description,
    image: (p.images || []).map((i) => absoluteImage(i, url)).filter(Boolean),
    url: pageUrl,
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
  };

  return { title: texts.site.titleTemplate.replace("%s", p.name), description, image, url: pageUrl, type: "product", ld };
}

export function categoryMeta(c, url) {
  const name = c.category.name;
  const pageUrl = url.origin + url.pathname + "?slug=" + encodeURIComponent(c.category.slug);
  const image = absoluteImage(((c.products || []).find((x) => x.image) || {}).image, url);
  return {
    title: texts.site.titleTemplate.replace("%s", name),
    description: fill(texts.seo.categoryDescription, { name }),
    image,
    url: pageUrl,
    type: "website",
  };
}


/** صورة الكتالوج على نفس الدومين؛ واتساب وGoogle يحتاجوا رابط كامل مش /catalog-images/... */
export function absoluteImage(image, url) {
  if (!image) return undefined;
  try {
    return new URL(image, url.origin).href;
  } catch {
    return undefined;
  }
}

function catalogImage(image, thumb = false) {
  if (!image) return null;
  if (typeof image === "string") return image;
  return thumb ? image.thumb || image.src : image.src;
}

function variantPrice(v, now = new Date()) {
  const base = Number(v.basePrice ?? v.price ?? 0);
  const sale = v.salePrice === null || v.salePrice === undefined ? null : Number(v.salePrice);
  const saleActive = sale !== null && sale < base && (!v.saleEndsAt || Date.parse(v.saleEndsAt) > now.getTime());
  return saleActive ? sale : base;
}

/** شكل المنتج اللي تحتاجه الميتا بس، من غير ما نعاودوا حسابات صفحة المنتج كلها */
export function catalogProductForMeta(catalog, slug) {
  const p = (catalog?.products || []).find((x) => x.slug === slug);
  if (!p) return null;
  return {
    name: p.name,
    slug: p.slug,
    description: p.description,
    images: (p.images || []).map((i) => catalogImage(i)).filter(Boolean),
    variants: (p.variants || []).map((v) => ({ price: variantPrice(v), stock: Number(v.stock || 0) })),
  };
}

export function catalogCategoryForMeta(catalog, slug) {
  const category = (catalog?.categories || []).find((c) => c.slug === slug && c.isActive !== false);
  if (!category) return null;
  const parentById = new Map((catalog.categories || []).map((c) => [c.id, c.parentId]));
  const products = (catalog.products || [])
    .filter((p) => p.categoryId === category.id || parentById.get(p.categoryId) === category.id)
    // صورة القسم من أول منتج في فرز القسم الافتراضي: المتوفر الأول، وبعده الأحدث
    .sort((a, b) =>
      Number((b.variants || []).some((v) => Number(v.stock || 0) > 0)) -
        Number((a.variants || []).some((v) => Number(v.stock || 0) > 0)) ||
      Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0) ||
      String(a.id).localeCompare(String(b.id)),
    )
    .map((p) => ({ image: catalogImage((p.images || [])[0], true) }));
  return { category: { name: category.name, slug: category.slug }, products };
}

export function catalogSitemapData(catalog) {
  if (!catalog) return null;
  return {
    categories: (catalog.categories || []).filter((c) => c.isActive !== false).map((c) => c.slug),
    products: (catalog.products || []).map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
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
    m.image ? `<meta property="og:image" content="${esc(m.image)}">` : `<meta property="og:image" content="${esc(new URL(SHARE_IMAGE, m.url).href)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    // < داخل JSON يتحول لـ \u003c، وإلا اسم منتج فيه </script> يقفل السكربت ويفتح باب لكود غريب
    m.ld ? `<script type="application/ld+json">${JSON.stringify(m.ld).replace(/</g, "\\u003c")}</script>` : "",
  ].join("");
}

/** نص sitemap.xml. data من الكتالوج الثابت، ولو null نرجعوا الصفحات الثابتة بس */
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
