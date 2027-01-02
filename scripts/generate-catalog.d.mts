export type GeneratedCatalog = {
  version: 1;
  generatedAt: string;
  source: string;
  fixture?: boolean;
  settings: Record<string, string>;
  banners: unknown[];
  categories: unknown[];
  products: {
    id: string;
    images: { src: string; thumb: string }[];
    variants: unknown[];
  }[];
  delivery: unknown[];
  counts?: Record<string, number>;
};

export function parseCsv(input: string): Record<string, string>[];
export function normalizeSourceCatalog(input: unknown, source?: string): GeneratedCatalog;
export function normalizeBackupTables(tables: Record<string, unknown>): GeneratedCatalog;
export function collectImageRefs(catalog: GeneratedCatalog): { total: number; unique: string[] };
export function assertAllowedImageUrl(value: string, options?: { allowExternal?: boolean }): URL;
export function generateCatalog(options: Record<string, unknown>): Promise<GeneratedCatalog>;
export function materializeCatalogImages(options?: Record<string, unknown>): Promise<{ total: number; skipped: number; downloaded: number; regeneratedDifferent: number }>;
export function checkCatalog(options?: Record<string, unknown>): Promise<{ catalog: GeneratedCatalog; counts: Record<string, number>; localImageFiles: number }>;
export function main(argv?: string[]): Promise<unknown>;
