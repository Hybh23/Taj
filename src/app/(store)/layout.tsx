import { CartProvider } from "@/components/cart/CartProvider";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { BottomNav } from "@/components/store/BottomNav";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  return (
    <CartProvider>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4">{children}</main>
      <Footer settings={settings} />
      <BottomNav />
    </CartProvider>
  );
}
