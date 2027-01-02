// فحص get_catalog والتوجيه: العرض من الملف الثابت، والحي يقعد على Supabase.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = new URL("..", import.meta.url).pathname;
const read = (file: string) => readFileSync(join(root, file), "utf8");

describe("get_catalog في SQL", () => {
  const sql = read("supabase/02_functions.sql");
  const start = sql.indexOf("create or replace function get_catalog()");
  const end = sql.indexOf("-- قلب المتجر: يسجل الطلب.", start);
  const fn = sql.slice(start, end);

  it("موجودة ومسموحة للزائر بالمفتاح العام", () => {
    expect(start).toBeGreaterThan(-1);
    expect(sql).toContain("get_catalog(), get_my_orders(uuid[])");
  });

  it("ترجع العرض بس، من غير طلبات ولا زبائن ولا أسرار", () => {
    for (const key of ["settings", "banners", "categories", "products", "delivery", "tags", "isFeatured", "createdAt", "updatedAt", "sku", "barcode"]) {
      expect(fn).toContain(`'${key}'`);
    }
    expect(fn).not.toMatch(/from orders|from order_items|push_keys|push_subscriptions|admins|customer_name|public_token/);
    expect(fn).toContain("key in ('whatsapp'");
    expect(fn).toContain("where p.status = 'active'");
  });
});

describe("توجيه الكود", () => {
  it("الواجهة والـ Worker ما يرجعوش لـ Supabase في قراءات العرض", () => {
    const supabase = read("src/lib/supabase.ts");
    const worker = read("worker/index.js");
    expect(supabase).toContain("isCatalogRpc(fn)");
    expect(worker).toContain("/catalog.json");
    expect(worker).not.toMatch(/SUPABASE|get_product|get_category|get_sitemap/);
  });

  it("إعدادات لوحة التحكم حية، والطلب والدفع ما تبدلوش", () => {
    expect(read("src/components/admin/views/SettingsView.tsx")).toContain('{ live: true }');
    expect(read("src/components/cart/CheckoutForm.tsx")).toContain('rpc<{ token: string; number: number }>("place_order"');
    expect(read("src/components/store/PaymentBox.tsx")).toContain('rpc("order_pay_cod"');
  });

  it("المزامنة فورية بعد الحفظ مع فحص احتياطي، وتنشر على main بضوابط", () => {
    expect(read("package.json")).toContain('"catalog:generate"');
    expect(read("README.md")).toContain("المزامنة فورية بعد كل حفظ");
    if (!existsSync(join(root, ".github/workflows/catalog-sync.yml"))) return;
    const workflow = read(".github/workflows/catalog-sync.yml");
    // الفورية تنادي workflow_dispatch من قاعدة البيانات، والاحتياطي مجدولة كل ساعة
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("schedule:");
    expect(workflow).toContain("git push origin main");
    expect(workflow).not.toContain("gh pr create");
    expect(workflow).toContain("github.ref == 'refs/heads/main'");
    expect(workflow).toContain("cancel-in-progress: false");
  });

  it("إشارة المزامنة من القاعدة، والمفتاح في Vault بس", () => {
    const sql = read("supabase/04_catalog_sync.sql");
    for (const table of ["products", "product_images", "product_variants", "categories", "banners", "settings", "cities", "regions"]) {
      expect(sql).toContain(`'${table}'`);
    }
    // الطلبات ما تعلّمش مزامنة، باش ما تصيرش حلقة على كل طلب
    expect(sql).not.toMatch(/'orders'|'order_items'|'push_subscriptions'/);
    expect(sql).toContain("vault.decrypted_secrets");
    expect(sql).toContain("github_catalog_sync_token");
    expect(sql).toContain("45 seconds");
    expect(sql).toContain("catalog-sync.yml/dispatches");
    // ما فيش توكن مكتوب في الملف نفسه
    expect(sql).not.toMatch(/github_pat_|ghp_/);
  });
});
