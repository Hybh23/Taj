"use client";

// صفحة «كل الأقسام»: كل قسم رئيسي وتحته أقسامه الفرعية

import { texts } from "@/texts";
import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import { categoryHref } from "@/lib/links";
import { ErrorBox, Loading } from "../../DataState";

type Tree = { id: string; name: string; slug: string; children: { id: string; name: string; slug: string }[] }[];

export function CategoriesView() {
  const { data, error, reload } = useRpc<Tree>("get_categories_tree");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">{texts.categoriesPage.title}</h1>
      {data.map((c) => (
        <section key={c.id} className="card p-4">
          <Link href={categoryHref(c.slug)} className="text-lg font-black hover:text-brand">
            {c.name}
          </Link>
          {c.children.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {c.children.map((s) => (
                <Link key={s.id} href={categoryHref(s.slug)} className="rounded-full bg-surface px-3 py-1.5 text-sm font-medium hover:bg-brand-soft hover:text-brand">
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
