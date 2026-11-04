import { texts } from "@/texts";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { Copyright } from "@/components/Copyright";

export const metadata = { title: { default: texts.pageTitles.adminDefault, template: texts.pageTitles.adminTemplate }, robots: { index: false } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGate>
      <div className="min-h-screen bg-surface">
        <header className="sticky top-0 z-20 border-b border-line bg-bg">
          <div className="flex h-14 items-center gap-3 px-4">
            <Link href="/admin/"><Logo compact /></Link>
            {/* على الموبايل ما فيش مكان، والقائمة تحت تكفي */}
            <span className="hidden text-sm font-bold text-muted sm:inline">{texts.admin.panel}</span>
            <div className="ms-auto flex items-center gap-3 text-sm whitespace-nowrap">
              <Link href="/" target="_blank" className="font-bold text-brand">{texts.admin.viewStore}</Link>
              <AdminUserMenu />
            </div>
          </div>
          <div className="border-t border-line px-3 py-2 lg:hidden">
            <AdminNav />
          </div>
        </header>
        <div className="flex">
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto border-l border-line bg-bg p-3 lg:block">
            <AdminNav />
          </aside>
          <main className="flex min-w-0 flex-1 flex-col p-4 lg:p-6">
            <div className="flex-1">{children}</div>
            <Copyright className="mt-10" />
          </main>
        </div>
      </div>
    </AdminGate>
  );
}
