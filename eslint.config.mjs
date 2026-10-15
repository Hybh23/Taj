import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // الصور تجي من /media وما نحتاجوش تحسينات next/image في المرحلة هذي
      "@next/next/no-img-element": "off",
    },
  },
  // نبدّلوا قائمة التجاهل الافتراضية متاع eslint-config-next
  globalIgnores([
    // اللي يتجاهله eslint-config-next من الأصل:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // سكيلز التصميم ملفات خارجية، ما نفحصوهاش
    ".claude/**",
    // ملفات wrangler المؤقتة
    ".wrangler/**",
  ]),
]);

export default eslintConfig;
