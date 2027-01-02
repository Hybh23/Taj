"use client";

import { useCallback, useEffect, useState } from "react";
import { rpc } from "./supabase";

/** يجيب بيانات من دالة في Supabase ويعرف حالة التحميل والخطأ. reload() يعاود الجلب بعد أي حفظ */
export function useRpc<T>(fn: string | null, args?: Record<string, unknown>, options?: { live?: boolean }) {
  const key = fn ? fn + JSON.stringify(args ?? {}) : null;
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!fn) return;
    let alive = true;
    rpc<T>(fn, args, options).then(
      (data) => alive && setState({ key, data }),
      (e: Error) => alive && setState({ key, error: e.message }),
    );
    return () => {
      alive = false;
    };
    // key يمثل fn و args مع بعض
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: !current,
    reload,
  };
}
