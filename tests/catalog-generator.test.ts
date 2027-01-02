// اختبار توليد الكتالوج: النسخة الاحتياطية، الصور، والفحص اللي يوقف النشر الناقص.

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import {
  assertAllowedImageUrl,
  checkCatalog,
  generateCatalog,
  materializeCatalogImages,
  normalizeBackupTables,
  normalizeSourceCatalog,
  parseCsv,
} from "../scripts/generate-catalog.mjs";

const imageUrl = "https://rcpghunnlugypdubmgkz.supabase.co/storage/v1/object/public/images/products/a.jpg";

function source(image = imageUrl) {
  return normalizeSourceCatalog(
    {
      version: 1,
      generatedAt: "2027-01-02T00:00:00Z",
      settings: { whatsapp: "", pay_sadad: "0", secret: "ما يطلعش" },
      banners: [],
      categories: [{ id: "c1", name: "عطور", slug: "perfumes", image: null, parentId: null, sortOrder: 0, isActive: true }],
      products: [
        {
          id: "p1",
          name: "عطر",
          slug: "perfume",
          description: "",
          categoryId: "c1",
          tags: [],
          isFeatured: false,
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
          images: [image],
          variants: [{ id: "v1", name: "", sku: null, barcode: null, basePrice: 50, salePrice: null, saleEndsAt: null, stock: 20, sortOrder: 0 }],
        },
      ],
      delivery: [{ name: "الغربية", cities: [{ id: "city1", name: "طرابلس", fee: 10, time: "يوم" }] }],
    },
    "fixture",
  );
}

async function png() {
  return sharp({ create: { width: 80, height: 60, channels: 3, background: "#b76e79" } }).png().toBuffer();
}

describe("parseCsv وnormalizeBackupTables", () => {
  it("يقرا الفواصل والأسطر داخل النص، وياخذ جداول العرض بس", () => {
    expect(parseCsv('id,name\n1,"عطر, ورد"\n2,"سطر\nثاني"')).toEqual([
      { id: "1", name: "عطر, ورد" },
      { id: "2", name: "سطر\nثاني" },
    ]);
    const catalog = normalizeBackupTables({
      categories: [{ id: "c1", name: "عطور", slug: "perfumes", image: "null", parent_id: "null", sort_order: "0", is_active: "true" }],
      products: [
        {
          id: "p1",
          name: "عطر",
          slug: "perfume",
          description: "",
          category_id: "c1",
          status: "active",
          is_featured: "false",
          tags: "[]",
          created_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
      productImages: [{ id: "i1", product_id: "p1", url: imageUrl, sort_order: "0" }],
      variants: [
        { id: "v1", product_id: "p1", name: "", sku: "null", barcode: "null", price: "50", sale_price: "null", sale_ends_at: "null", sort_order: "0", is_available: "true" },
      ],
      regions: [{ id: "r1", name: "الغربية", sort_order: "0" }],
      cities: [{ id: "city1", region_id: "r1", name: "طرابلس", delivery_fee: "10", delivery_time: "يوم", sort_order: "0", is_active: "true" }],
      banners: [],
      settings: [
        { key: "whatsapp", value: "" },
        { key: "pay_sadad", value: "0" },
        { key: "secret", value: "ما يطلعش" },
      ],
      orders: [{ customer_name: "ما يتقراش" }],
    });
    expect(catalog.products).toHaveLength(1);
    expect(catalog.settings).toEqual({ whatsapp: "", pay_sadad: "0" });
    expect(JSON.stringify(catalog)).not.toContain("ما يتقراش");
  });
});

describe("generateCatalog وcheckCatalog", () => {
  it("defer يخلي الصورة معلقة والفحص الصارم يوقفها", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "taj-catalog-"));
    const out = path.join(dir, "public/catalog.json");
    const catalog = await generateCatalog({ catalog: source(), out, imagesDir: path.join(dir, "public/catalog-images"), imagesMode: "defer" });
    expect(catalog.counts).toMatchObject({ products: 1, uniqueImages: 1, pendingImages: 1 });
    await expect(checkCatalog({ catalogPath: out, publicDir: path.join(dir, "public"), allowRemoteImages: true })).resolves.toMatchObject({
      localImageFiles: 0,
    });
    await expect(checkCatalog({ catalogPath: out, publicDir: path.join(dir, "public") })).rejects.toThrow(/مازال فيه صور/);
  });

  it("ينزل الصورة مرة، يصغرها، ويبدل الرابط لمحلي", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "taj-catalog-"));
    const bytes = await png();
    const fetchImpl = vi.fn(async () => new Response(bytes, { headers: { "content-type": "image/png", "content-length": String(bytes.length) } }));
    const out = path.join(dir, "public/catalog.json");
    const imageManifestPath = path.join(dir, "catalog-images.json");
    const catalog = await generateCatalog({
      catalog: source(),
      out,
      imagesDir: path.join(dir, "public/catalog-images"),
      fetchImpl,
      imageManifestPath,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    // إعادة التوليد بنفس الصورة ما تنزلهاش من Supabase من جديد (حصة cached egress)
    await generateCatalog({ catalog: source(), out, imagesDir: path.join(dir, "public/catalog-images"), fetchImpl, imageManifestPath });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(catalog.products[0].images[0].src).toMatch(/^\/catalog-images\/[a-z0-9-]+\.webp$/);
    expect(catalog.products[0].images[0].thumb).toMatch(/-thumb\.webp$/);
    await expect(checkCatalog({ catalogPath: out, publicDir: path.join(dir, "public") })).resolves.toMatchObject({ localImageFiles: 2 });
    expect(await readFile(out, "utf8")).not.toContain("supabase.co/storage");

    await rm(path.join(dir, "public/catalog-images"), { recursive: true, force: true });
    const rebuildFetch = vi.fn(async () => new Response(bytes, { headers: { "content-type": "image/png", "content-length": String(bytes.length) } }));
    await expect(
      materializeCatalogImages({ catalogPath: out, imagesDir: path.join(dir, "public/catalog-images"), imageManifestPath, fetchImpl: rebuildFetch }),
    ).resolves.toMatchObject({ total: 1, skipped: 0, downloaded: 1 });
    expect(rebuildFetch).toHaveBeenCalledTimes(1);
    await expect(
      materializeCatalogImages({ catalogPath: out, imagesDir: path.join(dir, "public/catalog-images"), imageManifestPath, fetchImpl: rebuildFetch }),
    ).resolves.toMatchObject({ total: 1, skipped: 1, downloaded: 0 });
    expect(rebuildFetch).toHaveBeenCalledTimes(1);
  });

  it("إعادة التوليد بلا تغيير ما تكتبش ملف جديد، باش المزامنة الاحتياطية ما تنشرش فاضي", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "taj-catalog-"));
    const out = path.join(dir, "public/catalog.json");
    await generateCatalog({ catalog: source(), out, imagesMode: "defer", generatedAt: "2027-01-02T00:00:00Z" });
    const first = await readFile(out, "utf8");
    await generateCatalog({ catalog: source(), out, imagesMode: "defer", generatedAt: "2027-01-02T01:00:00Z" });
    expect(await readFile(out, "utf8")).toBe(first);
  });

  it("يرفض صورة خارجية وHTML متنكر كصورة ونزول كبير في الأعداد", async () => {
    expect(() => assertAllowedImageUrl("https://example.com/a.jpg")).toThrow(/خارج مخزن تاج/);
    const dir = await mkdtemp(path.join(tmpdir(), "taj-catalog-"));
    const fetchImpl = vi.fn(async () => new Response("<html>no</html>", { headers: { "content-type": "text/html" } }));
    await expect(
      generateCatalog({ catalog: source(), out: path.join(dir, "public/catalog.json"), imagesDir: path.join(dir, "public/catalog-images"), fetchImpl }),
    ).rejects.toThrow(/مش صورة/);

    const out = path.join(dir, "public/catalog.json");
    await writeFile(out, JSON.stringify({ counts: { products: 10, categories: 1, variants: 1, uniqueImages: 1 } }));
    await expect(generateCatalog({ catalog: source(), out, imagesMode: "defer" })).rejects.toThrow(/نزل أكثر من 20%/);
  });
});
