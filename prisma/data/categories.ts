// الأقسام الأولية. الـ slug هو اللي يطلع في الرابط (/category/perfumes)،
// فما نبدلهوش بعد ما الموقع يطلع، ولا الروابط القديمة تخرب.
export type CategorySeed = { name: string; slug: string; children?: { name: string; slug: string }[] };

export const categories: CategorySeed[] = [
  {
    name: "عطور",
    slug: "perfumes",
    children: [
      { name: "عطور نسائية", slug: "women-perfumes" },
      { name: "عطور رجالية", slug: "men-perfumes" },
      { name: "عطور للجنسين", slug: "unisex-perfumes" },
      { name: "عطور أطفال", slug: "kids-perfumes" },
      { name: "بخاخات الجسم والشعر", slug: "body-hair-mists" },
      { name: "بخور ومعطرات", slug: "incense" },
      { name: "مجموعات عطور", slug: "perfume-sets" },
    ],
  },
  {
    name: "مكياج",
    slug: "makeup",
    children: [
      { name: "بودرة", slug: "powder" },
      { name: "كريم أساس", slug: "foundation" },
      { name: "كونسيلر", slug: "concealer" },
      { name: "برايمر ومثبت", slug: "primer-setting" },
      { name: "أحمر خدود", slug: "blush" },
      { name: "برونزر وهايلايتر", slug: "bronzer-highlighter" },
      { name: "مكياج عيون", slug: "eye-makeup" },
      { name: "ماسكرا", slug: "mascara" },
      { name: "آيلاينر وكحل", slug: "eyeliner" },
      { name: "رموش صناعية", slug: "lashes" },
      { name: "مكياج شفايف", slug: "lips" },
      { name: "مزيل مكياج", slug: "makeup-remover" },
    ],
  },
  {
    name: "الحواجب",
    slug: "brows",
    children: [
      { name: "أقلام حواجب", slug: "brow-pencils" },
      { name: "جل وصبغة حواجب", slug: "brow-gel" },
      { name: "أدوات الحواجب", slug: "brow-tools" },
    ],
  },
  {
    name: "العناية بالشعر",
    slug: "hair-care",
    children: [
      { name: "شامبو", slug: "shampoo" },
      { name: "بلسم", slug: "conditioner" },
      { name: "صبغة", slug: "hair-color" },
      { name: "زيوت", slug: "hair-oils" },
      { name: "سيرومات", slug: "hair-serums" },
      { name: "ماسكات", slug: "hair-masks" },
      { name: "حماية من الحرارة", slug: "heat-protection" },
      { name: "تصفيف", slug: "hair-styling" },
    ],
  },
  {
    name: "العناية بالوجه",
    slug: "face-care",
    children: [
      { name: "غسول", slug: "cleanser" },
      { name: "مرطب", slug: "face-moisturizer" },
      { name: "تونر", slug: "toner" },
      { name: "سيروم", slug: "face-serum" },
      { name: "سيكا", slug: "cica" },
      { name: "مقشر", slug: "face-scrub" },
      { name: "واقي شمس", slug: "sunscreen" },
      { name: "ماسكات وجه", slug: "face-masks" },
      { name: "محيط العين", slug: "eye-care" },
    ],
  },
  {
    name: "العناية بالجسم",
    slug: "body-care",
    children: [
      { name: "مرطب", slug: "body-moisturizer" },
      { name: "ماسك", slug: "body-mask" },
      { name: "مقشر", slug: "body-scrub" },
      { name: "زيوت جسم", slug: "body-oils" },
      { name: "مزيل عرق", slug: "deodorant" },
      { name: "شاور جل وصابون", slug: "shower" },
      { name: "إزالة الشعر", slug: "hair-removal" },
    ],
  },
  {
    name: "الأجهزة",
    slug: "devices",
    children: [
      { name: "أجهزة الشعر", slug: "hair-devices" },
      { name: "أجهزة الجسم", slug: "body-devices" },
      { name: "أجهزة الوجه", slug: "face-devices" },
    ],
  },
  {
    name: "العدسات",
    slug: "lenses",
    children: [
      { name: "عدسات ملونة", slug: "color-lenses" },
      { name: "محاليل وعلب", slug: "lens-care" },
    ],
  },
  {
    name: "الأظافر",
    slug: "nails",
    children: [
      { name: "طلاء أظافر", slug: "nail-polish" },
      { name: "مزيل طلاء", slug: "polish-remover" },
      { name: "أظافر صناعية", slug: "press-on-nails" },
      { name: "عناية وأدوات", slug: "nail-tools" },
    ],
  },
  {
    name: "فرش",
    slug: "brushes",
    children: [
      { name: "فرش مكياج", slug: "makeup-brushes" },
      { name: "إسفنج وبيوتي بلندر", slug: "sponges" },
      { name: "فرش شعر", slug: "hair-brushes" },
    ],
  },
  {
    name: "حقائب",
    slug: "bags",
    children: [
      { name: "حقائب مكياج", slug: "makeup-bags" },
      { name: "منظمات", slug: "organizers" },
    ],
  },
  {
    name: "إكسسوارات",
    slug: "accessories",
    children: [
      { name: "مرايات", slug: "mirrors" },
      { name: "إكسسوارات شعر", slug: "hair-accessories" },
    ],
  },
  {
    name: "رجالي",
    slug: "men",
    children: [
      { name: "العناية باللحية", slug: "beard-care" },
      { name: "حلاقة", slug: "shaving" },
    ],
  },
  { name: "هدايا ومجموعات", slug: "gifts" },
];
