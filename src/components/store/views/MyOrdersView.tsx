"use client";

// طلباتي (/my-orders/): الطلبات اللي تدارت من الموبايل هذا وحالتها توا.
// ما درتهاش برقم الهاتف: لو بالرقم، أي حد يعرف رقمك يقدر يشوف شن شريت.

import { fill, texts } from "@/texts";
import Link from "next/link";
import { KEYS, useStored } from "@/lib/device-storage";
import { useRpc } from "@/lib/use-rpc";
import { useStoreSettings } from "@/lib/store-settings";
import { formatLYD } from "@/lib/money";
import { orderHref } from "@/lib/links";
import { waLink } from "@/lib/libyan-phone";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/order-labels";
import { ChevronLeft, WhatsAppIcon } from "../../Icons";
import { ErrorBox, Loading } from "../../DataState";

type MyOrder = { token: string; number: number; status: OrderStatus; total: number; createdAt: string; itemCount: number };
const NONE: string[] = [];

export function MyOrdersView() {
  const [tokens, , ready] = useStored<string[]>(KEYS.orders, NONE);
  const list = Array.isArray(tokens) ? tokens : NONE;
  const { data, error, reload } = useRpc<MyOrder[]>(ready && list.length ? "get_my_orders" : null, { p_tokens: list });
  const { whatsapp } = useStoreSettings();

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <h1 className="text-2xl font-black">{texts.myOrdersPage.title}</h1>
        <p className="mt-1 text-sm text-muted">{texts.myOrdersPage.help}</p>
      </div>

      {!ready ? (
        <Loading />
      ) : list.length === 0 ? (
        <p className="card p-8 text-center text-muted">{texts.myOrdersPage.empty}</p>
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <ul className="card divide-y divide-line">
          {data.map((o) => (
            <li key={o.token}>
              <Link href={orderHref(o.token)} className="flex items-center gap-3 p-4 hover:bg-surface">
                <div className="min-w-0 flex-1">
                  <p className="font-black">#{o.number}</p>
                  <p className="text-xs text-muted">
                    {new Date(o.createdAt).toLocaleDateString("ar-LY-u-nu-latn")} · {fill(texts.myOrdersPage.itemCount, { count: o.itemCount })}
                  </p>
                </div>
                <div className="text-left">
                  <p className="font-bold">{formatLYD(o.total)}</p>
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">{ORDER_STATUS_LABEL[o.status]}</span>
                </div>
                <ChevronLeft className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl bg-surface p-4 text-sm text-muted">
        <p>{texts.myOrdersPage.otherDevice}</p>
        {whatsapp && (
          <a href={waLink(whatsapp, texts.myOrdersPage.askMessage)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 font-bold text-brand">
            <WhatsAppIcon /> {texts.myOrdersPage.askWhatsapp}
          </a>
        )}
      </div>
    </div>
  );
}
