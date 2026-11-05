import { CartProvider } from "@/components/cart/CartProvider";
import { InstallBar } from "@/components/store/InstallBar";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { BottomNav } from "@/components/store/BottomNav";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <CartProvider>
      <InstallBar />
      <StoreHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4">{children}</main>
      <StoreFooter />
      <WhatsAppButton />
      <BottomNav />
    </CartProvider>
  );
}
