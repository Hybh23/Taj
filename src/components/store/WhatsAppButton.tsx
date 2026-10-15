"use client";

// زر واتساب ثابت في ركن الصفحة. يفتح محادثة مع رقم المحل (من «الإعدادات»).
// في صفحة المنتج، الرسالة تجي فيها اسم المنتج ورابطه، باش خالي يعرف الزبون على شنو يسأل.

import { fill, texts } from "@/texts";
import { usePathname } from "next/navigation";
import { useStoreSettings } from "@/lib/store-settings";
import { waLink } from "@/lib/libyan-phone";
import { WhatsAppIcon } from "../Icons";

export function WhatsAppButton() {
  const path = usePathname();
  const { whatsapp } = useStoreSettings();
  // في إتمام الطلب يلهي، وصفحة الطلب فيها زر واتساب كبير متاعها
  if (!whatsapp || path.startsWith("/checkout") || path.startsWith("/order")) return null;

  function open(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!path.startsWith("/product")) return;
    // اسم المنتج من عنوان الصفحة (ProductView يحطه)، والرابط هو الصفحة الحالية
    const name = document.title.split(" | ")[0];
    e.currentTarget.href = waLink(whatsapp!, fill(texts.whatsappButton.productMessage, { name, link: window.location.href }));
  }

  return (
    <a
      href={waLink(whatsapp, texts.whatsappButton.message)}
      onClick={open}
      target="_blank"
      rel="noreferrer"
      aria-label={texts.whatsappButton.label}
      title={texts.whatsappButton.label}
      className="fixed bottom-20 left-4 z-30 grid size-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/15 transition hover:scale-105 active:scale-95 sm:bottom-6 sm:left-6"
    >
      <WhatsAppIcon className="size-6" />
    </a>
  );
}
