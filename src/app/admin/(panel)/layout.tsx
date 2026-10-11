import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { Logo } from "@/components/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import { logout } from "../actions/login-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "الإدارة", template: "%s | إدارة تاج" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link href="/admin"><Logo compact /></Link>
          <span className="text-sm font-bold text-muted">لوحة التحكم</span>
          <div className="ms-auto flex items-center gap-3 text-sm">
            <Link href="/" target="_blank" className="font-bold text-brand">عرض المتجر</Link>
            <span className="hidden text-muted sm:inline">{admin.name}</span>
            <form action={logout}>
              <button className="font-bold text-danger">خروج</button>
            </form>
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
        <main className="min-w-0 flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
