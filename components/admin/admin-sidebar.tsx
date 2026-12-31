"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Mail,
  Star,
  FileText,
  ClipboardCheck,
  Newspaper,
  UsersRound,
  LogOut,
  ChevronLeft,
  type LucideIcon,
  UserPlus,
} from "lucide-react";
import { supabase } from "@/app/lib/supabase";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const adminNavItems: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Contacts", href: "/admin/contacts", icon: Mail },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "CV Manager", href: "/admin/cv-project", icon: FileText },
  { label: "CV Orders", href: "/admin/cv-orders", icon: ClipboardCheck },
  { label: "Blogs", href: "/admin/blog", icon: Newspaper },
  { label: "Team", href: "/admin/team", icon: UsersRound },
  { label: "Users", href: "/admin/users", icon: UserPlus },
];

interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarBodyProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onLinkClick?: () => void;
}

function SidebarBody({
  collapsed,
  onToggleCollapse,
  onLinkClick,
}: SidebarBodyProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  type FooterAction = {
    key: string;
    label: string;
    href?: string;
    icon: LucideIcon;
    onClick?: () => void | Promise<void>;
    className: string;
    iconClassName?: string;
  };

  const footerActions: FooterAction[] = [
    {
      key: "logout",
      label: "Sign out",
      icon: LogOut,
      onClick: handleLogout,
      className: "text-white/40 hover:bg-red-500/20 hover:text-red-400",
    },
    {
      key: "collapse",
      label: "Collapse",
      icon: ChevronLeft,
      onClick: onToggleCollapse,
      className:
        "hidden md:flex text-white/40 hover:bg-blue/[0.08] hover:text-blue",
      iconClassName: `transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`,
    },
  ];

  return (
    <>
      <div className="px-4 pt-3 pb-2.5 md:px-5 md:pt-4 md:pb-3.5 border-b border-white/[0.08] shrink-0 overflow-hidden">
        {!collapsed && (
          <img
            src="/tagelabswhite.png"
            alt="TageLabs"
            className="h-9 md:h-10 max-w-full w-auto object-contain object-left"
          />
        )}
      </div>

      <nav className="flex-1 min-h-0 px-2.5 py-2 md:px-3 md:py-2.5 flex flex-col gap-1.5 md:gap-0.5 overflow-y-auto md:overflow-visible">
        {adminNavItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onLinkClick}
              className={`flex items-center gap-3 rounded-[10px] transition-all duration-200 shrink-0 ${
                collapsed
                  ? "justify-center px-3 py-2"
                  : "px-3.5 py-2 md:px-3.5 md:py-1.5"
              } ${
                isActive
                  ? "bg-white/[0.12] text-white"
                  : "text-white/55 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <Icon size={18} className="shrink-0 md:w-[17px] md:h-[17px]" />
              {!collapsed && (
                <span className="text-sm font-medium whitespace-nowrap">
                  {label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-2.5 py-2 md:px-3 md:py-2 border-t border-white/[0.08] flex flex-col gap-1 shrink-0">
        {footerActions.map(
          ({
            key,
            label,
            href,
            icon: Icon,
            onClick,
            className,
            iconClassName,
          }) => {
            const content = (
              <>
                <Icon
                  size={17}
                  className={`shrink-0 md:w-4 md:h-4 ${iconClassName ?? ""}`}
                />
                {!collapsed && (
                  <span className="text-sm md:text-[13px]">{label}</span>
                )}
              </>
            );

            const sharedClass = `flex items-center gap-2.5 rounded-[10px] px-3.5 py-2 md:px-3.5 md:py-2 transition-all duration-200 w-full ${
              collapsed ? "justify-center" : ""
            } ${className}`;

            if (href) {
              return (
                <Link
                  key={key}
                  href={href}
                  onClick={onClick}
                  className={sharedClass}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={onClick}
                className={sharedClass}
              >
                {content}
              </button>
            );
          },
        )}
      </div>
    </>
  );
}

export default function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  return (
    <>
      <aside
        className={`hidden md:flex flex-col bg-navy h-dvh fixed top-0 left-0 shrink-0 overflow-hidden transition-all duration-300 ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        <SidebarBody
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-dvh w-64 bg-navy z-50 flex flex-col overflow-hidden transition-transform duration-300 md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarBody
          collapsed={false}
          onToggleCollapse={onToggleCollapse}
          onLinkClick={onCloseMobile}
        />
      </aside>
    </>
  );
}
