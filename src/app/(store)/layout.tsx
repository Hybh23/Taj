import { CartProvider } from "@/components/cart/CartProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { BottomNav } from "@/components/store/BottomNav";
import { getSettings } from "@/lib/store-settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  return (
    <CartProvider>
      <StoreHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4">{children}</main>
      <StoreFooter settings={settings} />
      <BottomNav />
    </CartProvider>
  );
}
