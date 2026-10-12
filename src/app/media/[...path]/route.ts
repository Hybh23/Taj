// يعرض الصور المحفوظة على الجهاز (وقت التطوير بس). في الموقع الحقيقي الصور تجي من Supabase.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_UPLOAD_DIR } from "@/lib/image-storage";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path: parts } = await ctx.params;
  const target = path.resolve(/*turbopackIgnore: true*/ LOCAL_UPLOAD_DIR, ...parts);
  const type = TYPES[path.extname(target).toLowerCase()];
  if (!type || !target.startsWith(LOCAL_UPLOAD_DIR + path.sep)) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(target);
    return new Response(data, {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
