// كتالوج المتجر الثابت اللي يطلع من scripts/generate-catalog.mjs وينحط في public/catalog.json.
// هني نقروه مرة وحدة في الزيارة، ونرجعوا نفس شكل الدوال القديمة باش الصفحات ما تتبدلش.
// الطلبات والدفع ولوحة التحكم يقعدوا على Supabase؛ هذا للعرض بس، والسعر النهائي ديما من قاعدة البيانات.

import { texts } from "@/texts";
import type { BannerDTO, CategoryDTO, ProductCardDTO, StoreSettings } from "./types";

export type CatalogImage = { src: string; thumb: string };

export type CatalogVariant = {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  basePrice: number;
  salePrice: number | null;
  saleEndsAt: string | null;
  stock: number;
  sortOrder: number;
};

export type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  tags: string[];
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  images: CatalogImage[];
  variants: CatalogVariant[];
};

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  image: CatalogImage | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type CatalogBanner = {
  id: string;
  title: string;
  subtitle: string;
  image: CatalogImage | null;
  link: string | null;
  bgColor: string;
  sortOrder: number;
};

export type CatalogDelivery = { name: string; cities: { id: string; name: string; fee: number; time: string }[] }[];

export type Catalog = {
  version: 1;
  generatedAt: string;
  source: string;
  fixture?: boolean;
  settings: StoreSettings;
  banners: CatalogBanner[];
  categories: CatalogCategory[];
  products: CatalogProduct[];
  delivery: CatalogDelivery;
  counts?: Record<string, number>;
};

const SETTING_KEYS = ["whatsapp", "phone", "address", "instagram", "facebook", "pay_sadad", "pay_edfali", "pay_local_card"] as const;

export const CATALOG_RPCS = new Set([
  "get_settings",
  "get_home",
  "get_categories_tree",
  "get_category",
  "get_product",
  "get_offers",
  "search_products",
  "get_cards",
  "get_cart",
  "get_delivery",
  "get_sitemap",
]);

export function isCatalogRpc(fn: string) {
  return CATALOG_RPCS.has(fn);
}

function fail(): never {
  throw new Error("catalog_invalid");
}

function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) fail();
  return v as Record<string, unknown>;
}

function list(v: unknown): unknown[] {
  if (!Array.isArray(v)) fail();
  return v;
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function requiredStr(v: unknown): string {
  const s = str(v).trim();
  if (!s) fail();
  return s;
}

function nullableStr(v: unknown): string | null {
  const s = str(v).trim();
  return s ? s : null;
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : fallback;
  if (!Number.isFinite(n)) fail();
  return n;
}

function nullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  return num(v);
}

function bool(v: unknown, fallback = false): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function image(v: unknown): CatalogImage | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "string") return { src: v, thumb: v };
  const o = record(v);
  const src = requiredStr(o.src);
  return { src, thumb: str(o.thumb, src) || src };
}

/** نتأكدوا من شكل الملف قبل ما نعرضوا أي حاجة؛ ملف ناقص يعني صيانة، مش رجوع صامت لـ Supabase */
export function normalizeCatalog(input: unknown): Catalog {
  const root = record(input);
  if (root.version !== 1) fail();
  const generatedAt = requiredStr(root.generatedAt);
  if (Number.isNaN(Date.parse(generatedAt))) fail();

  const rawSettings = record(root.settings ?? {});
  const settings: StoreSettings = {};
  for (const key of SETTING_KEYS) {
    if (typeof rawSettings[key] === "string") settings[key] = rawSettings[key];
  }

  const categories = list(root.categories).map((v) => {
    const o = record(v);
    return {
      id: requiredStr(o.id),
      name: requiredStr(o.name),
      slug: requiredStr(o.slug),
      image: image(o.image),
      parentId: nullableStr(o.parentId),
      sortOrder: num(o.sortOrder),
      isActive: bool(o.isActive, true),
    };
  });
  const categoryIds = new Set(categories.map((c) => c.id));
  if (categoryIds.size !== categories.length || new Set(categories.map((c) => c.slug)).size !== categories.length) fail();
  for (const c of categories) if (c.parentId && !categoryIds.has(c.parentId)) fail();

  const products = list(root.products).map((v) => {
    const o = record(v);
    const variants = list(o.variants).map((vv) => {
      const x = record(vv);
      const basePrice = num(x.basePrice ?? x.price);
      if (basePrice < 0) fail();
      return {
        id: requiredStr(x.id),
        name: str(x.name),
        sku: nullableStr(x.sku),
        barcode: nullableStr(x.barcode),
        basePrice,
        salePrice: nullableNum(x.salePrice),
        saleEndsAt: nullableStr(x.saleEndsAt),
        stock: Math.max(0, Math.trunc(num(x.stock))),
        sortOrder: num(x.sortOrder),
      };
    });
    if (!variants.length) fail();
    const categoryId = requiredStr(o.categoryId);
    if (!categoryIds.has(categoryId)) fail();
    return {
      id: requiredStr(o.id),
      name: requiredStr(o.name),
      slug: requiredStr(o.slug),
      description: str(o.description),
      categoryId,
      tags: list(o.tags ?? []).map((t) => requiredStr(t)),
      isFeatured: bool(o.isFeatured),
      createdAt: requiredStr(o.createdAt),
      updatedAt: requiredStr(o.updatedAt),
      images: list(o.images ?? []).map((i) => image(i)).filter((i): i is CatalogImage => !!i),
      variants: variants.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)),
    };
  });
  if (new Set(products.map((p) => p.id)).size !== products.length || new Set(products.map((p) => p.slug)).size !== products.length) fail();
  const variantIds = products.flatMap((p) => p.variants.map((v) => v.id));
  if (new Set(variantIds).size !== variantIds.length) fail();

  const banners = list(root.banners ?? []).map((v) => {
    const o = record(v);
    return {
      id: requiredStr(o.id),
      title: str(o.title),
      subtitle: str(o.subtitle),
      image: image(o.image),
      link: nullableStr(o.link),
      bgColor: str(o.bgColor, "#F4ECE4"),
      sortOrder: num(o.sortOrder),
    };
  });

  const delivery = list(root.delivery ?? []).map((v) => {
    const o = record(v);
    return {
      name: requiredStr(o.name),
      cities: list(o.cities).map((cv) => {
        const c = record(cv);
        return { id: requiredStr(c.id), name: requiredStr(c.name), fee: num(c.fee), time: str(c.time) };
      }),
    };
  });

  const counts: Record<string, number> = {};
  if (root.counts && typeof root.counts === "object" && !Array.isArray(root.counts)) {
    for (const [k, v] of Object.entries(root.counts as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v)) counts[k] = v;
    }
  }

  return {
    version: 1,
    generatedAt,
    source: str(root.source, "catalog"),
    fixture: bool(root.fixture) || undefined,
    settings,
    banners: banners.sort(bySortOrder),
    categories,
    products,
    delivery,
    counts: Object.keys(counts).length ? counts : undefined,
  };
}

let cache: Promise<Catalog> | null = null;

/** للاختبارات بس، باش كل اختبار يبدا من ملف نظيف */
export function resetCatalogCache() {
  cache = null;
}

export async function loadCatalog(
  fetchImpl: typeof fetch = fetch,
  hostname = typeof window === "undefined" ? "" : window.location.hostname,
): Promise<Catalog> {
  cache ??= (async () => {
    const res = await fetchImpl("/catalog.json", { cache: "no-cache", headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`catalog_http_${res.status}`);
    const catalog = normalizeCatalog(await res.json());
    // ملف التجربة ما يطلعش للزبائن لو تسرب بالغلط؛ يخدم على الجهاز بس
    if (catalog.fixture && hostname !== "localhost" && hostname !== "127.0.0.1") throw new Error("catalog_fixture");
    return catalog;
  })().catch((e) => {
    cache = null;
    console.error("Catalog load failed", e);
    throw new Error(texts.common.maintenance);
  });
  return cache;
}

function bySortOrder(a: { sortOrder: number; id: string }, b: { sortOrder: number; id: string }) {
  return a.sortOrder - b.sortOrder || a.id.localeCompare(b.id);
}

function byCategoryOrder(a: CatalogCategory, b: CatalogCategory) {
  return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "ar") || a.id.localeCompare(b.id);
}

function dateMs(s: string) {
  const n = Date.parse(s);
  return Number.isNaN(n) ? 0 : n;
}

export function variantPrice(v: CatalogVariant, now = new Date()) {
  const saleActive = v.salePrice !== null && v.salePrice < v.basePrice && (!v.saleEndsAt || dateMs(v.saleEndsAt) > now.getTime());
  const price = saleActive ? (v.salePrice as number) : v.basePrice;
  return { price, compareAt: price < v.basePrice ? v.basePrice : null };
}

function bestVariant(p: CatalogProduct, now: Date) {
  return [...p.variants]
    .map((v) => ({ v, ...variantPrice(v, now) }))
    .sort((a, b) => Number(b.v.stock > 0) - Number(a.v.stock > 0) || a.price - b.price || a.v.sortOrder - b.v.sortOrder || a.v.id.localeCompare(b.v.id))[0];
}

export function productCard(p: CatalogProduct, now = new Date()): ProductCardDTO {
  const best = bestVariant(p, now);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    image: p.images[0]?.thumb ?? null,
    price: best?.price ?? 0,
    compareAt: best?.compareAt ?? null,
    inStock: p.variants.some((v) => v.stock > 0),
    singleVariantId: p.variants.length === 1 ? p.variants[0].id : null,
    isNew: dateMs(p.createdAt) > now.getTime() - 21 * 24 * 60 * 60 * 1000,
  };
}

type CardRow = { p: CatalogProduct; card: ProductCardDTO };
function rows(catalog: Catalog, now: Date, products = catalog.products): CardRow[] {
  return products.map((p) => ({ p, card: productCard(p, now) }));
}
function byStockThenNew(a: CardRow, b: CardRow) {
  return Number(b.card.inStock) - Number(a.card.inStock) || dateMs(b.p.createdAt) - dateMs(a.p.createdAt) || a.p.id.localeCompare(b.p.id);
}
function discountPercent(r: CardRow) {
  return r.card.compareAt ? (r.card.compareAt - r.card.price) / r.card.compareAt : 0;
}

export function catalogHome(catalog: Catalog, now = new Date()) {
  const all = rows(catalog, now);
  const banners: BannerDTO[] = catalog.banners.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    image: b.image?.src ?? null,
    link: b.link,
    bgColor: b.bgColor,
  }));
  const categories: CategoryDTO[] = catalog.categories
    .filter((c) => c.isActive && !c.parentId)
    .sort(byCategoryOrder)
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug, image: c.image?.thumb ?? null }));

  const featured = all.filter((r) => r.p.isFeatured).sort(byStockThenNew).slice(0, 8);
  // نفس SQL: نختاروا أحدث 12 الأول، وبعدها المتوفر يطلع قبل الخالص في العرض
  const latest = [...all]
    .sort((a, b) => dateMs(b.p.createdAt) - dateMs(a.p.createdAt) || a.p.id.localeCompare(b.p.id))
    .slice(0, 12)
    .sort(byStockThenNew);
  // ونفس SQL في العروض: الاختيار بالنسبة، وترتيب العرض بقيمة التخفيض
  const offers = all
    .filter((r) => r.card.compareAt !== null && r.card.inStock)
    .sort((a, b) => discountPercent(b) - discountPercent(a) || a.p.id.localeCompare(b.p.id))
    .slice(0, 8)
    .sort((a, b) => (b.card.compareAt as number) - b.card.price - ((a.card.compareAt as number) - a.card.price) || a.p.id.localeCompare(b.p.id));

  return {
    banners,
    categories,
    featured: featured.map((r) => r.card),
    latest: latest.map((r) => r.card),
    offers: offers.map((r) => r.card),
  };
}

export function catalogCategoriesTree(catalog: Catalog) {
  return catalog.categories
    .filter((c) => c.isActive && !c.parentId)
    .sort(byCategoryOrder)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      image: c.image?.thumb ?? null,
      children: catalog.categories
        .filter((s) => s.isActive && s.parentId === c.id)
        .sort(byCategoryOrder)
        .map((s) => ({ id: s.id, name: s.name, slug: s.slug })),
    }));
}

export function catalogCategory(catalog: Catalog, slug: string, sort = "new", now = new Date()) {
  const cat = catalog.categories.find((c) => c.slug === slug && c.isActive);
  if (!cat) return null;
  const parent = cat.parentId ? catalog.categories.find((c) => c.id === cat.parentId) : undefined;
  const parentById = new Map(catalog.categories.map((c) => [c.id, c.parentId]));
  const products = rows(
    catalog,
    now,
    catalog.products.filter((p) => p.categoryId === cat.id || parentById.get(p.categoryId) === cat.id),
  ).sort((a, b) => {
    const stock = Number(b.card.inStock) - Number(a.card.inStock);
    if (stock) return stock;
    if (sort === "name") {
      const name = a.p.name.localeCompare(b.p.name, "ar");
      if (name) return name;
    }
    return dateMs(b.p.createdAt) - dateMs(a.p.createdAt) || a.p.id.localeCompare(b.p.id);
  });
  return {
    category: { id: cat.id, name: cat.name, slug: cat.slug },
    parent: parent ? { name: parent.name, slug: parent.slug } : null,
    siblings: catalog.categories
      .filter((s) => s.isActive && s.parentId === (cat.parentId ?? cat.id))
      .sort(byCategoryOrder)
      .map((s) => ({ id: s.id, name: s.name, slug: s.slug })),
    products: products.map((r) => r.card),
  };
}

export function catalogProduct(catalog: Catalog, slug: string, now = new Date()) {
  const p = catalog.products.find((x) => x.slug === slug);
  if (!p) return null;
  const cat = catalog.categories.find((c) => c.id === p.categoryId);
  if (!cat) return null;
  const parent = cat.parentId ? catalog.categories.find((c) => c.id === cat.parentId) : undefined;
  const topId = cat.parentId ?? cat.id;
  const related = rows(
    catalog,
    now,
    catalog.products.filter((x) => {
      if (x.id === p.id) return false;
      const xc = catalog.categories.find((c) => c.id === x.categoryId);
      return x.categoryId === p.categoryId || (xc ? (xc.parentId ?? xc.id) === topId : false);
    }),
  )
    .map((r) => ({ ...r, rank: r.p.categoryId === p.categoryId ? 1 : 2 }))
    .sort((a, b) => Number(b.card.inStock) - Number(a.card.inStock) || a.rank - b.rank || dateMs(b.p.createdAt) - dateMs(a.p.createdAt) || a.p.id.localeCompare(b.p.id))
    .slice(0, 8);

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    category: { name: cat.name, slug: cat.slug },
    parent: parent ? { name: parent.name, slug: parent.slug } : null,
    images: p.images.map((i) => i.src),
    variants: p.variants.map((v) => {
      const price = variantPrice(v, now);
      return { id: v.id, name: v.name, price: price.price, compareAt: price.compareAt, stock: Math.min(v.stock, 20) };
    }),
    related: related.map((r) => r.card),
  };
}

export function catalogOffers(catalog: Catalog, now = new Date()) {
  return rows(catalog, now)
    .filter((r) => r.card.compareAt !== null)
    .sort((a, b) => Number(b.card.inStock) - Number(a.card.inStock) || discountPercent(b) - discountPercent(a) || a.p.id.localeCompare(b.p.id))
    .map((r) => r.card);
}

export function catalogSearch(catalog: Catalog, q: string, now = new Date()) {
  const query = q.trim();
  const lower = query.toLocaleLowerCase("ar");
  return rows(
    catalog,
    now,
    catalog.products.filter(
      (p) =>
        !query ||
        p.name.toLocaleLowerCase("ar").includes(lower) ||
        p.description.toLocaleLowerCase("ar").includes(lower) ||
        p.tags.includes(query) ||
        p.variants.some((v) => v.sku === query || v.barcode === query),
    ),
  )
    .sort(byStockThenNew)
    .slice(0, 120)
    .map((r) => r.card);
}

function cleanIds(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === "string"))].slice(0, 100);
}

export function catalogCards(catalog: Catalog, ids: unknown, now = new Date()) {
  const byId = new Map(catalog.products.map((p) => [p.id, p]));
  return cleanIds(ids)
    .map((id) => byId.get(id))
    .filter((p): p is CatalogProduct => !!p)
    .map((p) => productCard(p, now));
}

export function catalogCart(catalog: Catalog, variantIds: unknown, now = new Date()) {
  const wanted = cleanIds(variantIds);
  const found = new Map<string, ReturnType<typeof cartLine>>();
  function cartLine(p: CatalogProduct, v: CatalogVariant) {
    return {
      variantId: v.id,
      available: v.stock > 0,
      stock: v.stock,
      price: variantPrice(v, now).price,
      productName: p.name,
      variantName: v.name,
      slug: p.slug,
      image: p.images[0]?.thumb ?? null,
    };
  }
  for (const p of catalog.products) for (const v of p.variants) if (wanted.includes(v.id)) found.set(v.id, cartLine(p, v));
  return wanted.map((id) => found.get(id)).filter(Boolean);
}

export function catalogSitemap(catalog: Catalog) {
  return {
    products: catalog.products.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
    categories: catalog.categories.filter((c) => c.isActive).map((c) => c.slug),
  };
}

/** نفس أسماء الدوال القديمة، باش طبقة rpc تبدل المصدر من غير ما تلمس الصفحات */
export async function catalogRpc<T>(fn: string, args?: Record<string, unknown>, catalog?: Catalog, now = new Date()): Promise<T> {
  const data = catalog ?? (await loadCatalog());
  switch (fn) {
    case "get_settings":
      return data.settings as T;
    case "get_home":
      return catalogHome(data, now) as T;
    case "get_categories_tree":
      return catalogCategoriesTree(data) as T;
    case "get_category":
      return catalogCategory(data, str(args?.p_slug), str(args?.p_sort, "new"), now) as T;
    case "get_product":
      return catalogProduct(data, str(args?.p_slug), now) as T;
    case "get_offers":
      return catalogOffers(data, now) as T;
    case "search_products":
      return catalogSearch(data, str(args?.p_q), now) as T;
    case "get_cards":
      return catalogCards(data, args?.p_ids, now) as T;
    case "get_cart":
      return catalogCart(data, args?.p_variant_ids, now) as T;
    case "get_delivery":
      return data.delivery as T;
    case "get_sitemap":
      return catalogSitemap(data) as T;
    default:
      throw new Error(texts.common.maintenance);
  }
}
