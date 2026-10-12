import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

// هني نحفظ صور المنتجات والأقسام والإعلانات.
//
// في الموقع الحقيقي: الصور تمشي لـ Supabase Storage (في bucket اسمه images).
//   قاعدة البيانات نحط فيها رابط الصورة بس.
//
// على جهازي وقت التطوير: لو ما حطيتش مفاتيح Supabase في .env، الصور تتحفظ في مجلد storage/uploads
//   وتنعرض من /media/... (ملف src/app/media/[...path]/route.ts)

export class UploadError extends Error {}

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX_BYTES = 5 * 1024 * 1024;

type Folder = "products" | "banners" | "categories" | "brands";

// ─── Supabase Storage ────────────────────────────

const supabase = (() => {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_BUCKET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  const base = SUPABASE_URL.replace(/\/+$/, "");
  const bucket = SUPABASE_BUCKET || "images";
  return {
    // المفتاح السري يقعد في السيرفر بس، عمره ما يوصل لمتصفح الزبون
    headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
    objectUrl: (key: string) => `${base}/storage/v1/object/${bucket}/${key}`,
    publicPrefix: `${base}/storage/v1/object/public/${bucket}/`,
  };
})();

// ─── التخزين المحلي (للتطوير بس) ─────────────────

export const LOCAL_UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage/uploads");

// ─── الدوال اللي يستعملها باقي الموقع ────────────

/** يحفظ الصورة ويرجع رابطها */
export async function saveImage(file: File, folder: Folder): Promise<string> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) throw new UploadError("نوع الصورة لازم يكون JPG أو PNG أو WEBP");
  if (file.size > MAX_BYTES) throw new UploadError("حجم الصورة أكبر من 5 ميغا");

  // اسم عشوائي باش صورتين بنفس الاسم ما يدوسوش على بعض
  const key = `${folder}/${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (supabase) {
    const res = await fetch(supabase.objectUrl(key), {
      method: "POST",
      body: bytes,
      headers: {
        ...supabase.headers,
        "Content-Type": file.type,
        // الصورة ما تتبدلش أبداً (كل رفع ياخذ اسم جديد)، فالمتصفح يقدر يخزنها سنة
        "Cache-Control": "31536000",
      },
    });
    if (!res.ok) {
      console.error("Supabase upload failed", res.status, await res.text());
      throw new UploadError("ما قدرتش نرفع الصورة، عاود المحاولة");
    }
    return supabase.publicPrefix + key;
  }

  const target = path.join(/*turbopackIgnore: true*/ LOCAL_UPLOAD_DIR, key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return `/media/${key}`;
}

/** يحذف الصورة من مكانها. لو صار خطأ نتجاهلوه، لأن الصورة الضايعة ما تكسرش حاجة */
export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url) return;

  if (supabase && url.startsWith(supabase.publicPrefix)) {
    const key = url.slice(supabase.publicPrefix.length);
    await fetch(supabase.objectUrl(key), { method: "DELETE", headers: supabase.headers }).catch(() => {});
    return;
  }

  if (url.startsWith("/media/")) {
    const target = path.resolve(/*turbopackIgnore: true*/ LOCAL_UPLOAD_DIR, url.slice("/media/".length));
    if (target.startsWith(LOCAL_UPLOAD_DIR + path.sep)) await unlink(target).catch(() => {});
  }
}

/** المتصفح يبعث ملف فاضي لو ما اخترتش صورة، فناخذ الملفات اللي فيها حاجة بس */
export function filesFrom(form: FormData, field: string): File[] {
  return form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}
