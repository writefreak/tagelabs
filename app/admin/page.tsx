"use client";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";
import {
  FolderKanban,
  Newspaper,
  Users,
  UserStar,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  type LucideIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from "recharts";

type Project = {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  tags?: string[] | null;
  live_url?: string | null;
  status: "Published" | "Draft";
  image_url?: string | null;
  created_at: string;
};

type MonthlyPoint = {
  month: string;
  Total: number;
  Published: number;
};

type CategoryBreakdown = {
  category: string;
  count: number;
};

type StatCard = {
  label: string;
  value: number;
  change: string;
  href: string;
  icon: LucideIcon;
};

const BRAND_BLUE = "var(--blue)";
const BRAND_BLUE_SOFT = "rgba(74, 143, 226, 0.2)";
const NAVY_HEX = "var(--navy)";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 5;

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function buildMonthlyData(projects: Project[]): MonthlyPoint[] {
  const map = new Map<string, MonthlyPoint>();
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const month = d.toLocaleDateString("en-US", { weekday: "short" });
    map.set(key, { month, Total: 0, Published: 0 });
  }

  for (const p of projects) {
    const d = new Date(p.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const entry = map.get(key);
    if (!entry) continue;
    entry.Total += 1;
    if (p.status === "Published") entry.Published += 1;
  }

  return Array.from(map.values());
}

function buildCategoryData(projects: Project[]): CategoryBreakdown[] {
  const map = new Map<string, number>();
  for (const p of projects) {
    const key = p.category || "Uncategorized";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
}

function DashboardSkeleton() {
  return (
    <div className="font-body min-h-screen px-2 md:px-0 animate-pulse">
      <div className="mb-5">
        <div className="h-7 w-36 rounded-md bg-navy/10" />
        <div className="h-3.5 w-64 rounded-md bg-navy/5 mt-2" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-4 border border-navy/[0.08]"
          >
            <div className="h-3.5 w-24 rounded bg-navy/10 mb-3" />
            <div className="h-7 w-16 rounded bg-navy/10 mb-2" />
            <div className="h-3 w-20 rounded bg-navy/5" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-navy/[0.08] h-[300px]" />
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-navy/[0.08] h-[300px]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-navy/[0.08] h-[250px]" />
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-navy/[0.08] h-[250px]" />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [blogCount, setBlogCount] = useState(0);
  const [recentReviewsCount, setRecentReviewsCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function fetchAll() {
      const thirtyDaysAgo = new Date(Date.now() - THIRTY_DAYS_MS).toISOString();

      const [
        { data: p },
        { count: blogs },
        { count: reviews },
        { count: users },
      ] = await Promise.all([
        supabase
          .from("projects")
          .select(
            "id, title, category, description, tags, live_url, status, image_url, created_at",
          )
          .order("created_at", { ascending: false }),
        supabase.from("blog_posts").select("*", { count: "exact", head: true }),
        supabase
          .from("reviews")
          .select("*", { count: "exact", head: true })
          .gte("created_at", thirtyDaysAgo),
        supabase.from("profiles").select("*", { count: "exact", head: true }),
      ]);

      if (!active) return;

      setProjects(p ?? []);
      setBlogCount(blogs ?? 0);
      setRecentReviewsCount(reviews ?? 0);
      setUserCount(users ?? 0);
      setLoading(false);
    }

    fetchAll();
    return () => {
      active = false;
    };
  }, []);

  const publishedCount = useMemo(
    () => projects.filter((p) => p.status === "Published").length,
    [projects],
  );
  const draftCount = projects.length - publishedCount;
  const publishRate =
    projects.length > 0
      ? Math.round((publishedCount / projects.length) * 100)
      : 0;

  const totalPages = Math.max(1, Math.ceil(projects.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProjects = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return projects.slice(start, start + PAGE_SIZE);
  }, [projects, safePage]);
  const desktopProjects = useMemo(
    () => projects.slice(0, PAGE_SIZE),
    [projects],
  );

  const monthlyData = useMemo(() => buildMonthlyData(projects), [projects]);
  const categoryData = useMemo(() => buildCategoryData(projects), [projects]);
  const maxCategoryCount = Math.max(1, ...categoryData.map((c) => c.count));

  const ringData = useMemo(
    () => [
      { name: "Published", value: publishedCount || 1, color: BRAND_BLUE },
      { name: "Draft", value: draftCount, color: BRAND_BLUE_SOFT },
    ],
    [publishedCount, draftCount],
  );

  const stats: StatCard[] = [
    {
      label: "Total projects",
      value: projects.length,
      change: `${publishRate}% published`,
      href: "/admin/projects",
      icon: FolderKanban,
    },
    {
      label: "Total blogs",
      value: blogCount,
      change: "All-time posts",
      href: "/admin/blog",
      icon: Newspaper,
    },
    {
      label: "Total reviews",
      value: recentReviewsCount,
      change: "Last 30 days",
      href: "/admin/reviews",
      icon: UserStar,
    },
    {
      label: "Admin users",
      value: userCount,
      change: "Registered seats",
      href: "/admin/users",
      icon: Users,
    },
  ];

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="font-body min-h-screen  text-navy">
      {/* Header */}
      <div className="mb-5">
        <h2 className="font-display font-semibold text-xl sm:text-2xl text-navy tracking-tight">
          Overview
        </h2>
        <p className="text-navy/45 text-xs mt-0.5">
          Monitoring {projects.length} projects across TageLabs
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1 md:gap-2 mb-5">
        {stats.map(({ label, value, change, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-navy/[0.08] hover:border-[var(--blue)]/50 transition-colors block"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-navy/60">{label}</span>
              <span className="w-7 h-7 rounded-lg bg-blue/15 text-blue flex items-center justify-center">
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="font-display font-semibold text-2xl sm:text-[28px] text-[var(--navy)] leading-none tabular-nums">
              {value}
            </p>
            <p className="text-[11px] text-navy font-medium mt-2">{change}</p>
          </Link>
        ))}
      </div>

      {/* Row 1: Column Chart + Donut Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        {/* Project Trend */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-4 sm:p-5 border border-[var(--navy)]/[0.08]">
          <div className="mb-1">
            <h3 className="font-display font-semibold text-sm text-[var(--navy)]">
              Project trend
            </h3>
            <p className="text-[11px] text-[var(--navy)]/45">
              Additions vs published across recent periods
            </p>
          </div>
          <p className="font-display font-semibold text-2xl text-[var(--navy)] tabular-nums mt-2">
            {projects.length}{" "}
            <span className="text-xs font-normal text-[var(--navy)]/45">
              total builds
            </span>
          </p>

          <div className="w-full h-[210px] mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 18, right: 8, left: -24, bottom: 0 }}
                barGap={-24}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={NAVY_HEX}
                  strokeOpacity={0.07}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: NAVY_HEX, fontSize: 11, opacity: 0.55 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fill: NAVY_HEX, fontSize: 11, opacity: 0.45 }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(74, 143, 226, 0.08)" }}
                  contentStyle={{
                    backgroundColor: NAVY_HEX,
                    border: "none",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Bar
                  dataKey="Total"
                  fill={BRAND_BLUE_SOFT}
                  radius={[8, 8, 8, 8]}
                  barSize={24}
                >
                  <LabelList
                    dataKey="Total"
                    position="top"
                    fill={BRAND_BLUE}
                    fontSize={10}
                    fontWeight={600}
                  />
                </Bar>
                <Bar
                  dataKey="Published"
                  fill={BRAND_BLUE}
                  radius={[8, 8, 8, 8]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Publish Health Donut */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-[var(--navy)]/[0.08] flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-sm text-[var(--navy)]">
              Portfolio health
            </h3>
            <p className="text-[11px] text-[var(--navy)]/45">
              Across {projects.length} recorded projects
            </p>
          </div>

          <div className="relative w-full h-[150px] my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ringData}
                  dataKey="value"
                  innerRadius={50}
                  outerRadius={66}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  cornerRadius={8}
                >
                  {ringData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display font-semibold text-xl text-[var(--navy)] tabular-nums">
                {publishRate}%
              </span>
              <span className="text-[10px] text-[var(--navy)]/45">Live</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[var(--navy)]/70">
                <span className="w-2 h-2 rounded-full bg-blue" />
                Published
              </span>
              <span className="font-medium tabular-nums">{publishedCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[var(--navy)]/70">
                <span className="w-2 h-2 rounded-full bg-blue/25" />
                Drafts
              </span>
              <span className="font-medium tabular-nums">{draftCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Recent Projects (Exact project card on mobile, borderless table on desktop) + Category Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between pt-7 md:pt-0 mb-3.5 px-0.5">
            <div>
              <h3 className="font-display font-semibold text-sm text-[var(--navy)]">
                Recent projects
              </h3>
              <p className="text-[11px] text-[var(--navy)]/45">
                Latest portfolio builds and updates
              </p>
            </div>
            <Link
              href="/admin/projects"
              className="text-xs text-blue font-medium inline-flex items-center gap-1 hover:underline"
            >
              View all
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile: exact project card directly on canvas (no nested wrapper card) */}
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {paginatedProjects.length > 0 ? (
              paginatedProjects.map((p) => {
                const tags = p.tags ?? [];
                return (
                  <div
                    key={p.id}
                    className="group shrink-0 w-52 snap-start bg-white rounded-xl border border-navy/10 overflow-hidden shadow-xs hover:border-navy/30 transition-all"
                  >
                    <div>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-navy/5">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-navy/20">
                            <ImageIcon className="w-7 h-7" />
                          </div>
                        )}

                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-navy/90 text-white backdrop-blur-xs">
                            {p.category}
                          </span>
                        </div>

                        <div className="absolute left-2 right-2 bottom-2 bg-white rounded-lg shadow-md p-2 space-y-1">
                          <div className="flex flex-col justify-between gap-1.5">
                            <div className="flex">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                  p.status === "Published"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {p.status === "Published" ? (
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                ) : (
                                  <Clock className="w-2.5 h-2.5" />
                                )}
                                {p.status}
                              </span>
                            </div>
                            <h3 className="font-display font-bold text-xs text-navy truncate">
                              {p.title}
                            </h3>
                          </div>

                          <p className="text-xs text-navy/60 line-clamp-2 leading-snug">
                            {p.category}
                          </p>

                          {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] bg-navy/5 text-navy/70 px-2 py-0.5 rounded-md font-medium"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-[var(--navy)]/40 text-center py-8">
                No projects added yet.
              </p>
            )}
          </div>

          {/* Desktop: borderless table inside clean panel */}
          <div className="hidden md:block bg-white rounded-2xl p-5 border border-[var(--navy)]/[0.08]">
            {desktopProjects.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="pb-2.5 pr-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--navy)]/45">
                        Project
                      </th>
                      <th className="pb-2.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--navy)]/45">
                        Status
                      </th>
                      <th className="pb-2.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--navy)]/45 text-right">
                        Category
                      </th>
                      <th className="pb-2.5 pl-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--navy)]/45 text-right">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {desktopProjects.map((project) => {
                      const isPublished = project.status === "Published";
                      const initials = project.title
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase() ?? "")
                        .join("");

                      return (
                        <tr
                          key={project.id}
                          className="hover:bg-blue/[0.06] transition-colors"
                        >
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-md overflow-hidden bg-blue/15 text-[var(--blue)] text-[10px] font-semibold shrink-0 flex items-center justify-center">
                                {project.image_url ? (
                                  <img
                                    src={project.image_url}
                                    alt={project.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  initials || (
                                    <ImageIcon className="w-3.5 h-3.5" />
                                  )
                                )}
                              </div>
                              <span className="text-[13px] font-medium text-navy truncate max-w-[180px]">
                                {project.title}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                isPublished
                                  ? "bg-blue/15 text-blue"
                                  : "bg-navy/[0.06] text-navy/55"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isPublished ? "bg-blue" : "bg-blue/40"
                                }`}
                              />
                              {project.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[var(--navy)]/65 text-right whitespace-nowrap">
                            {project.category}
                          </td>
                          <td className="py-2.5 pl-3 text-xs text-[var(--navy)]/45 text-right tabular-nums whitespace-nowrap">
                            {formatShortDate(project.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[var(--navy)]/40 text-center py-8">
                No projects added yet.
              </p>
            )}
          </div>
        </div>

        {/* Projects by category */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-[var(--navy)]/[0.08] flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-sm text-navy">
              Projects by category
            </h3>
            <p className="text-[11px] text-navy/45">
              Distribution across active builds
            </p>
          </div>

          <div className="space-y-4 my-4">
            {categoryData.length > 0 ? (
              categoryData.map((item) => {
                const widthPct = Math.max(
                  12,
                  Math.round((item.count / maxCategoryCount) * 100),
                );
                return (
                  <div key={item.category}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="flex items-center gap-2 text-navy/75 font-medium truncate">
                        <span className="w-2 h-2 rounded-full bg-blue shrink-0" />
                        <span className="truncate">{item.category}</span>
                      </span>
                      <span className="text-navy font-semibold tabular-nums ml-2">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-blue/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-navy/40 text-center py-6">
                No categories yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
