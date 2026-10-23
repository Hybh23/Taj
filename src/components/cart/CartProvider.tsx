"use client";

// السلة: محفوظة في متصفح الزبون (localStorage)، وأي صفحة تقدر توصلها بـ useCart().

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { addLine, cartTotals, parseCart, setLineQty, type CartLine } from "@/lib/cart-lines";

// QuickAddButton ياخذ النوع من هني
export type { CartLine };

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
const Ctx = createContext<CartCtx | null>(null);

function read(): CartLine[] {
  try {
    return parseCart(localStorage.getItem(KEY));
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
      ...cartTotals(current),
      lastAdded,
      add: (line, qty = 1) => {
        update((prev) => addLine(prev, line, qty));
        setLastAdded(Date.now());
      },
      setQty: (variantId, qty) => update((prev) => setLineQty(prev, variantId, qty)),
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
