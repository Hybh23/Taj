// شكل البيانات اللي ترجعها دوال قاعدة البيانات (supabase/02_functions.sql)

export type ProductCardDTO = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  price: number;
  compareAt: number | null;
  inStock: boolean;
  singleVariantId: string | null;
  isNew: boolean;
};

// pay_sadad وpay_edfali وpay_local_card: "1" لو الطريقة شغالة (من الإعدادات)
export type StoreSettings = Partial<
  Record<"whatsapp" | "phone" | "address" | "instagram" | "facebook" | "pay_sadad" | "pay_edfali" | "pay_local_card", string>
>;

export type BannerDTO = { id: string; title: string; subtitle: string; image: string | null; link: string | null; bgColor: string };

export type CategoryDTO = { id: string; name: string; slug: string; image: string | null };
