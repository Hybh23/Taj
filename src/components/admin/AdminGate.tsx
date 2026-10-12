"use client";

// القفل متاع لوحة التحكم في المتصفح: لو مش داخل أو مش أدمن، يرجعه لصفحة الدخول.
// القفل الحقيقي في قاعدة البيانات: كل دالة admin_* ترفض أي حد مش أدمن.

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { rpc, supabase } from "@/lib/supabase";
import { Loading } from "../DataState";

export type AdminInfo = { name: string; role: "owner" | "staff" };
const Ctx = createContext<AdminInfo | null>(null);

export function useAdmin(): AdminInfo {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAdmin خارج AdminGate");
  return a;
}

export function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminInfo | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const me = data.session ? await rpc<AdminInfo | null>("admin_me").catch(() => null) : null;
      if (!alive) return;
      if (me) setAdmin(me);
      else router.replace("/admin/login/");
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/admin/login/");
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  if (!admin) return <Loading className="h-screen" />;
  return <Ctx.Provider value={admin}>{children}</Ctx.Provider>;
}

export async function logout() {
  await supabase.auth.signOut();
}
