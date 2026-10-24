"use client";

// زر واتساب ثابت في ركن الصفحة. يفتح محادثة مع رقم المحل (من «الإعدادات»).
// في صفحة المنتج ما يطلعش: هناك فيه «اسأل على واتساب» تحت زر السلة (AskOnWhatsApp.tsx).

import { texts } from "@/texts";
import { usePathname } from "next/navigation";
import { useStoreSettings } from "@/lib/store-settings";
import { waLink } from "@/lib/libyan-phone";
import { WhatsAppIcon } from "../Icons";

export function WhatsAppButton() {
  const path = usePathname();
  const { whatsapp } = useStoreSettings();
  // في إتمام الطلب يلهي، وصفحة الطلب فيها زر واتساب كبير متاعها.
  // وفي صفحة المنتج كان يغطي الخيارات والمفضلة، فنحطوا رابط واتساب جنب زر السلة بداله (AskOnWhatsApp)
  if (!whatsapp || path.startsWith("/checkout") || path.startsWith("/order") || path.startsWith("/product")) return null;

  return (
    <a
      href={waLink(whatsapp, texts.whatsappButton.message)}
      target="_blank"
      rel="noreferrer"
      aria-label={texts.whatsappButton.label}
      title={texts.whatsappButton.label}
      className="fixed bottom-20 left-3 z-30 grid size-11 place-items-center rounded-full bg-whatsapp text-white shadow-md shadow-black/15 transition-transform duration-150 ease-out hover:scale-105 active:scale-95 sm:bottom-6 sm:left-6"
    >
      <WhatsAppIcon className="size-5" />
    </a>
  );
}
