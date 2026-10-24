"use client";

// «اسأل على واتساب» تحت زر السلة في صفحة المنتج. يبعت اسم المنتج ورابطه، باش خالي يعرف الزبون على شنو يسأل.
// بداله الزر العايم ما يطلعش في صفحة المنتج، لأنه كان يغطي الخيارات (WhatsAppButton.tsx).

import { fill, texts } from "@/texts";
import { useStoreSettings } from "@/lib/store-settings";
import { waLink } from "@/lib/libyan-phone";
import { WhatsAppIcon } from "../Icons";

export function AskOnWhatsApp({ name }: { name: string }) {
  const { whatsapp } = useStoreSettings();
  if (!whatsapp) return null;
  return (
    <a
      href={waLink(whatsapp, texts.whatsappButton.message)}
      // الرابط الكامل للصفحة ما نعرفوهش إلا في المتصفح، فنبنوه وقت الضغط
      onClick={(e) => { e.currentTarget.href = waLink(whatsapp, fill(texts.whatsappButton.productMessage, { name, link: window.location.href })); }}
      target="_blank"
      rel="noreferrer"
      className="btn-ghost w-full text-whatsapp"
    >
      <WhatsAppIcon className="size-5" />
      {texts.whatsappButton.askProduct}
    </a>
  );
}
