import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { AwsClient } from "aws4fetch";

// هني نحفظ صور المنتجات والأقسام والإعلانات.
//
// في الموقع الحقيقي: الصور تمشي لـ Cloudflare R2 (مجاني لين 10 GB).
//   قاعدة البيانات نحط فيها رابط الصورة بس، زي https://images.taj.ly/products/abc.webp
//
// على جهازي وقت التطوير: لو ما حطيتش مفاتيح R2 في .env، الصور تتحفظ في مجلد storage/uploads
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

// ─── R2 ──────────────────────────────────────────

const r2 = (() => {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL) return null;
  return {
    client: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" }),
    bucketUrl: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
    publicUrl: R2_PUBLIC_URL.replace(/\/+$/, ""),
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

  if (r2) {
    const res = await r2.client.fetch(`${r2.bucketUrl}/${key}`, {
      method: "PUT",
      body: bytes,
      headers: {
        "Content-Type": file.type,
        // الصورة ما تتبدلش أبداً (كل رفع ياخذ اسم جديد)، فالمتصفح يقدر يخزنها سنة
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
    if (!res.ok) {
      console.error("R2 upload failed", res.status, await res.text());
      throw new UploadError("ما قدرتش نرفع الصورة، عاود المحاولة");
    }
    return `${r2.publicUrl}/${key}`;
  }

  const target = path.join(/*turbopackIgnore: true*/ LOCAL_UPLOAD_DIR, key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return `/media/${key}`;
}

/** يحذف الصورة من مكانها. لو صار خطأ نتجاهلوه، لأن الصورة الضايعة ما تكسرش حاجة */
export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url) return;

  if (r2 && url.startsWith(r2.publicUrl + "/")) {
    const key = url.slice(r2.publicUrl.length + 1);
    await r2.client.fetch(`${r2.bucketUrl}/${key}`, { method: "DELETE" }).catch(() => {});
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
