import type { MetadataRoute } from "next";
import { texts } from "@/texts";

// يخلي الزبون يقدر يضيف «تاج» لشاشة موبايله ويفتحه كأنه تطبيق (من غير Play Store).
// الأيقونات في public/icons.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: texts.site.titleDefault,
    short_name: texts.site.name,
    description: texts.site.description,
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
