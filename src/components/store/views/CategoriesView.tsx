"use client";

// صفحة «كل الأقسام»: كل قسم رئيسي وتحته أقسامه الفرعية

import { texts } from "@/texts";
import Link from "next/link";
import { useRpc } from "@/lib/use-rpc";
import { categoryHref } from "@/lib/links";
import { CategoryIcon } from "../../CategoryIcons";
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
          <Link href={categoryHref(c.slug)} className="flex items-center gap-3 text-lg font-black hover:text-brand">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <CategoryIcon slug={c.slug} className="size-6" />
            </span>
            {c.name}
          </Link>
          {c.children.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {c.children.map((s) => (
                <Link key={s.id} href={categoryHref(s.slug)} className="inline-flex min-h-11 items-center rounded-full bg-surface px-4 text-sm font-medium hover:bg-brand-soft hover:text-brand">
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
