import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

// الصور تتخزن على القرص وتنعرض من /media/... .
// لما ننقلوا للاستضافة السحابية نبدلوا هالملف بس (S3 / R2) وباقي الكود ما يتغيرش.

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage/uploads");

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX_BYTES = 5 * 1024 * 1024;

export class UploadError extends Error {}

export async function saveImage(file: File, folder: "products" | "banners" | "categories" | "brands"): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new UploadError("نوع الصورة لازم يكون JPG أو PNG أو WEBP");
  if (file.size > MAX_BYTES) throw new UploadError("حجم الصورة أكبر من 5 ميغا");
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const dir = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/media/${folder}/${name}`;
}

export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url?.startsWith("/media/")) return;
  const target = path.resolve(/*turbopackIgnore: true*/ UPLOAD_DIR, url.slice("/media/".length));
  if (!target.startsWith(UPLOAD_DIR + path.sep)) return;
  await unlink(target).catch(() => {});
}

/** يرجع الملفات اللي فيها صورة فعلاً من FormData (المتصفح يبعث ملف فاضي لو ما اخترتش) */
export function filesFrom(form: FormData, field: string): File[] {
  return form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}
