"use client";

// حاجات الزبون اللي نحفظوها في موبايله هو (localStorage)، من غير حساب ولا تسجيل:
// المفضلة، الطلبات اللي داره، رقمه واسمه (باش ما يعاودش يكتبهم)، والمنتجات اللي طلب نخبروه عليها.
// لو مسح بيانات المتصفح، تمشي. هذا عادي: ما فيهاش حاجة مهمة ما تتعوضش.

import { useCallback, useSyncExternalStore } from "react";

export const KEYS = {
  favorites: "taj.favorites.v1",
  orders: "taj.orders.v1",
  customer: "taj.customer.v1",
  stockAlerts: "taj.stock-alerts.v1",
} as const;

// localStorage ما يبلغش الصفحة نفسها لما تكتب فيه، فنبعث حدث خاص بينا
const EVENT = "taj-device-storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readStored<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** قيمة محفوظة في الموبايل. ready = false في أول رسم (قبل ما نقروا localStorage) */
export function useStored<T>(key: string, fallback: T) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => undefined);
  const ready = raw !== undefined;
  let value = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) as T;
    } catch {}
  }
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = readStored(key, fallback);
    writeStored(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
    // fallback ثابت في كل مكان نستعملوه فيه
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [value, set, ready] as const;
}

// ─── المفضلة: أرقام المنتجات ───
const NO_IDS: string[] = [];

export function useFavorites() {
  const [ids, setIds, ready] = useStored<string[]>(KEYS.favorites, NO_IDS);
  const list = Array.isArray(ids) ? ids : NO_IDS;
  return {
    ids: list,
    ready,
    has: (id: string) => list.includes(id),
    toggle: (id: string) =>
      setIds((prev) => (Array.isArray(prev) && prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...(Array.isArray(prev) ? prev : [])].slice(0, 100))),
  };
}

// ─── الطلبات اللي تدارت من الموبايل هذا (الرابط السري متاع كل طلب) ───
export function rememberOrder(token: string) {
  const prev = readStored<string[]>(KEYS.orders, []);
  if (Array.isArray(prev) && prev.includes(token)) return;
  writeStored(KEYS.orders, [token, ...(Array.isArray(prev) ? prev : [])].slice(0, 50));
}

// ─── اسم الزبون ورقمه: نعبوهم له في الطلب الجاي ───
export type SavedCustomer = { name?: string; phone?: string };
