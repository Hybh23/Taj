"use client";

// السلة: محفوظة في متصفح الزبون (localStorage)، وأي صفحة تقدر توصلها بـ useCart().

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

export type CartLine = {
  variantId: string;
  quantity: number;
  // هذي نسخة للعرض بس. السعر اللي ينحسب فعلاً ناخذه من قاعدة البيانات وقت الطلب.
  productName: string;
  variantName: string;
  slug: string;
  image: string | null;
  price: number;
};

type CartCtx = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  subtotal: number;
  add: (line: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  replace: (lines: CartLine[]) => void;
  clear: () => void;
  lastAdded: number;
};

const KEY = "taj.cart.v1";
export const MAX_QTY = 20;
const Ctx = createContext<CartCtx | null>(null);

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.variantId === "string") : [];
  } catch {
    return [];
  }
}

const subscribeNoop = () => () => {};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [lines, setLines] = useState<CartLine[] | null>(null);
  const [lastAdded, setLastAdded] = useState(0);
  const current = useMemo(() => lines ?? (hydrated ? read() : []), [lines, hydrated]);

  useEffect(() => {
    if (lines === null) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines]);

  // لو الزبون فاتح الموقع في أكثر من تبويب، السلة تتحدث فيهم كلهم
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === KEY && setLines(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (prev: CartLine[]) => CartLine[]) => setLines((prev) => fn(prev ?? read())), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines: current,
      ready: hydrated,
      count: current.reduce((n, l) => n + l.quantity, 0),
      subtotal: current.reduce((n, l) => n + l.quantity * l.price, 0),
      lastAdded,
      add: (line, qty = 1) => {
        update((prev) => {
          const found = prev.find((l) => l.variantId === line.variantId);
          if (found) {
            return prev.map((l) =>
              l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(MAX_QTY, l.quantity + qty) } : l,
            );
          }
          return [...prev, { ...line, quantity: Math.min(MAX_QTY, qty) }];
        });
        setLastAdded(Date.now());
      },
      setQty: (variantId, qty) =>
        update((prev) =>
          qty <= 0
            ? prev.filter((l) => l.variantId !== variantId)
            : prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, qty) } : l)),
        ),
      remove: (variantId) => update((prev) => prev.filter((l) => l.variantId !== variantId)),
      replace: (next) => update(() => next),
      clear: () => update(() => []),
    }),
    [current, hydrated, lastAdded, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart خارج CartProvider");
  return ctx;
}
