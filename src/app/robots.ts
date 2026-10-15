import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// لـ Google: يدخل المتجر كله إلا لوحة التحكم والسلة. الـ sitemap يطلعه الـ Worker (worker/index.js)
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/cart/", "/checkout/", "/order/", "/my-orders/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
