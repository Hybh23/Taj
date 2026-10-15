// ════════════════════════════════════════════════════════════════
// الـ Worker الصغير اللي قدام الموقع في Cloudflare
// ════════════════════════════════════════════════════════════════
//
// الموقع نفسه صفحات جاهزة في out/، وCloudflare يعرضها كما هي. الـ Worker هذا يتدخل في 3 روابط بس
// (محددين في wrangler.jsonc تحت run_worker_first)، وكل الباقي ما يمرش عليه أصلاً:
//
//   /product/?slug=...   يحط اسم المنتج ووصفه وصورته وسعره في الصفحة قبل ما توصل للمتصفح،
//                        باش لما حد يبعت الرابط في واتساب ولا فيسبوك يطلع بصورة المنتج، وGoogle يقرا سعره.
//   /category/?slug=...  نفس الشي للقسم (الاسم والوصف).
//   /sitemap.xml         قائمة بكل المنتجات والأقسام، باش Google يلقاهم.
//
// البيانات من نفس دوال Supabase اللي يستعملها المتجر (بالمفتاح العام، زي أي زائر).
// لو Supabase ما ردش لأي سبب، الصفحة توصل عادي من غير التعديل، وما يطيح شي.

import { fill, texts } from "../src/texts";

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/sitemap.xml") return sitemap(url, env);

    const page = await env.ASSETS.fetch(request);
    const slug = url.searchParams.get("slug");
    const isHtml = (page.headers.get("content-type") || "").includes("text/html");
    if (!slug || !page.ok || !isHtml) return page;

    try {
      if (url.pathname === "/product/") {
        const p = await rpc(env, "get_product", { p_slug: slug }, 300);
        if (p) return withMeta(page, productMeta(p, url));
      }
      if (url.pathname === "/category/") {
        const c = await rpc(env, "get_category", { p_slug: slug }, 300);
        if (c) return withMeta(page, categoryMeta(c, url));
      }
    } catch {
      // Supabase ما ردش: نرجعوا الصفحة كما هي
    }
    return page;
  },
};

export default worker;

// ─── Supabase ───
// GET بدل POST باش Cloudflare يقدر يخزن الرد شوية (cacheTtl بالثواني) وما نضغطوش على Supabase
async function rpc(env, fn, args, cacheTtl) {
  const q = new URLSearchParams(args).toString();
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}?${q}`, {
    headers: { apikey: env.SUPABASE_KEY, Accept: "application/json" },
    cf: { cacheTtl, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return res.json();
}

// ─── المعلومات اللي تنحط في الصفحة ───
function productMeta(p, url) {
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

function categoryMeta(c, url) {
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

// نشيلوا العنوان والوصف العامين اللي في الصفحة، ونحطوا متاع المنتج أو القسم
function withMeta(page, m) {
  const tags = [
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
    m.ld ? `<script type="application/ld+json">${JSON.stringify(m.ld).replace(/</g, "\\u003c")}</script>` : "",
  ].join("");

  const drop = { element: (e) => e.remove() };
  return new HTMLRewriter()
    .on("title", drop)
    .on('meta[name="description"]', drop)
    .on('meta[property^="og:"]', drop)
    .on('meta[name^="twitter:"]', drop)
    .on('link[rel="canonical"]', drop)
    .on("head", { element: (e) => e.append(tags, { html: true }) })
    .transform(page);
}

// ─── sitemap.xml ───
async function sitemap(url, env) {
  const base = url.origin;
  const pages = ["/", "/categories/", "/offers/", "/delivery/"].map((p) => ({ loc: base + p }));
  try {
    const data = await rpc(env, "get_sitemap", {}, 3600);
    for (const slug of data.categories || []) pages.push({ loc: `${base}/category/?slug=${encodeURIComponent(slug)}` });
    for (const p of data.products || []) {
      pages.push({ loc: `${base}/product/?slug=${encodeURIComponent(p.slug)}`, lastmod: String(p.updatedAt).slice(0, 10) });
    }
  } catch {
    // من غير Supabase نرجعوا الصفحات الثابتة بس
  }
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `<url><loc>${esc(p.loc)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ""}</url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// ─── أدوات ───
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function clip(s, n = 160) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

function formatPrice(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
