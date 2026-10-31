// قطع صغيرة متكررة في لوحة التحكم: عنوان الصفحة، مربعات الأرقام، الشارات، والتاريخ.

import Link from "next/link";
import type { OrderStatus } from "@/lib/order-labels";

export function PageHeader({ title, action }: { title: string; action?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h1 className="text-2xl font-black">{title}</h1>
      {action && <Link href={action.href} className="btn-primary">{action.label}</Link>}
    </div>
  );
}

export function Stat({ label, value, tone = "default", href }: { label: string; value: React.ReactNode; tone?: "default" | "warn" | "danger"; href?: string }) {
  const toneCls = tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : "text-ink";
  const body = (
    <div className="card h-full p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-black ${toneCls}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href} className="block transition hover:-translate-y-0.5">{body}</Link> : body;
}

export function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "brand" | "warn" | "danger" }) {
  const cls = {
    default: "bg-surface text-ink/80",
    brand: "bg-brand-soft text-brand-strong",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="card p-10 text-center text-muted">{children}</p>;
}

export function fmtDate(d: string | Date | null | undefined, withTime = false) {
  if (!d) return "—";
  if (typeof d === "string") d = new Date(d);
  return new Intl.DateTimeFormat("ar-LY-u-nu-latn", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Africa/Tripoli",
  }).format(d);
}

export function statusTone(s: OrderStatus) {
  if (s === "new") return "warn" as const;
  if (s === "awaiting_payment") return "default" as const;
  if (s === "cancelled" || s === "returned") return "danger" as const;
  if (s === "delivered") return "default" as const;
  return "brand" as const;
}
