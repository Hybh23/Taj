"use client";

// أسفل الصفحة في المتجر: التواصل والروابط.

import { texts } from "@/texts";
import Link from "next/link";
import { useStoreSettings } from "@/lib/store-settings";
import { Logo } from "../Logo";
import { Copyright } from "../Copyright";
import { InstallAppButton } from "./InstallAppButton";
import { waLink } from "@/lib/libyan-phone";

export function StoreFooter() {
  const settings = useStoreSettings();
  return (
    <footer className="mt-16 border-t border-line bg-surface pb-24 sm:pb-8">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-muted">{texts.footer.about}</p>
          <InstallAppButton />
        </div>
        <div>
          <p className="mb-1 font-bold">{texts.footer.contact}</p>
          {settings.whatsapp && (
            <a href={waLink(settings.whatsapp)} className="block py-3 text-muted hover:text-brand" target="_blank" rel="noreferrer">
              {texts.footer.whatsapp} <span dir="ltr">{settings.whatsapp}</span>
            </a>
          )}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="block py-3 text-muted hover:text-brand">
              {texts.footer.phone} <span dir="ltr">{settings.phone}</span>
            </a>
          )}
          {settings.address && <p className="text-muted">{settings.address}</p>}
        </div>
        <div>
          <p className="mb-1 font-bold">{texts.footer.links}</p>
          <Link href="/categories/" className="block py-3 text-muted hover:text-brand">{texts.footer.allCategories}</Link>
          <Link href="/offers/" className="block py-3 text-muted hover:text-brand">{texts.footer.offers}</Link>
          <Link href="/favorites/" className="block py-3 text-muted hover:text-brand">{texts.footer.favorites}</Link>
          <Link href="/my-orders/" className="block py-3 text-muted hover:text-brand">{texts.footer.myOrders}</Link>
          <Link href="/delivery/" className="block py-3 text-muted hover:text-brand">{texts.footer.deliveryPrices}</Link>
          {settings.instagram && <a href={settings.instagram} className="block py-3 text-muted hover:text-brand" target="_blank" rel="noreferrer">{texts.footer.instagram}</a>}
          {settings.facebook && <a href={settings.facebook} className="block py-3 text-muted hover:text-brand" target="_blank" rel="noreferrer">{texts.footer.facebook}</a>}
        </div>
      </div>
      <Copyright />
    </footer>
  );
}
