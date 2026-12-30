"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Loader2,
  LogOut,
  Menu,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { supabase } from "@/app/lib/supabase";

interface AdminHeaderProps {
  onMobileMenuToggle?: () => void;
  onSearch?: (query: string) => void;
  onInviteClick?: () => void;
  onNotificationsClick?: () => void;
}

type SearchResultItem = {
  id: string;
  type: "Command" | "Project" | "Blog" | "Review" | "CV" | "User";
  title: string;
  subtitle: string;
  href: string;
  keywords?: string[];
};

const iconBtnCls =
  "relative flex h-9 w-9 items-center justify-center rounded-md text-neutral-800 transition-colors hover:bg-neutral-100";

const ADMIN_COMMANDS: SearchResultItem[] = [
  {
    id: "cmd-overview",
    type: "Command",
    title: "Overview",
    subtitle: "/admin",
    href: "/admin",
    keywords: ["dashboard", "home", "stats"],
  },
  {
    id: "cmd-projects",
    type: "Command",
    title: "Projects",
    subtitle: "/admin/projects",
    href: "/admin/projects",
    keywords: ["portfolio", "builds", "work"],
  },
  {
    id: "cmd-blog",
    type: "Command",
    title: "Blog",
    subtitle: "/admin/blog",
    href: "/admin/blog",
    keywords: ["posts", "articles", "stories"],
  },
  {
    id: "cmd-blog-new",
    type: "Command",
    title: "New Blog Post",
    subtitle: "/admin/blog/new",
    href: "/admin/blog/new",
    keywords: ["write", "create", "draft"],
  },
  {
    id: "cmd-reviews",
    type: "Command",
    title: "Reviews",
    subtitle: "/admin/reviews",
    href: "/admin/reviews",
    keywords: ["pending", "feedback", "ratings"],
  },
  {
    id: "cmd-cv",
    type: "Command",
    title: "CV & Resume",
    subtitle: "/admin/cv",
    href: "/admin/cv",
    keywords: ["resume", "experience", "skills", "education", "curation"],
  },
  {
    id: "cmd-users",
    type: "Command",
    title: "Users",
    subtitle: "/admin/users",
    href: "/admin/users",
    keywords: ["team", "invite", "accounts"],
  },
];

export default function AdminHeader({
  onMobileMenuToggle,
  onSearch,
  onInviteClick,
  onNotificationsClick,
}: AdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendingReviews, setPendingReviews] = useState(0);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [dbResults, setDbResults] = useState<SearchResultItem[]>([]);
  const [userEmail, setUserEmail] = useState("");
  const [userInitials, setUserInitials] = useState("?");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email) return;

      setUserEmail(user.email);
      setAvatarUrl(user.user_metadata?.avatar_url ?? "");

      const emailName = user.email.split("@")[0];
      const parts = emailName.split(/[._-]/);
      if (parts.length >= 2) {
        setUserInitials((parts[0][0] + parts[1][0]).toUpperCase());
      } else {
        setUserInitials(emailName.slice(0, 2).toUpperCase());
      }
    }
    fetchUser();
  }, []);

  // Re-checks on every page change, so the badge clears after moderating
  useEffect(() => {
    let active = true;

    async function fetchPendingReviews() {
      const { count, error } = await supabase
        .from("reviews")
        .select("*", { count: "exact", head: true })
        .eq("approved", false);

      if (!active) return;
      if (error) console.error("Pending reviews check failed:", error);
      else setPendingReviews(count ?? 0);
    }

    fetchPendingReviews();
    return () => {
      active = false;
    };
  }, [pathname]);

  // Global search across projects, blogs, reviews, CV entries, and profiles
  useEffect(() => {
    const trimmed = query.trim();
    if (!searchOpen || trimmed.length < 2) {
      setDbResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      const pattern = `%${trimmed}%`;

      const [projectsRes, blogsRes, reviewsRes, cvRes, profilesRes] =
        await Promise.allSettled([
          supabase
            .from("projects")
            .select("id, title, category, status")
            .or(`title.ilike.${pattern},category.ilike.${pattern}`)
            .limit(4),
          supabase
            .from("blog_posts")
            .select("id, title, slug")
            .or(
              `title.ilike.${pattern},slug.ilike.${pattern},excerpt.ilike.${pattern}`,
            )
            .limit(4),
          supabase
            .from("reviews")
            .select("id, author_name, status, comment")
            .or(`author_name.ilike.${pattern},comment.ilike.${pattern}`)
            .limit(4),
          supabase
            .from("cv_entries")
            .select("id, title, section, role")
            .or(
              `title.ilike.${pattern},section.ilike.${pattern},role.ilike.${pattern}`,
            )
            .limit(4),
          supabase
            .from("profiles")
            .select("id, email, full_name")
            .or(`email.ilike.${pattern},full_name.ilike.${pattern}`)
            .limit(4),
        ]);

      if (!active) return;

      const combined: SearchResultItem[] = [];

      if (projectsRes.status === "fulfilled" && projectsRes.value.data) {
        for (const p of projectsRes.value.data) {
          combined.push({
            id: `proj-${p.id}`,
            type: "Project",
            title: p.title,
            subtitle: p.category || p.status || "Project",
            href: "/admin/projects",
          });
        }
      }

      if (blogsRes.status === "fulfilled" && blogsRes.value.data) {
        for (const b of blogsRes.value.data) {
          combined.push({
            id: `blog-${b.id}`,
            type: "Blog",
            title: b.title,
            subtitle: b.slug ? `/${b.slug}` : "Blog post",
            href: `/admin/blog/${b.id}`,
          });
        }
      }

      if (reviewsRes.status === "fulfilled" && reviewsRes.value.data) {
        for (const r of reviewsRes.value.data) {
          combined.push({
            id: `rev-${r.id}`,
            type: "Review",
            title: r.author_name || "Review",
            subtitle: r.status || "Feedback",
            href: "/admin/reviews",
          });
        }
      }

      if (cvRes.status === "fulfilled" && cvRes.value.data) {
        for (const c of cvRes.value.data) {
          combined.push({
            id: `cv-${c.id}`,
            type: "CV",
            title: c.title || c.role || "CV Entry",
            subtitle: c.section || "Resume",
            href: "/admin/cv",
          });
        }
      }

      if (profilesRes.status === "fulfilled" && profilesRes.value.data) {
        for (const u of profilesRes.value.data) {
          combined.push({
            id: `user-${u.id}`,
            type: "User",
            title: u.full_name || u.email || "User",
            subtitle: u.email || "Account",
            href: "/admin/users",
          });
        }
      }

      setDbResults(combined);
      setSearching(false);
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, searchOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!logoutDialogOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !loggingOut) {
        setLogoutDialogOpen(false);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [logoutDialogOpen, loggingOut]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ADMIN_COMMANDS;
    return ADMIN_COMMANDS.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) ||
        cmd.href.toLowerCase().includes(q) ||
        cmd.keywords?.some((k) => k.includes(q)),
    );
  }, [query]);

  const allResults = useMemo(
    () => [...filteredCommands, ...dbResults],
    [filteredCommands, dbResults],
  );

  function runSearch(value: string) {
    const trimmed = value.trim();
    if (onSearch) {
      onSearch(trimmed);
      setSearchOpen(false);
      return;
    }
    if (!trimmed) return;
    const match = allResults[0];
    if (match) {
      router.push(match.href);
      setSearchOpen(false);
      setQuery("");
    }
  }

  async function confirmLogout() {
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      setLogoutDialogOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const actions = [
    {
      key: "logout",
      label: "Sign out",
      title: "Sign out",
      icon: LogOut,
      href: undefined,
      onClick: () => setLogoutDialogOpen(true),
      className: "hidden md:flex",
      badgeCount: 0,
    },
    {
      key: "invite",
      label: "Invite user",
      title: undefined,
      icon: UserPlus,
      href: "/admin/users",
      onClick: onInviteClick,
      className: "hidden sm:flex",
      badgeCount: 0,
    },
    {
      key: "notifications",
      label:
        pendingReviews > 0
          ? `Notifications, ${pendingReviews} pending reviews`
          : "Notifications",
      title: undefined,
      icon: Bell,
      href: "/admin/reviews",
      onClick: onNotificationsClick,
      className: "",
      badgeCount: pendingReviews,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 flex w-full items-center justify-between gap-2 bg-white px-3 py-3 sm:gap-4 sm:px-6">
        {/* Left: menu + search */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {onMobileMenuToggle && (
            <button
              type="button"
              onClick={onMobileMenuToggle}
              aria-label="Open navigation menu"
              className={`${iconBtnCls} shrink-0 md:hidden`}
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <div className="relative w-full max-w-80" ref={searchRef}>
            <div className="flex h-11 w-full items-center gap-3 rounded-md bg-neutral-50 px-4 focus-within:ring-1 focus-within:ring-neutral-300">
              <Search className="h-[18px] w-[18px] shrink-0 text-neutral-600" />
              <input
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                  onSearch?.(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runSearch(query);
                  if (e.key === "Escape") setSearchOpen(false);
                }}
                placeholder="Search projects, blogs, reviews, CV..."
                aria-label="Search or type a command"
                className="w-full min-w-0 border-0 bg-transparent text-sm text-neutral-800 outline-none placeholder:text-neutral-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setDbResults([]);
                    onSearch?.("");
                  }}
                  aria-label="Clear search"
                  className="text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {searchOpen && (
              <div className="absolute left-0 right-0 z-50 mt-1.5 max-h-80 overflow-y-auto rounded-md border border-neutral-200 bg-white py-1 shadow-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {searching && (
                  <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-neutral-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Searching records...
                  </div>
                )}

                {allResults.length > 0 ? (
                  allResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        router.push(item.href);
                        setSearchOpen(false);
                        setQuery("");
                        setDbResults([]);
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-neutral-800 hover:bg-neutral-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{item.title}</p>
                        <p className="truncate text-xs text-neutral-400">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="hidden shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 sm:inline-block">
                        {item.type}
                      </span>
                    </button>
                  ))
                ) : !searching ? (
                  <p className="px-3 py-2 text-xs text-neutral-500">
                    No matching results
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Right: actions + profile */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {actions.map(
            ({
              key,
              label,
              title,
              icon: Icon,
              href,
              onClick,
              className,
              badgeCount,
            }) => {
              const content = (
                <>
                  <Icon className="h-5 w-5 stroke-[1.5]" />
                  {badgeCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </>
              );

              if (href) {
                return (
                  <Link
                    key={key}
                    href={href}
                    onClick={onClick}
                    aria-label={label}
                    title={title}
                    className={`${iconBtnCls} ${className}`}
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
                  aria-label={label}
                  title={title}
                  className={`${iconBtnCls} ${className}`}
                >
                  {content}
                </button>
              );
            },
          )}

          <span className="mx-2 h-6 w-px bg-neutral-200 sm:mx-3" />

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-expanded={dropdownOpen}
              aria-label="Account menu"
              className="flex items-center gap-2"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="h-11 w-11 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-neutral-800">
                  {userInitials}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-neutral-800 transition-transform ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-md border border-neutral-200 bg-white py-1 shadow-md">
                <p className="truncate px-3 py-2 text-xs text-neutral-500">
                  {userEmail || "Admin User"}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setLogoutDialogOpen(true);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-neutral-800 hover:bg-neutral-50 md:hidden"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {logoutDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !loggingOut && setLogoutDialogOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="logout-dialog-title"
              className="text-base font-semibold text-neutral-900"
            >
              Sign out?
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              You&apos;ll end your current admin session and return to the login
              page.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutDialogOpen(false)}
                className="rounded-md border border-neutral-200 px-3.5 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={confirmLogout}
                className="rounded-md bg-neutral-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
