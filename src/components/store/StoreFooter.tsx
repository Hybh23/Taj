"use client";

// أسفل الصفحة في المتجر: التواصل والروابط.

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
          <p className="mt-3 text-muted">عطور، مكياج، عناية وإكسسوارات. توصيل لكل مدن ليبيا.</p>
        </div>
        <div className="space-y-2">
          <p className="font-bold">تواصل معانا</p>
          {settings.whatsapp && (
            <a href={waLink(settings.whatsapp)} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">
              واتساب: <span dir="ltr">{settings.whatsapp}</span>
            </a>
          )}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="block text-muted hover:text-brand">
              هاتف: <span dir="ltr">{settings.phone}</span>
            </a>
          )}
          {settings.address && <p className="text-muted">{settings.address}</p>}
        </div>
        <div className="space-y-2">
          <p className="font-bold">روابط</p>
          <Link href="/categories/" className="block text-muted hover:text-brand">كل الأقسام</Link>
          <Link href="/delivery/" className="block text-muted hover:text-brand">أسعار التوصيل</Link>
          {settings.instagram && <a href={settings.instagram} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">إنستغرام</a>}
          {settings.facebook && <a href={settings.facebook} className="block text-muted hover:text-brand" target="_blank" rel="noreferrer">فيسبوك</a>}
        </div>
      </div>
      <p className="text-center text-xs text-muted">© {new Date().getFullYear()} تاج</p>
    </footer>
  );
}
