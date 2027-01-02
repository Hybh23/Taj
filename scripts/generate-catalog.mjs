// نولدوا كتالوج المتجر الثابت وصوره من Supabase، باش الزبون ما يعتمدش على حصة التحميل.
// المصدر يا get_catalog بالمفتاح العام، يا نسخة احتياطية منقحة على الجهاز. ما فيش service_role هني أبداً.
// لو نقصت بيانات ولا صورة، نوقفوا وما نبدلوش آخر كتالوج سليم.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const SUPABASE_URL = "https://rcpghunnlugypdubmgkz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ByLZdv85O27GaUcDnYxivA_q3zyfoEn";
const SETTING_KEYS = ["whatsapp", "phone", "address", "instagram", "facebook", "pay_sadad", "pay_edfali", "pay_local_card"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_ASSET_BYTES = 25 * 1024 * 1024;

function fail(message) {
  throw new Error(message);
}
function isRecord(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function record(v, label) {
  if (!isRecord(v)) fail(`${label} مش بالشكل المتوقع`);
  return v;
}
function list(v, label) {
  if (!Array.isArray(v)) fail(`${label} لازم تكون قائمة`);
  return v;
}
function clean(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return !s || s === "null" ? null : s;
}
function text(v, fallback = "") {
  return clean(v) ?? fallback;
}
function required(v, label) {
  const s = clean(v);
  if (!s) fail(`${label} ناقص`);
  return s;
}
function number(v, label, fallback = 0) {
  if (v === null || v === undefined || v === "" || v === "null") return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) fail(`${label} مش رقم`);
  return n;
}
function nullableNumber(v, label) {
  if (v === null || v === undefined || v === "" || v === "null") return null;
  return number(v, label);
}
function boolean(v, fallback = false) {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "t" || v === "1") return true;
  if (v === "false" || v === "f" || v === "0") return false;
  return fallback;
}
function imageValue(v) {
  if (isRecord(v)) {
    const src = clean(v.src);
    if (src) return { src, thumb: clean(v.thumb) ?? src };
    return null;
  }
  return clean(v);
}
function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}
function sortByOrder(a, b) {
  return a.sortOrder - b.sortOrder || String(a.id).localeCompare(String(b.id));
}

/** CSV متاع Supabase فيه فواصل وأسطر داخل النصوص، فما ينفعش split ساهل */
export function parseCsv(input) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const s = String(input).replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (quoted) fail("ملف CSV مش مقفل صح");
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((c) => c !== ""));
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

function settingsFrom(v) {
  const out = {};
  if (Array.isArray(v)) {
    for (const row of v) if (isRecord(row) && SETTING_KEYS.includes(row.key)) out[row.key] = text(row.value);
  } else if (isRecord(v)) {
    for (const key of SETTING_KEYS) if (typeof v[key] === "string") out[key] = v[key];
  }
  return out;
}

function normalizeVariant(v) {
  const o = record(v, "خيار منتج");
  const basePrice = number(o.basePrice ?? o.price, "سعر الخيار");
  if (basePrice < 0) fail("سعر الخيار ما يصلحش يكون سالب");
  const salePrice = nullableNumber(o.salePrice ?? o.sale_price, "سعر التخفيض");
  const saleEndsAt = clean(o.saleEndsAt ?? o.sale_ends_at);
  const stock =
    o.stock !== undefined ? Math.max(0, Math.trunc(number(o.stock, "المخزون"))) : boolean(o.is_available, true) ? 20 : 0;
  const activeSale = salePrice !== null && salePrice < basePrice && (!saleEndsAt || Date.parse(saleEndsAt) > Date.now());
  const price = activeSale ? salePrice : basePrice;
  return {
    id: required(o.id, "رقم الخيار"),
    name: text(o.name),
    sku: clean(o.sku),
    barcode: clean(o.barcode),
    basePrice,
    salePrice,
    saleEndsAt,
    price,
    compareAt: price < basePrice ? basePrice : null,
    stock,
    sortOrder: number(o.sortOrder ?? o.sort_order, "ترتيب الخيار"),
  };
}

function validateCatalogShape(catalog) {
  if (!catalog.categories.length) fail("الكتالوج من غير أقسام، وقفنا");
  if (!catalog.products.length) fail("الكتالوج من غير منتجات، وقفنا");
  const categoryIds = new Set(catalog.categories.map((c) => c.id));
  if (categoryIds.size !== catalog.categories.length) fail("فيه قسم مكرر في الكتالوج");
  if (new Set(catalog.categories.map((c) => c.slug)).size !== catalog.categories.length) fail("فيه رابط قسم مكرر");
  if (new Set(catalog.products.map((p) => p.id)).size !== catalog.products.length) fail("فيه منتج مكرر في الكتالوج");
  if (new Set(catalog.products.map((p) => p.slug)).size !== catalog.products.length) fail("فيه رابط منتج مكرر");
  const variants = catalog.products.flatMap((p) => p.variants);
  if (!variants.length) fail("الكتالوج من غير خيارات منتجات، وقفنا");
  if (new Set(variants.map((v) => v.id)).size !== variants.length) fail("فيه خيار مكرر في الكتالوج");
  for (const c of catalog.categories) if (c.parentId && !categoryIds.has(c.parentId)) fail("فيه قسم أبوه مش موجود");
  for (const p of catalog.products) {
    if (!categoryIds.has(p.categoryId)) fail("فيه منتج قسمه مش موجود");
    if (!p.variants.length) fail("فيه منتج من غير خيارات");
  }
  return catalog;
}

function withCounts(catalog, pendingImages = 0) {
  const refs = collectImageRefs(catalog);
  catalog.counts = {
    banners: catalog.banners.length,
    categories: catalog.categories.length,
    products: catalog.products.length,
    variants: catalog.products.reduce((n, p) => n + p.variants.length, 0),
    imageRefs: refs.total,
    uniqueImages: refs.unique.length,
    deliveryRegions: catalog.delivery.length,
    cities: catalog.delivery.reduce((n, r) => n + r.cities.length, 0),
    pendingImages,
  };
  return catalog;
}

/** شكل get_catalog أو fixture، قبل ما نبدلوا روابط الصور لملفات Cloudflare */
export function normalizeSourceCatalog(input, source = "get_catalog") {
  const root = record(input, "الكتالوج");
  if (root.version !== 1) fail("نسخة الكتالوج مش معروفة");
  const categories = list(root.categories, "الأقسام").map((v) => {
    const o = record(v, "قسم");
    return {
      id: required(o.id, "رقم القسم"),
      name: required(o.name, "اسم القسم"),
      slug: required(o.slug, "رابط القسم"),
      image: imageValue(o.image),
      parentId: clean(o.parentId ?? o.parent_id),
      sortOrder: number(o.sortOrder ?? o.sort_order, "ترتيب القسم"),
      isActive: boolean(o.isActive ?? o.is_active, true),
    };
  });
  const products = list(root.products, "المنتجات").map((v) => {
    const o = record(v, "منتج");
    let tags = o.tags ?? [];
    if (typeof tags === "string") {
      try {
        tags = JSON.parse(tags);
      } catch {
        tags = tags.split(",").map((t) => t.trim()).filter(Boolean);
      }
    }
    return {
      id: required(o.id, "رقم المنتج"),
      name: required(o.name, "اسم المنتج"),
      slug: required(o.slug, "رابط المنتج"),
      description: text(o.description),
      categoryId: required(o.categoryId ?? o.category_id, "قسم المنتج"),
      tags: list(tags, "وسوم المنتج").map((t) => required(t, "وسم")),
      isFeatured: boolean(o.isFeatured ?? o.is_featured),
      createdAt: required(o.createdAt ?? o.created_at, "تاريخ المنتج"),
      updatedAt: required(o.updatedAt ?? o.updated_at, "تاريخ تعديل المنتج"),
      images: list(o.images ?? [], "صور المنتج").map(imageValue).filter(Boolean),
      variants: list(o.variants, "خيارات المنتج").map(normalizeVariant).sort(sortByOrder),
    };
  });
  const banners = list(root.banners ?? [], "الإعلانات").map((v) => {
    const o = record(v, "إعلان");
    return {
      id: required(o.id, "رقم الإعلان"),
      title: text(o.title),
      subtitle: text(o.subtitle),
      image: imageValue(o.image),
      link: clean(o.link),
      bgColor: text(o.bgColor ?? o.bg_color, "#F4ECE4"),
      sortOrder: number(o.sortOrder ?? o.sort_order, "ترتيب الإعلان"),
    };
  }).sort(sortByOrder);
  const delivery = list(root.delivery ?? [], "التوصيل").map((v) => {
    const o = record(v, "منطقة توصيل");
    return {
      name: required(o.name, "اسم منطقة التوصيل"),
      cities: list(o.cities, "مدن التوصيل").map((cv) => {
        const c = record(cv, "مدينة");
        return {
          id: required(c.id, "رقم المدينة"),
          name: required(c.name, "اسم المدينة"),
          fee: number(c.fee ?? c.delivery_fee, "رسوم التوصيل"),
          time: text(c.time ?? c.delivery_time),
        };
      }),
    };
  });
  return validateCatalogShape({
    version: 1,
    generatedAt: clean(root.generatedAt) ?? new Date().toISOString(),
    source,
    fixture: boolean(root.fixture) || undefined,
    settings: settingsFrom(root.settings),
    banners,
    categories,
    products,
    delivery,
  });
}

/** النسخة الاحتياطية فيها جداول حساسة مرات؛ هني ناخذوا جداول العرض بس ونرمي الباقي من غير ما نقروه */
export function normalizeBackupTables(tables) {
  const categoriesAll = list(tables.categories, "أقسام النسخة الاحتياطية");
  const productsAll = list(tables.products, "منتجات النسخة الاحتياطية").filter((p) => text(p.status, "active") === "active");
  const productIds = new Set(productsAll.map((p) => String(p.id)));
  const imagesByProduct = new Map();
  for (const row of list(tables.productImages ?? tables.product_images ?? [], "صور النسخة الاحتياطية")) {
    if (!productIds.has(String(row.product_id))) continue;
    const arr = imagesByProduct.get(String(row.product_id)) ?? [];
    arr.push(row);
    imagesByProduct.set(String(row.product_id), arr);
  }
  const variantsByProduct = new Map();
  for (const row of list(tables.variants ?? tables.product_variants ?? [], "خيارات النسخة الاحتياطية")) {
    if (!productIds.has(String(row.product_id))) continue;
    const arr = variantsByProduct.get(String(row.product_id)) ?? [];
    arr.push(row);
    variantsByProduct.set(String(row.product_id), arr);
  }

  const categoryById = new Map(categoriesAll.map((c) => [String(c.id), c]));
  const relevant = new Set();
  for (const c of categoriesAll) if (boolean(c.is_active, true)) relevant.add(String(c.id));
  for (const p of productsAll) relevant.add(String(p.category_id));
  for (const id of [...relevant]) {
    let parent = clean(categoryById.get(id)?.parent_id);
    while (parent) {
      relevant.add(parent);
      parent = clean(categoryById.get(parent)?.parent_id);
    }
  }
  const categories = categoriesAll
    .filter((c) => relevant.has(String(c.id)))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      image: c.image,
      parentId: c.parent_id,
      sortOrder: c.sort_order,
      isActive: c.is_active,
    }));

  const products = productsAll
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      categoryId: p.category_id,
      tags: p.tags,
      isFeatured: p.is_featured,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      images: (imagesByProduct.get(String(p.id)) ?? [])
        .sort((a, b) => number(a.sort_order, "ترتيب الصورة") - number(b.sort_order, "ترتيب الصورة") || String(a.id).localeCompare(String(b.id)))
        .map((i) => i.url),
      variants: variantsByProduct.get(String(p.id)) ?? [],
    }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || String(a.id).localeCompare(String(b.id)));

  const cities = list(tables.cities ?? [], "مدن النسخة الاحتياطية").filter((c) => boolean(c.is_active, true));
  const delivery = list(tables.regions ?? [], "مناطق النسخة الاحتياطية")
    .sort((a, b) => number(a.sort_order, "ترتيب المنطقة") - number(b.sort_order, "ترتيب المنطقة"))
    .map((r) => ({
      name: r.name,
      cities: cities
        .filter((c) => String(c.region_id) === String(r.id))
        .sort((a, b) => number(a.sort_order, "ترتيب المدينة") - number(b.sort_order, "ترتيب المدينة") || String(a.name).localeCompare(String(b.name), "ar"))
        .map((c) => ({ id: c.id, name: c.name, fee: c.delivery_fee, time: c.delivery_time })),
    }))
    .filter((r) => r.cities.length);

  return normalizeSourceCatalog(
    {
      version: 1,
      generatedAt: new Date().toISOString(),
      settings: tables.settings,
      banners: list(tables.banners ?? [], "إعلانات النسخة الاحتياطية").filter((b) => boolean(b.is_active, true)),
      categories,
      products,
      delivery,
    },
    "backup",
  );
}

export function collectImageRefs(catalog) {
  const refs = [];
  for (const b of catalog.banners) if (b.image) refs.push(typeof b.image === "string" ? b.image : b.image.src);
  for (const c of catalog.categories) if (c.image) refs.push(typeof c.image === "string" ? c.image : c.image.src);
  for (const p of catalog.products) for (const i of p.images) refs.push(typeof i === "string" ? i : i.src);
  return { total: refs.length, unique: [...new Set(refs)] };
}

export function assertAllowedImageUrl(value, { allowExternal = false } = {}) {
  let url;
  try {
    url = new URL(value);
  } catch {
    fail("فيه رابط صورة مش صحيح");
  }
  if (url.protocol !== "https:" || url.username || url.password) fail("روابط الصور لازم تكون https ومن غير بيانات دخول");
  const supabase = url.hostname === "rcpghunnlugypdubmgkz.supabase.co" && url.pathname.startsWith("/storage/v1/object/public/images/");
  if (!supabase && !allowExternal) fail("فيه صورة خارج مخزن تاج؛ وقفنا قبل ما نجلبوها");
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(url.hostname)) fail("رابط صورة محلي ما يتجلبش");
  return url;
}

async function readLimited(response) {
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > MAX_IMAGE_BYTES) fail("فيه صورة أكبر من الحد المسموح");
  if (!response.body) fail("الصورة رجعت فاضية");
  const chunks = [];
  let total = 0;
  for await (const chunk of response.body) {
    total += chunk.byteLength;
    if (total > MAX_IMAGE_BYTES) fail("فيه صورة أكبر من الحد المسموح");
    chunks.push(Buffer.from(chunk));
  }
  if (!total) fail("الصورة رجعت فاضية");
  return Buffer.concat(chunks);
}

async function fetchImage(urlValue, { fetchImpl, allowExternal }) {
  let current = assertAllowedImageUrl(urlValue, { allowExternal }).href;
  for (let hop = 0; hop <= 3; hop++) {
    const res = await fetchImpl(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
      headers: { accept: "image/jpeg,image/png,image/webp,image/gif,image/avif" },
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const next = res.headers.get("location");
      if (!next || hop === 3) fail("تحويلات الصورة ما كملتش صح");
      current = assertAllowedImageUrl(new URL(next, current).href, { allowExternal }).href;
      continue;
    }
    if (!res.ok) fail(`تنزيل صورة فشل برمز ${res.status}`);
    const type = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(type)) fail("ملف الصورة مش صورة معروفة");
    return { bytes: await readLimited(res), contentType: type, status: res.status };
  }
  fail("تحويلات الصورة ما كملتش صح");
}

async function processImage(bytes, sourceRef, imagesDir) {
  const { default: sharp } = await import("sharp");
  const meta = await sharp(bytes, { failOn: "warning", limitInputPixels: 40_000_000 }).metadata();
  if (!["jpeg", "png", "webp", "gif", "avif"].includes(meta.format) || !meta.width || !meta.height) fail("ملف الصورة مش صورة معروفة");
  if ((meta.pages ?? 1) > 1) fail("فيه صورة متحركة؛ وقفنا باش ما تتكسرش في التحويل");
  const base = `${sha256(sourceRef).slice(0, 12)}-${sha256(bytes).slice(0, 16)}`;
  const fullName = `${base}.webp`;
  const thumbName = `${base}-thumb.webp`;
  const full = await sharp(bytes, { failOn: "warning", limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const thumb = await sharp(bytes, { failOn: "warning", limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
  const outputs = {};
  for (const [key, name, data] of [["full", fullName, full], ["thumb", thumbName, thumb]]) {
    if (data.byteLength > MAX_ASSET_BYTES) fail("صورة بعد التصغير أكبر من حد Cloudflare");
    const check = await sharp(data).metadata();
    if (check.format !== "webp" || !check.width || !check.height) fail("الصورة بعد التصغير ما تقرتش صح");
    await writeAtomic(path.join(imagesDir, name), data);
    outputs[key] = { bytes: data.byteLength, sha256: sha256(data), width: check.width, height: check.height };
  }
  return {
    src: `/catalog-images/${fullName}`,
    thumb: `/catalog-images/${thumbName}`,
    original: { bytes: bytes.byteLength, sha256: sha256(bytes), format: meta.format, width: meta.width, height: meta.height, pages: meta.pages ?? 1 },
    full: outputs.full,
    thumbInfo: outputs.thumb,
  };
}

async function writeAtomic(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(tmp, data);
  await rename(tmp, file);
}

/** المزامنة تشتغل كل ساعة احتياطياً: لو الكتالوج نفسه ما تبدلش إلا في وقت التوليد،
 *  ما نكتبوش الملف من جديد، باش ما يصيرش نشر فاضي كل مرة */
async function writeJsonIfChanged(file, value) {
  const strip = (v) => {
    const copy = { ...v };
    delete copy.generatedAt;
    return JSON.stringify(copy);
  };
  try {
    const old = JSON.parse(await readFile(file, "utf8"));
    if (strip(old) === strip(value)) return false;
  } catch {
    // ما فيش ملف قديم سليم: نكتبوا الجديد
  }
  await writeAtomic(file, `${JSON.stringify(value, null, 2)}\n`);
  return true;
}

function replaceImages(catalog, map) {
  const swap = (image) => {
    if (!image) return null;
    const src = typeof image === "string" ? image : image.src;
    return map.get(src) ?? image;
  };
  for (const b of catalog.banners) b.image = swap(b.image);
  for (const c of catalog.categories) c.image = swap(c.image);
  for (const p of catalog.products) p.images = p.images.map(swap);
}

async function existingCounts(out) {
  if (!existsSync(out)) return null;
  try {
    const old = JSON.parse(await readFile(out, "utf8"));
    return old.counts ?? null;
  } catch {
    return null;
  }
}

function assertNoLargeDrop(oldCounts, catalog, allowLargeDrop) {
  if (!oldCounts || allowLargeDrop) return;
  const next = {
    products: catalog.products.length,
    categories: catalog.categories.length,
    variants: catalog.products.reduce((n, p) => n + p.variants.length, 0),
    uniqueImages: collectImageRefs(catalog).unique.length,
  };
  for (const [key, value] of Object.entries(next)) {
    const before = Number(oldCounts[key] || 0);
    if (before > 0 && value < before * 0.8) fail(`عدد ${key} نزل أكثر من 20%؛ وقفنا قبل النشر`);
  }
}

export async function generateCatalog({
  catalog,
  out = path.join(PUBLIC_DIR, "catalog.json"),
  imagesDir = path.join(PUBLIC_DIR, "catalog-images"),
  imagesMode = "download",
  allowExternalImages = false,
  allowLargeDrop = false,
  fetchImpl = fetch,
  fixtureDir = null,
  imageManifestPath = null,
  generatedAt = new Date().toISOString(),
} = {}) {
  if (!catalog) fail("ما فيش كتالوج نولدوه");
  const next = structuredClone(catalog);
  next.generatedAt = generatedAt;
  validateCatalogShape(next);
  await assertNoLargeDrop(await existingCounts(out), next, allowLargeDrop);

  const refs = collectImageRefs(next).unique;
  const map = new Map();
  const imageManifest = [];
  let pendingImages = 0;
  if (imagesMode === "defer") {
    pendingImages = refs.length;
    for (const ref of refs) {
      if (!next.fixture) assertAllowedImageUrl(ref, { allowExternal: allowExternalImages });
      map.set(ref, { src: ref, thumb: ref });
    }
  } else if (imagesMode === "download") {
    await mkdir(imagesDir, { recursive: true });
    // كل تنزيل من Supabase ياكل من حصة cached egress اللي سكرت المتجر أصلاً،
    // فالصورة اللي رابطها ما تبدلش وبصمتها موثقة في القائمة ما تتنزلش من جديد.
    // الصورة الجديدة ولا المتغيرة رابطها جديد (رفع جديد في اللوحة)، فهي بس اللي تتنزل.
    const known = new Map();
    if (imageManifestPath && !next.fixture) {
      try {
        const old = JSON.parse(await readFile(imageManifestPath, "utf8"));
        for (const entry of old.images ?? []) {
          if (entry?.source && entry?.src && entry?.thumb && entry?.original?.sha256) known.set(entry.source, entry);
        }
      } catch {
        // ما فيش قائمة قديمة سليمة: ننزلوا الكل مرة وحدة
      }
    }
    let index = 0;
    async function worker() {
      while (index < refs.length) {
        const ref = refs[index++];
        const reused = known.get(ref);
        if (reused) {
          map.set(ref, { src: reused.src, thumb: reused.thumb });
          imageManifest.push(reused);
          continue;
        }
        let bytes;
        let contentType = null;
        let status = null;
        if (next.fixture) {
          if (!fixtureDir) fail("صور التجربة تحتاج مجلدها");
          const file = path.resolve(fixtureDir, ref);
          if (!file.startsWith(path.resolve(fixtureDir) + path.sep)) fail("مسار صورة التجربة برا مجلدها");
          bytes = await readFile(file);
          if (bytes.byteLength > MAX_IMAGE_BYTES) fail("صورة التجربة أكبر من الحد");
        } else {
          ({ bytes, contentType, status } = await fetchImage(ref, { fetchImpl, allowExternal: allowExternalImages }));
        }
        const processed = await processImage(bytes, ref, imagesDir);
        map.set(ref, { src: processed.src, thumb: processed.thumb });
        imageManifest.push({
          source: ref,
          src: processed.src,
          thumb: processed.thumb,
          status,
          contentType,
          original: processed.original,
          full: processed.full,
          thumbInfo: processed.thumbInfo,
        });
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, refs.length || 1) }, worker));
  } else fail("طريقة الصور مش معروفة");

  replaceImages(next, map);
  withCounts(next, pendingImages);
  if (imageManifestPath && imagesMode === "download") {
    imageManifest.sort((a, b) => a.source.localeCompare(b.source));
    await writeJsonIfChanged(imageManifestPath, { version: 1, generatedAt, images: imageManifest });
  }
  await writeJsonIfChanged(out, next);
  return next;
}

/** وقت البناء نرجعوا ملفات الصور من manifest موثق بالبصمة، والزبون ياخذها من Cloudflare بس */
export async function materializeCatalogImages({
  catalogPath = path.join(PUBLIC_DIR, "catalog.json"),
  imagesDir = path.join(PUBLIC_DIR, "catalog-images"),
  imageManifestPath = path.join(ROOT, "catalog-images.json"),
  allowExternalImages = false,
  fetchImpl = fetch,
} = {}) {
  const catalog = normalizeSourceCatalog(JSON.parse(await readFile(catalogPath, "utf8")), "check");
  if (catalog.fixture) fail("كتالوج التجربة ما تتبناش صوره للإنتاج");
  const manifest = record(JSON.parse(await readFile(imageManifestPath, "utf8")), "قائمة الصور");
  if (manifest.version !== 1) fail("نسخة قائمة الصور مش معروفة");
  const entries = list(manifest.images, "صور القائمة").map((v) => record(v, "صورة في القائمة"));
  const catalogRefs = new Set();
  const allImages = [];
  for (const b of catalog.banners) if (b.image) allImages.push(b.image);
  for (const c of catalog.categories) if (c.image) allImages.push(c.image);
  for (const p of catalog.products) allImages.push(...p.images);
  for (const image of allImages) {
    const obj = typeof image === "string" ? { src: image, thumb: image } : image;
    catalogRefs.add(obj.src);
    catalogRefs.add(obj.thumb);
  }
  const manifestRefs = new Set(entries.flatMap((e) => [e.src, e.thumb]));
  if (catalogRefs.size !== manifestRefs.size || [...catalogRefs].some((ref) => !manifestRefs.has(ref))) {
    fail("قائمة الصور مش مطابقة للكتالوج؛ وقفنا قبل البناء");
  }
  await mkdir(imagesDir, { recursive: true });
  let index = 0;
  let skipped = 0;
  let downloaded = 0;
  let regeneratedDifferent = 0;
  async function worker() {
    while (index < entries.length) {
      const entry = entries[index++];
      const local = [
        [entry.src, entry.full],
        [entry.thumb, entry.thumbInfo],
      ];
      let present = true;
      for (const [ref, info] of local) {
        if (!/^\/catalog-images\/[a-z0-9-]+\.webp$/.test(ref) || !info?.sha256) fail("قائمة الصور فيها مسار ولا بصمة ناقصة");
        const file = path.join(imagesDir, path.basename(ref));
        if (!existsSync(file) || sha256(await readFile(file)) !== info.sha256) present = false;
      }
      if (present) {
        skipped++;
        continue;
      }
      const { bytes, contentType } = await fetchImage(entry.source, { fetchImpl, allowExternal: allowExternalImages });
      if (sha256(bytes) !== entry.original?.sha256 || bytes.byteLength !== entry.original?.bytes) fail("صورة الأصل تبدلت على بصمتها؛ وقفنا قبل البناء");
      if (entry.contentType && contentType !== entry.contentType) fail("نوع صورة الأصل تبدل؛ وقفنا قبل البناء");
      const processed = await processImage(bytes, entry.source, imagesDir);
      if (processed.src !== entry.src || processed.thumb !== entry.thumb) fail("اسم الصورة المولدة مش مطابق للقائمة");
      if (processed.full.sha256 !== entry.full.sha256 || processed.thumbInfo.sha256 !== entry.thumbInfo.sha256) regeneratedDifferent++;
      downloaded++;
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, entries.length || 1) }, worker));
  return { total: entries.length, skipped, downloaded, regeneratedDifferent };
}

export async function checkCatalog({
  catalogPath = path.join(PUBLIC_DIR, "catalog.json"),
  publicDir = PUBLIC_DIR,
  allowFixture = false,
  allowRemoteImages = false,
} = {}) {
  if (!existsSync(catalogPath)) fail("public/catalog.json مش موجود");
  const catalog = normalizeSourceCatalog(JSON.parse(await readFile(catalogPath, "utf8")), "check");
  if (catalog.fixture && !allowFixture) fail("الكتالوج هذا للتجربة بس، ما يتنشرش");
  const refs = collectImageRefs(catalog);
  const localFiles = new Set();
  for (const ref of refs.unique) {
    if (/^https:\/\//.test(ref)) {
      if (!allowRemoteImages) fail("مازال فيه صور على Supabase؛ ما ندمجوش قبل ما تركب على Cloudflare");
      continue;
    }
    if (!/^\/catalog-images\/[a-z0-9-]+\.webp$/.test(ref)) fail("فيه مسار صورة برا قائمة السماح");
    localFiles.add(ref);
  }
  // المصغرات روابط ثانية في الملف، وكلها لازم تكون موجودة حتى لو ما هيش src
  const allImages = [];
  for (const b of catalog.banners) if (b.image) allImages.push(b.image);
  for (const c of catalog.categories) if (c.image) allImages.push(c.image);
  for (const p of catalog.products) allImages.push(...p.images);
  for (const image of allImages) {
    const obj = typeof image === "string" ? { src: image, thumb: image } : image;
    for (const ref of [obj.src, obj.thumb]) {
      if (/^https:\/\//.test(ref)) continue;
      if (!/^\/catalog-images\/[a-z0-9-]+\.webp$/.test(ref)) fail("فيه مسار مصغرة برا قائمة السماح");
      localFiles.add(ref);
    }
  }
  for (const ref of localFiles) {
    const file = path.join(publicDir, ref.slice(1));
    if (!existsSync(file)) fail("فيه صورة في الكتالوج وملفها مش موجود");
    const info = await stat(file);
    if (!info.size || info.size > MAX_ASSET_BYTES) fail("فيه ملف صورة فاضي ولا أكبر من حد Cloudflare");
  }
  const computed = withCounts(structuredClone(catalog), allowRemoteImages ? refs.unique.filter((r) => /^https:\/\//.test(r)).length : 0).counts;
  const saved = JSON.parse(await readFile(catalogPath, "utf8")).counts;
  if (saved) {
    for (const key of ["banners", "categories", "products", "variants", "imageRefs", "uniqueImages", "cities"]) {
      if (Number(saved[key]) !== Number(computed[key])) fail(`عدد ${key} في الكتالوج مش مطابق للبيانات`);
    }
  }
  return { catalog, counts: computed, localImageFiles: localFiles.size };
}

async function fetchGetCatalog(fetchImpl = fetch) {
  const url = process.env.SUPABASE_URL || SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY;
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) fail("رابط Supabase مش صحيح");
  if (!key.startsWith("sb_publishable_")) fail("المفتاح لازم يكون العام بس");
  const res = await fetchImpl(`${url.replace(/\/$/, "")}/rest/v1/rpc/get_catalog`, {
    method: "POST",
    signal: AbortSignal.timeout(30_000),
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", accept: "application/json" },
    body: "{}",
  });
  if (!res.ok) fail(`get_catalog رجعت رمز ${res.status}؛ تأكدوا إن SQL تشغل والقيد انفك`);
  return normalizeSourceCatalog(await res.json(), "get_catalog");
}

async function readBackupDir(dir) {
  const names = {
    categories: "categories.csv",
    products: "products.csv",
    productImages: "product_images.csv",
    variants: "product_variants.csv",
    regions: "regions.csv",
    cities: "cities.csv",
    banners: "banners.csv",
    settings: "settings.csv",
  };
  const tables = {};
  for (const [key, file] of Object.entries(names)) tables[key] = parseCsv(await readFile(path.join(dir, file), "utf8"));
  return normalizeBackupTables(tables);
}

function parseArgs(argv) {
  const args = { imagesMode: "download" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check") args.check = true;
    else if (a === "--allow-external-images") args.allowExternalImages = true;
    else if (a === "--allow-large-drop") args.allowLargeDrop = true;
    else if (a === "--allow-remote-images") args.allowRemoteImages = true;
    else if (a === "--allow-fixture") args.allowFixture = true;
    else if (a === "--materialize-images") args.materializeImages = true;
    else if (a.startsWith("--")) args[a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = argv[++i];
    else fail(`خيار مش معروف: ${a}`);
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const out = args.out ? path.resolve(args.out) : path.join(PUBLIC_DIR, "catalog.json");
  const imagesDir = args.imagesDir ? path.resolve(args.imagesDir) : path.join(PUBLIC_DIR, "catalog-images");
  if (args.materializeImages) {
    const result = await materializeCatalogImages({
      catalogPath: out,
      imagesDir,
      imageManifestPath: args.imageManifest ? path.resolve(args.imageManifest) : path.join(ROOT, "catalog-images.json"),
      allowExternalImages: !!args.allowExternalImages,
    });
    console.log(`صور الكتالوج جاهزة: ${JSON.stringify(result)}`);
    return result;
  }
  if (args.check) {
    const result = await checkCatalog({
      catalogPath: out,
      publicDir: args.publicDir ? path.resolve(args.publicDir) : PUBLIC_DIR,
      allowFixture: !!args.allowFixture,
      allowRemoteImages: !!args.allowRemoteImages,
    });
    console.log(`الكتالوج سليم: ${JSON.stringify(result.counts)}، ملفات صور محلية ${result.localImageFiles}`);
    return result;
  }

  let catalog;
  let fixtureDir = null;
  if (args.backupDir) catalog = await readBackupDir(path.resolve(args.backupDir));
  else if (args.backupJson) catalog = normalizeBackupTables(JSON.parse(await readFile(path.resolve(args.backupJson), "utf8")));
  else if (args.fixture) {
    const file = path.resolve(args.fixture);
    fixtureDir = path.dirname(file);
    catalog = normalizeSourceCatalog(JSON.parse(await readFile(file, "utf8")), "fixture");
    if (!catalog.fixture) fail("ملف التجربة لازم يكون موسوم fixture");
  } else catalog = await fetchGetCatalog();

  const result = await generateCatalog({
    catalog,
    out,
    imagesDir,
    imagesMode: args.images || args.imagesMode,
    allowExternalImages: !!args.allowExternalImages,
    allowLargeDrop: !!args.allowLargeDrop,
    fixtureDir,
    imageManifestPath: args.imageManifest ? path.resolve(args.imageManifest) : path.join(ROOT, "catalog-images.json"),
  });
  console.log(`تولد الكتالوج: ${JSON.stringify(result.counts)}`);
  if (result.counts.pendingImages) console.log("الصور مازالت روابط Supabase؛ الفحص الصارم حيوقف الدمج لين تركب محلياً.");
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  });
}
