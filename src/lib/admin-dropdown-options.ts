import "server-only";

// القوائم المنسدلة اللي يحتاجها فورم المنتج (الأقسام والماركات).

import { db } from "./db";

export async function categoryOptions() {
  const cats = await db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { children: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } } },
  });
  return cats.map((c) => ({ id: c.id, name: c.name, children: c.children }));
}

export async function brandOptions() {
  return db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export function toDateInput(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}
