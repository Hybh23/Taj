"use client";

import { logout, useAdmin } from "./AdminGate";

export function AdminUserMenu() {
  const admin = useAdmin();
  return (
    <>
      <span className="hidden text-muted sm:inline">{admin.name}</span>
      <button onClick={logout} className="font-bold text-danger">خروج</button>
    </>
  );
}
