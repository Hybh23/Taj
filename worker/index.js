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

import { categoryMeta, metaTags, productMeta, sitemapXml } from "./meta";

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
    data = await rpc(env, "get_sitemap", {}, 3600);
  } catch {
    // من غير Supabase نرجعوا الصفحات الثابتة بس
  }
  return new Response(sitemapXml(url.origin, data), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
