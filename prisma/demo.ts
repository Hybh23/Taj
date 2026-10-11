import type { PrismaClient } from "@prisma/client";

// منتجات وهمية نستعملها على جهازي وقت التطوير باش الصفحات ما تكونش فاضية.
// (npm run db:demo) ما نشغلهاش أبداً على الموقع الحقيقي.
const demo = [
  { name: "عطر ليلي فلورال", brand: "Maison Noor", cat: "women-perfumes", variants: [["50 مل", 180], ["100 مل", 290]] },
  { name: "عطر عود ملكي", brand: "Oud House", cat: "men-perfumes", variants: [["100 مل", 320]] },
  { name: "كريم أساس مات طويل الثبات", brand: "Velvet", cat: "foundation", variants: [["110 فاتح", 95], ["220 طبيعي", 95], ["330 قمحي", 95]] },
  { name: "بودرة مضغوطة شفافة", brand: "Velvet", cat: "powder", variants: [["", 65]] },
  { name: "ماسكرا تكثيف", brand: "Lash Lab", cat: "mascara", variants: [["", 45]] },
  { name: "غسول سيكا للبشرة الحساسة", brand: "Derma Pure", cat: "cleanser", variants: [["200 مل", 70]] },
  { name: "سيروم فيتامين سي", brand: "Derma Pure", cat: "face-serum", variants: [["30 مل", 110]] },
  { name: "زيت أرغان للشعر", brand: "Argania", cat: "hair-oils", variants: [["100 مل", 60]] },
  { name: "مجفف شعر احترافي", brand: "StylePro", cat: "hair-devices", variants: [["", 420]] },
  { name: "طقم فرش مكياج 12 قطعة", brand: "Lash Lab", cat: "makeup-brushes", variants: [["", 85]] },
] as const;

export async function seedDemo(prisma: PrismaClient) {
  const in6Months = new Date(Date.now() + 1000 * 60 * 60 * 24 * 180);
  for (const [i, d] of demo.entries()) {
    const slug = `demo-${i + 1}`;
    if (await prisma.product.findUnique({ where: { slug } })) continue;
    const brand = await prisma.brand.upsert({
      where: { name: d.brand },
      update: {},
      create: { name: d.brand, slug: d.brand.toLowerCase().replace(/\s+/g, "-") },
    });
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: d.cat } });
    await prisma.product.create({
      data: {
        name: d.name,
        slug,
        description: "منتج تجريبي للعرض فقط.",
        categoryId: category.id,
        brandId: brand.id,
        isFeatured: i % 2 === 0,
        variants: {
          create: d.variants.map(([name, price], j) => ({
            name,
            price,
            sortOrder: j,
            batches: { create: { quantity: 10, initialQty: 10, expiresAt: in6Months, costPrice: Math.round(price * 0.6) } },
          })),
        },
      },
    });
  }
  console.log("تمت إضافة المنتجات التجريبية");
}
