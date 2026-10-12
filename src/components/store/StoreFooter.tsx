"use client";

// أسفل الصفحة في المتجر: التواصل والروابط.

import { texts } from "@/texts";
import Link from "next/link";
import type { StoreSettings } from "@/lib/types";
import { useRpc } from "@/lib/use-rpc";
import { Logo } from "../Logo";
import { waLink } from "@/lib/libyan-phone";

export function StoreFooter() {
  const settings = useRpc<StoreSettings>("get_settings").data ?? {};
  return (
    <footer className="mt-16 border-t border-line bg-surface pb-24 sm:pb-8">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-muted">{texts.footer.about}</p>
        </div>
        <div className="space-y-2">
          <p className="font-bold">{texts.footer.contact}</p>
          {settings.whatsapp && (
            <a href={waLink(settings.whatsapp)} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">
              {texts.footer.whatsapp} <span dir="ltr">{settings.whatsapp}</span>
            </a>
          )}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="block text-muted hover:text-brand">
              {texts.footer.phone} <span dir="ltr">{settings.phone}</span>
            </a>
          )}
          {settings.address && <p className="text-muted">{settings.address}</p>}
        </div>
        <div className="space-y-2">
          <p className="font-bold">{texts.footer.links}</p>
          <Link href="/categories/" className="block text-muted hover:text-brand">{texts.footer.allCategories}</Link>
          <Link href="/delivery/" className="block text-muted hover:text-brand">{texts.footer.deliveryPrices}</Link>
          {settings.instagram && <a href={settings.instagram} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">{texts.footer.instagram}</a>}
          {settings.facebook && <a href={settings.facebook} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">{texts.footer.facebook}</a>}
        </div>
      </div>
      <p className="text-center text-xs text-muted">© {new Date().getFullYear()} {texts.site.name}</p>
    </footer>
  );
}
