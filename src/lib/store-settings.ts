import "server-only";

// بيانات المحل (واتساب، هاتف، عنوان، روابط) اللي نعدلها من «الإعدادات» وتظهر في أسفل الموقع.

import { db } from "./db";

export const SETTING_KEYS = {
  whatsapp: "store.whatsapp", // رقم واتساب المحل اللي يظهر للزبون في الموقع
  phone: "store.phone",
  address: "store.address",
  instagram: "store.instagram",
  facebook: "store.facebook",
} as const;

export type StoreSettings = Record<keyof typeof SETTING_KEYS, string>;

export async function getSettings(): Promise<StoreSettings> {
  const rows = await db.setting.findMany({ where: { key: { in: Object.values(SETTING_KEYS) } } });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(
    Object.entries(SETTING_KEYS).map(([k, key]) => [k, map.get(key) ?? ""]),
  ) as StoreSettings;
}
