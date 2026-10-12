import { texts } from "@/texts";
import { CheckoutForm } from "@/components/cart/CheckoutForm";

export const metadata = { title: texts.pageTitles.checkout };

export default function CheckoutPage() {
  return <CheckoutForm />;
}
