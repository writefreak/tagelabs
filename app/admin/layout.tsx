"use client";
import { useState } from "react";
import AdminHeader from "@/components/admin/admin-header";
import AdminSidebar from "@/components/admin/admin-sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-white font-body">
      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main
        className={`flex-1 min-h-screen transition-all bg-gray-50 duration-300  ${collapsed ? "md:pl-[72px]" : "md:pl-60"}`}
      >
        <AdminHeader onMobileMenuToggle={() => setMobileOpen(true)} />
        <div className="p-5 md:p-9">{children}</div>
      </main>
    </div>
  );
}
