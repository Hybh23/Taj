// إعداد الاختبارات (npm test). الاختبارات جنب الملفات اللي تختبرها: *.test.ts
// وفي tests/ للفحوصات اللي تمر على المشروع كامل.

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // نفس @/ اللي في tsconfig.json، باش الاختبارات تقرا الملفات زي الموقع بالضبط
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "worker/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
