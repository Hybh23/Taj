import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import "./globals.css";
import { texts } from "@/texts";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";

// خط الموقع كله. اخترته لأنه قريب من خط اسم الشعار في ملف الهوية (عريض وهندسي)
const mainFont = Alexandria({
  variable: "--font-main",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: texts.site.titleDefault, template: texts.site.titleTemplate },
  description: texts.site.description,
  applicationName: texts.site.name,
  // اللي يطلع لما حد يبعت رابط الموقع في واتساب ولا فيسبوك. صفحات المنتجات يبدلها الـ Worker بصورة المنتج.
  // لو بدلنا الصورة نبدلوا اسم الملف كمان: واتساب يحفظ الصورة القديمة على نفس الرابط أيام
  openGraph: {
    type: "website",
    locale: "ar_LY",
    siteName: texts.site.name,
    title: texts.site.shareTitle,
    description: texts.site.shareDescription,
    images: [{ url: SHARE_IMAGE, width: 1200, height: 630, type: "image/jpeg", alt: texts.site.shareImageAlt }],
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: texts.site.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${mainFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
