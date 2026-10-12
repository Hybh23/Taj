import { texts } from "@/texts";
import { CartView } from "@/components/cart/CartView";

export const metadata = { title: texts.pageTitles.cart };

export default function CartPage() {
  return <CartView />;
}
