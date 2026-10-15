"use client";

// بيانات المحل (واتساب، هاتف، عنوان...) من «الإعدادات» في لوحة التحكم.
// نجيبوها مرة وحدة في الزيارة، وأي مكان في الصفحة يستعملها من نفس النسخة.

import { useEffect, useState } from "react";
import { rpc } from "./supabase";
import type { StoreSettings } from "./types";

let cache: Promise<StoreSettings> | null = null;

export function useStoreSettings(): StoreSettings {
  const [settings, setSettings] = useState<StoreSettings>({});
  useEffect(() => {
    let alive = true;
    cache ??= rpc<StoreSettings>("get_settings").catch(() => {
      cache = null;
      return {};
    });
    cache.then((s) => alive && setSettings(s ?? {}));
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}
