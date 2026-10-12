"use client";

import { texts } from "@/texts";
import { logout, useAdmin } from "./AdminGate";

export function AdminUserMenu() {
  const admin = useAdmin();
  return (
    <>
      <span className="hidden text-muted sm:inline">{admin.name}</span>
      <button onClick={logout} className="font-bold text-danger">{texts.admin.logout}</button>
    </>
  );
}
