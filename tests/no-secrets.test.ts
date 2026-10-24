// فحص إن ما فيش مفتاح سري داخل الكود.
// الموقع كله يتنشر للمتصفح، فأي مفتاح service_role أو secret يولي في يد أي حد يفتح الصفحة،
// ويقدر يقرا ويمسح كل قاعدة البيانات من غير ما يمر على قواعد الحماية. المفتاح العام (publishable) عادي.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = new URL("..", import.meta.url).pathname;
const SCAN = ["src", "worker", "public", "supabase/functions", "wrangler.jsonc", "next.config.ts"];
const SKIP = /\.(png|jpe?g|webp|ico|gif)$|\.test\.ts$/;

function files(path: string): string[] {
  const full = join(ROOT, path);
  if (statSync(full).isFile()) return [path];
  return readdirSync(full).flatMap((name) => files(join(path, name)));
}

/** يفك الجزء الثاني من JWT ويقول شن الـ role متاعه */
function jwtRole(token: string): string | null {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).role ?? null;
  } catch {
    return null;
  }
}

describe("ما فيش مفاتيح سرية في الكود", () => {
  const all = SCAN.flatMap(files).filter((f) => !SKIP.test(f));

  it("لقينا ملفات نفحصوها", () => {
    expect(all.length).toBeGreaterThan(10);
  });

  it.each(all)("%s", (file) => {
    const text = readFileSync(join(ROOT, file), "utf8");
    // المفاتيح الجديدة متاع Supabase: sb_secret_ سري، sb_publishable_ عام
    expect(text, "مفتاح sb_secret_").not.toMatch(/sb_secret_[A-Za-z0-9_-]{10,}/);
    // المفاتيح القديمة JWT: نشوفوا الـ role جواه
    for (const token of text.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) ?? []) {
      expect(jwtRole(token), "مفتاح JWT بصلاحية service_role").not.toBe("service_role");
    }
  });
});
