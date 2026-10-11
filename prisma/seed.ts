// تعبئة قاعدة البيانات أول مرة: الأقسام، المدن وأسعار التوصيل، وأول حساب أدمن.
// نشغلها بـ npm run db:seed. لو تشغلت مرة ثانية ما تكرر شي.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { categories } from "./data/categories";
import { regions } from "./data/cities";
import { seedDemo } from "./demo";

const prisma = new PrismaClient();

async function main() {
  for (const [i, c] of categories.entries()) {
    const parent = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { name: c.name, slug: c.slug, sortOrder: i },
    });
    for (const [j, child] of (c.children ?? []).entries()) {
      await prisma.category.upsert({
        where: { slug: child.slug },
        update: {},
        create: { name: child.name, slug: child.slug, sortOrder: j, parentId: parent.id },
      });
    }
  }

  for (const [i, r] of regions.entries()) {
    const region = await prisma.region.upsert({
      where: { name: r.name },
      update: {},
      create: { name: r.name, sortOrder: i },
    });
    for (const [j, [name, fee, time]] of r.cities.entries()) {
      await prisma.city.upsert({
        where: { regionId_name: { regionId: region.id, name } },
        update: {},
        create: { name, regionId: region.id, deliveryFee: fee, deliveryTime: time, sortOrder: j },
      });
    }
  }

  const email = process.env.ADMIN_EMAIL ?? "admin@taj.ly";
  const password = process.env.ADMIN_PASSWORD;
  if (!(await prisma.adminUser.findUnique({ where: { email } }))) {
    if (!password) throw new Error("حط ADMIN_PASSWORD في ملف .env قبل التعبئة الأولى");
    await prisma.adminUser.create({
      data: { name: "المدير", email, role: "OWNER", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`تم إنشاء حساب الأدمن: ${email}`);
  }

  if (process.argv.includes("--demo")) await seedDemo(prisma);
}

main()
  .then(() => console.log("تمت التعبئة"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
