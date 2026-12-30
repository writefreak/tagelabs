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
  Users,
  UsersRound,
  // ArrowUpRight,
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
    // ...(!collapsed
    //   ? [
    //       {
    //         key: "site",
    //         label: "Back to site",
    //         href: "/",
    //         icon: ArrowUpRight,
    //         onClick: onLinkClick,
    //         className: "text-white/40 hover:bg-blue/[0.08] hover:text-blue",
    //       },
    //     ]
    //   : []),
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
      <div className="px-5 pt-6 pb-5 border-b border-white/[0.08] shrink-0">
        {!collapsed && (
          <img
            src="/tagelabswhite.png"
            alt="TageLabs"
            className="h-9 w-32 object-contain"
          />
        )}
      </div>

      <nav className="flex-1 min-h-0 overflow-hidden px-3 py-3 flex flex-col justify-between">
        {adminNavItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onLinkClick}
              className={`flex items-center gap-3 rounded-[10px] transition-all duration-200 ${
                collapsed ? "justify-center px-3 py-2" : "px-3.5 py-2"
              } ${
                isActive
                  ? "bg-white/[0.12] text-white"
                  : "text-white/55 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && (
                <span className="text-sm font-medium whitespace-nowrap">
                  {label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-white/[0.08] flex flex-col gap-1.5 shrink-0">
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
                <Icon size={16} className={`shrink-0 ${iconClassName ?? ""}`} />
                {!collapsed && <span className="text-[13px]">{label}</span>}
              </>
            );

            const sharedClass = `flex items-center gap-2.5 rounded-[10px] px-3.5 py-2.5 transition-all duration-200 w-full ${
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
        className={`hidden md:flex flex-col bg-navy h-screen fixed top-0 left-0 shrink-0 overflow-hidden transition-all duration-300 ${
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
        className={`fixed top-0 left-0 h-screen w-64 bg-navy z-50 flex flex-col overflow-hidden transition-transform duration-300 md:hidden ${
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
