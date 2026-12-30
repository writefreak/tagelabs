"use client";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";
import {
  FolderKanban,
  Newspaper,
  Users,
  ChevronRight,
  TrendingUp,
  UserStar,
  Sparkles,
  type LucideIcon,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

type Project = {
  id: string;
  title: string;
  category: string;
  status: "Published" | "Draft";
  image_url?: string | null;
  created_at: string;
};

type ChartPoint = {
  month: string;
  Total: number;
  Published: number;
};

type StatCard = {
  label: string;
  value: number;
  change: string;
  href: string;
  icon: LucideIcon;
};

const CHART_SERIES = [
  {
    key: "Total",
    label: "Total Projects",
    color: "#2563EB",
    gradId: "colorTotal",
  },
  {
    key: "Published",
    label: "Published",
    color: "#10B981",
    gradId: "colorPublished",
  },
] as const;

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function formatShortDate(iso: string, includeYear = false) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}

function buildChartData(projects: Project[]): ChartPoint[] {
  const monthsMap = new Map<string, ChartPoint>();
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const month = d.toLocaleDateString("en-US", { month: "short" });
    monthsMap.set(key, { month, Total: 0, Published: 0 });
  }

  for (const project of projects) {
    const d = new Date(project.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const current = monthsMap.get(key);
    if (!current) continue;
    current.Total += 1;
    if (project.status === "Published") current.Published += 1;
  }

  return Array.from(monthsMap.values());
}

function DashboardSkeleton() {
  return (
    <div className="font-body min-h-screen px-2 md:px-0 animate-pulse">
      <div className="mb-4 sm:mb-6 md:mb-4 px-1 sm:px-0">
        <div className="h-7 sm:h-8 md:h-9 w-40 rounded-lg bg-navy/10" />
        <div className="h-4 w-64 rounded-md bg-navy/5 mt-2" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-2 pb-5 md:pb-7">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-navy/[0.07]"
          >
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-navy/10 mb-2 sm:mb-3" />
            <div className="h-7 sm:h-8 md:h-8 w-14 rounded-md bg-navy/10" />
            <div className="h-3.5 w-24 rounded-md bg-navy/5 mt-2" />
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl sm:rounded-2xl p-4 border border-navy/10 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="h-4 w-44 rounded-md bg-navy/10" />
            <div className="h-3 w-56 rounded-md bg-navy/5 mt-1.5" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-3 w-20 rounded-md bg-navy/10" />
            <div className="h-3 w-16 rounded-md bg-navy/10" />
          </div>
        </div>
        <div className="w-full h-[220px] sm:h-[280px] rounded-xl bg-navy/[0.05]" />
      </div>

      <div className="pt-4">
        <div className="flex items-center justify-between mb-3 sm:mb-5">
          <div>
            <div className="h-4 w-32 rounded-md bg-navy/10" />
            <div className="h-3 w-44 rounded-md bg-navy/5 mt-1.5" />
          </div>
          <div className="h-3.5 w-16 rounded-md bg-navy/10" />
        </div>

        <div className="flex flex-col gap-2 sm:gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-2.5 sm:gap-3.5 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-navy/5 bg-white"
            >
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-md sm:rounded-lg bg-navy/10 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="h-3.5 w-40 rounded-md bg-navy/10" />
                <div className="h-3 w-24 rounded-md bg-navy/5 mt-1.5" />
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <div className="h-5 w-16 rounded-full bg-navy/10" />
                <div className="h-3 w-10 rounded-md bg-navy/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProjectsChart({ projects }: { projects: Project[] }) {
  const chartData = useMemo(() => buildChartData(projects), [projects]);

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl p-4 border border-navy/10 shadow-2xs mb-6 sm:mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display font-semibold text-sm sm:text-base text-navy flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue shrink-0" />
            Project Growth & Velocity
          </h3>
          <p className="text-[11px] sm:text-xs text-navy/40 mt-0.5">
            Real-time project additions over the last 6 months
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-[11px] sm:text-xs font-medium text-navy/60">
          {CHART_SERIES.map(({ key, label, color }) => (
            <div key={key} className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full inline-block"
                style={{ backgroundColor: color }}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="w-full h-[220px] sm:h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
          >
            <defs>
              {CHART_SERIES.map(({ gradId, color }) => (
                <linearGradient
                  key={gradId}
                  id={gradId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#0B192C"
              strokeOpacity={0.06}
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#0B192C", fontSize: 11, opacity: 0.5 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#0B192C", fontSize: 11, opacity: 0.5 }}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0B192C",
                borderColor: "#0B192C",
                borderRadius: "8px",
                color: "#fff",
                fontSize: "11px",
              }}
              itemStyle={{ color: "#fff" }}
            />
            {CHART_SERIES.map(({ key, color, gradId }) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={color}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${gradId})`}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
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
          .select("id, title, category, status, image_url, created_at")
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

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === "Published").length,
    [projects],
  );

  const stats: StatCard[] = [
    {
      label: "Total Projects",
      value: projects.length,
      change: `${publishedProjects} published`,
      href: "/admin/projects",
      icon: FolderKanban,
    },
    {
      label: "Total Blogs",
      value: blogCount,
      change: "All time posts",
      href: "/admin/blog",
      icon: Newspaper,
    },
    {
      label: "Recent Reviews",
      value: recentReviewsCount,
      change: "Last 30 days",
      href: "/admin/reviews",
      icon: UserStar,
    },
    {
      label: "Admin Users",
      value: userCount,
      change: "Registered admins",
      href: "/admin/users",
      icon: Users,
    },
  ];

  const recentProjects = projects.slice(0, 6);

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="font-body min-h-screen px-2 md:px-0">
      <div className="mb-4 sm:mb-6 md:mb-4 px-1 sm:px-0">
        <h2 className="font-display font-bold text-xl sm:text-2xl md:text-3xl text-navy">
          Dashboard
        </h2>
        <p className="text-navy/50 text-xs sm:text-sm mt-0.5">
          Here&apos;s what&apos;s happening with TageLabs today.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-2 pb-5 md:pb-7">
        {stats.map(({ label, value, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="bg-white shadow-sm rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-navy/[0.07] shadow-2xs hover:shadow-md transition-all duration-200 block"
          >
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-blue/10 text-blue flex items-center justify-center mb-2 sm:mb-3">
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <p className="font-display font-bold text-xl sm:text-2xl md:text-[32px] text-navy leading-none">
              {value}
            </p>
            <p className="text-navy/60 text-[11px] sm:text-[13px] font-medium mt-1.5 truncate">
              {label}
            </p>
          </Link>
        ))}
      </div>

      <ProjectsChart projects={projects} />

      <div className="pt-4">
        <div className="flex items-center justify-between mb-3 sm:mb-5">
          <div>
            <h3 className="font-display font-semibold text-sm sm:text-base text-navy">
              Recent Projects
            </h3>
            <p className="text-[10px] sm:text-xs text-navy/40">
              Portfolio builds and updates
            </p>
          </div>
          <Link
            href="/admin/projects"
            className="text-xs flex items-center gap-1 text-blue font-medium hover:underline shrink-0"
          >
            View all
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {recentProjects.map((project) => {
            const isPublished = project.status === "Published";
            return (
              <div
                key={project.id}
                className="flex items-center gap-2.5 sm:gap-3.5 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-navy/5 hover:border-navy/15 bg-white transition-all duration-200"
              >
                <div className="relative w-9 h-9 sm:w-12 sm:h-12 rounded-md sm:rounded-lg overflow-hidden bg-navy/5 shrink-0 flex items-center justify-center">
                  {project.image_url ? (
                    <img
                      src={project.image_url}
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-blue/10 text-blue flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 pr-1">
                  <p className="text-xs sm:text-[13px] font-semibold text-navy truncate leading-snug">
                    {project.title}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-navy/40 mt-0.5 truncate">
                    {project.category}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <span
                    className={`text-[9px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isPublished
                        ? "bg-emerald-50 text-emerald-600 border border-emerald-200/50"
                        : "bg-red-50 text-red-500 border border-red-200/50"
                    }`}
                  >
                    {project.status}
                  </span>
                  <span className="text-[9px] sm:text-[11px] text-navy/35">
                    {formatShortDate(project.created_at)}
                  </span>
                </div>
              </div>
            );
          })}

          {recentProjects.length === 0 && (
            <p className="text-xs sm:text-sm text-navy/35 text-center py-6">
              No projects added yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
