import { supabase } from "./supabase";
import { texts } from "@/texts";

// رفع الصور لـ Supabase Storage (bucket اسمه images). الأدمن بس يقدر يرفع ويحذف (القواعد في 02_functions.sql).

const BUCKET = "images";
const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 5 * 1024 * 1024;

export type Folder = "products" | "banners" | "categories" | "brands";

/** يرفع الصورة ويرجع رابطها العام */
export async function uploadImage(file: File, folder: Folder): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error(texts.errors.image_type);
  if (file.size > MAX_BYTES) throw new Error(texts.errors.image_size);
  const path = `${folder}/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) {
    console.error("Supabase image upload failed", error);
    throw new Error(texts.errors.image_upload);
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** يحذف صور من التخزين. لو صار خطأ نتجاهلوه، الصورة الضايعة ما تكسرش حاجة */
export async function deleteImages(urls: (string | null | undefined)[]): Promise<void> {
  const marker = `/object/public/${BUCKET}/`;
  const paths = urls.filter((u): u is string => !!u && u.includes(marker)).map((u) => u.split(marker)[1]);
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

/** الملفات اللي فيها حاجة فعلاً من input type=file */
export function filesFrom(form: FormData, field: string): File[] {
  return form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}
