import type { NextConfig } from "next";

// الموقع يتبنى صفحات جاهزة (مجلد out) ونرفعه على Cloudflare Pages، زي كرستال.
// ما فيش سيرفر: الصفحات تكلم Supabase مباشرة من المتصفح.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
