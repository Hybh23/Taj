import Link from "next/link";
import { db } from "@/lib/db";

export const metadata = { title: "الأقسام" };

export default async function CategoriesPage() {
  const cats = await db.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">كل الأقسام</h1>
      {cats.map((c) => (
        <section key={c.id} className="card p-4">
          <Link href={`/category/${c.slug}`} className="text-lg font-black hover:text-brand">
            {c.name}
          </Link>
          {c.children.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {c.children.map((s) => (
                <Link key={s.id} href={`/category/${s.slug}`} className="rounded-full bg-surface px-3 py-1.5 text-sm font-medium hover:bg-brand-soft hover:text-brand">
                  {s.name}
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
