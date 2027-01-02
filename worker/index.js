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
//   /product/<slug> و/category/<slug> روابط مشاركة مختصرة، نحوّلوها لصيغة ?slug= الحالية.
//   /sitemap.xml         قائمة بكل المنتجات والأقسام، باش Google يلقاهم.
//
// البيانات من public/catalog.json على نفس الدومين، مش من Supabase. لو الكتالوج ما تقراش،
// الصفحة توصل عادي من غير تعديل، والمتجر نفسه يطلع رسالة الصيانة بدل ما يرجع لـ Supabase.

import { catalogCategoryForMeta, catalogProductForMeta, catalogSitemapData, categoryMeta, metaTags, productMeta, shortLinkRedirect, sitemapXml } from "./meta";

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/sitemap.xml") return sitemap(url, env);
    if (request.method === "GET" || request.method === "HEAD") {
      const redirect = shortLinkRedirect(url);
      if (redirect) return new Response(null, { status: 308, headers: { location: redirect, "cache-control": "public, max-age=3600" } });
    }

    const page = await env.ASSETS.fetch(request);
    const slug = url.searchParams.get("slug");
    const isHtml = (page.headers.get("content-type") || "").includes("text/html");
    if (!slug || !page.ok || !isHtml) return page;

    try {
      const catalog = await loadCatalog(url, env);
      if (url.pathname === "/product/") {
        const p = catalogProductForMeta(catalog, slug);
        if (p) return withMeta(page, productMeta(p, url));
      }
      if (url.pathname === "/category/") {
        const c = catalogCategoryForMeta(catalog, slug);
        if (c) return withMeta(page, categoryMeta(c, url));
      }
    } catch {
      // الكتالوج ما تقراش: نرجعوا الصفحة كما هي
    }
    return page;
  },
};

export default worker;

async function loadCatalog(url, env) {
  const res = await env.ASSETS.fetch(new Request(new URL("/catalog.json", url.origin), { headers: { accept: "application/json" } }));
  if (!res.ok) throw new Error(`catalog: ${res.status}`);
  const catalog = await res.json();
  if (catalog.version !== 1 || !Array.isArray(catalog.products) || !Array.isArray(catalog.categories)) throw new Error("catalog: shape");
  // ملف التجربة يخدم على الجهاز بس، ما يطلعش في Preview ولا الإنتاج
  if (catalog.fixture && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") throw new Error("catalog: fixture");
  return catalog;
}

// نشيلوا العنوان والوصف العامين اللي في الصفحة، ونحطوا متاع المنتج أو القسم
function withMeta(page, m) {
  const tags = metaTags(m);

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
  let data = null;
  try {
    data = catalogSitemapData(await loadCatalog(url, env));
  } catch {
    // من غير كتالوج نرجعوا الصفحات الثابتة بس
  }
  return new Response(sitemapXml(url.origin, data), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
