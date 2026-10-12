// شكل البيانات اللي ترجعها دوال قاعدة البيانات (supabase/02_functions.sql)

export type ProductCardDTO = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  image: string | null;
  price: number;
  compareAt: number | null;
  inStock: boolean;
  singleVariantId: string | null;
  isNew: boolean;
};

export type StoreSettings = Partial<Record<"whatsapp" | "phone" | "address" | "instagram" | "facebook", string>>;

export type BannerDTO = { id: string; title: string; subtitle: string; image: string | null; link: string | null; bgColor: string };

export type CategoryDTO = { id: string; name: string; slug: string; image: string | null };
