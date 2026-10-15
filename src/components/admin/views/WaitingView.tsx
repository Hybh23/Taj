"use client";

// «ينتظروا التوفر» (/admin/waiting/): الزبائن اللي حطوا أرقامهم على منتجات خالصة.
// المنتج اللي رجع متوفر يطلع فوق: نكلموا كل زبون بواتساب (الرسالة جاهزة فيها الرابط) ونضغطوا «تم».

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useTransition } from "react";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { adminProductHref, productHref } from "@/lib/links";
import { absoluteUrl } from "@/lib/site";
import { displayPhone, waLink } from "@/lib/libyan-phone";
import { Badge, Empty, PageHeader, fmtDate } from "../AdminUI";
import { WhatsAppIcon } from "../../Icons";
import { ErrorBox, Loading } from "../../DataState";

type Group = {
  variantId: string; productId: string; productName: string; variantName: string; slug: string; inStock: boolean;
  requests: { id: string; phone: string; createdAt: string }[];
};

export function WaitingView() {
  const { data, error, reload } = useRpc<Group[]>("admin_stock_requests");
  const [pending, start] = useTransition();
  const t = texts.admin.waiting;

  const done = (ids: string[]) =>
    start(async () => {
      await rpc("admin_mark_notified", { p_ids: ids });
      reload();
    });

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <div className="max-w-3xl">
      <PageHeader title={t.title} />
      <p className="-mt-3 mb-5 text-sm text-muted">{t.help}</p>
      {data.length === 0 ? (
        <Empty>{t.empty}</Empty>
      ) : (
        <div className={`space-y-4 ${pending ? "opacity-60" : ""}`}>
          {data.map((g) => {
            const name = g.productName + (g.variantName ? ` (${g.variantName})` : "");
            const message = fill(t.message, { name, link: absoluteUrl(productHref(g.slug)) });
            return (
              <section key={g.variantId} className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
                  <Link href={adminProductHref(g.productId)} className="font-black hover:text-brand">{name}</Link>
                  <Badge tone={g.inStock ? "brand" : "default"}>{g.inStock ? t.available : t.unavailable}</Badge>
                  {g.inStock && (
                    <button onClick={() => done(g.requests.map((r) => r.id))} disabled={pending} className="ms-auto text-sm font-bold text-brand">
                      {t.doneAll}
                    </button>
                  )}
                </div>
                <ul className="divide-y divide-line text-sm">
                  {g.requests.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span dir="ltr" className="font-bold">{displayPhone(r.phone)}</span>
                      <span className="text-xs text-muted">{fill(t.since, { date: fmtDate(r.createdAt) })}</span>
                      {g.inStock && (
                        <span className="ms-auto flex gap-2">
                          <a href={waLink(r.phone, message)} target="_blank" rel="noreferrer" className="btn bg-[#25D366] px-3 py-1.5 text-white">
                            <WhatsAppIcon className="size-4" />
                          </a>
                          <button onClick={() => done([r.id])} disabled={pending} className="btn-ghost px-3 py-1.5">{t.done}</button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
