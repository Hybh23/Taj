// أول خطوة في بناء Netlify: نتأكد إن كل الإعدادات السرية محطوطة قبل ما نبدا.
// لو فيه حاجة ناقصة، البناء يوقف ويقولي بالظبط شن ناقص (بدل خطأ Prisma اللي ما يتفهمش).

const required = {
  DATABASE_URL: "رابط Supabase اللي فيه 6543، وفي آخره ?pgbouncer=true",
  DIRECT_URL: "رابط Supabase اللي فيه 5432",
  SESSION_SECRET: "كلام عشوائي طويل (32 حرف أو أكثر)",
  SUPABASE_URL: "رابط مشروع Supabase (https://xxxx.supabase.co)",
  SUPABASE_SECRET_KEY: "الـ secret key من Supabase ← API Keys",
};

const missing = Object.entries(required).filter(([name]) => !process.env[name]?.trim());

if (missing.length) {
  console.error("\n✖ ناقصين إعدادات في Netlify ← Site configuration ← Environment variables:\n");
  for (const [name, hint] of missing) console.error(`  - ${name}: ${hint}`);
  console.error("\nالتفاصيل في .env.example\n");
  process.exit(1);
}

if ((process.env.SESSION_SECRET ?? "").length < 32) {
  console.error("\n✖ SESSION_SECRET لازم يكون 32 حرف أو أكثر\n");
  process.exit(1);
}

console.log("✓ كل الإعدادات موجودة");
