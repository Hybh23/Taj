"use client";

// التقييمات (/admin/reviews/): الزبون يقيّم بعد ما يوصله الطلب، وهني نوافقوا عليه باش يبان في المتجر، ولا نخفوه.

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { adminOrderHref, productHref } from "@/lib/links";
import { Empty, PageHeader, fmtDate } from "../AdminUI";
import { ConfirmButton } from "../ConfirmButton";
import { Stars } from "../../store/Stars";
import { ErrorBox, Loading } from "../../DataState";

type Review = {
  id: string; name: string; rating: number; body: string; isApproved: boolean; createdAt: string;
  productId: string; productName: string; slug: string; orderId: string | null; orderNumber: number | null;
};

export function ReviewsAdminView() {
  const [pendingTab, setPendingTab] = useState(true);
  const { data, error, reload } = useRpc<Review[]>("admin_reviews", { p_pending: pendingTab });
  const [busy, start] = useTransition();
  const t = texts.admin.reviews;

  const setApproved = (id: string, approved: boolean) =>
    start(async () => {
      await rpc("admin_set_review", { p_id: id, p_approved: approved });
      reload();
    });

  return (
    <div className="max-w-3xl">
      <PageHeader title={t.title} />
      <p className="-mt-3 mb-4 text-sm text-muted">{t.help}</p>
      <div className="mb-4 flex gap-2">
        {[true, false].map((p) => (
          <button key={String(p)} onClick={() => setPendingTab(p)} className={`rounded-full px-4 py-2 text-sm font-bold ${pendingTab === p ? "bg-brand text-white" : "bg-bg text-ink/75"}`}>
            {p ? t.pending : t.approved}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty>{t.empty}</Empty>
      ) : (
        <ul className={`space-y-3 ${busy ? "opacity-60" : ""}`}>
          {data.map((r) => (
            <li key={r.id} className="card space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Link href={productHref(r.slug)} target="_blank" className="font-black hover:text-brand">{r.productName}</Link>
                <Stars value={r.rating} />
                <span className="ms-auto text-xs text-muted">{fmtDate(r.createdAt)}</span>
              </div>
              <p className="text-sm">
                <span className="font-bold">{r.name}</span>
                {r.orderId && r.orderNumber && (
                  <Link href={adminOrderHref(r.orderId)} className="ms-2 text-xs text-muted hover:text-brand">{fill(t.order, { number: r.orderNumber })}</Link>
                )}
              </p>
              {r.body && <p className="whitespace-pre-line rounded-lg bg-surface p-3 text-sm">{r.body}</p>}
              <div className="flex gap-2 pt-1">
                {r.isApproved ? (
                  <button onClick={() => setApproved(r.id, false)} disabled={busy} className="btn-ghost">{t.hide}</button>
                ) : (
                  <button onClick={() => setApproved(r.id, true)} disabled={busy} className="btn-primary">{t.approve}</button>
                )}
                <ConfirmButton
                  message={t.deleteConfirm}
                  className="btn-danger ms-auto"
                  action={async () => {
                    await rpc("admin_delete_review", { p_id: r.id });
                    reload();
                  }}
                >
                  {texts.common.delete}
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
