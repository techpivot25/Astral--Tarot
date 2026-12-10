import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  TrendingUp,
} from "lucide-react";
import {
  AdminShell,
  SignOutButton,
  StatCard,
} from "@/components/admin/admin-chrome";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/blog-admin";
import { getAdminAnalyticsFn } from "@/lib/blog-cms.functions";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Blog Analytics | Astral Tarot 24" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Analytics,
});

const RANGES = [
  ["7d", 7],
  ["30d", 30],
  ["90d", 90],
  ["1y", 365],
] as const;

function Analytics() {
  const navigate = useNavigate();
  const [days, setDays] = useState<number>(30);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", days, selectedPostId],
    queryFn: () =>
      getAdminAnalyticsFn({ data: { days, postId: selectedPostId } }),
  });

  const series = data?.series ?? [];
  const peak = Math.max(1, ...series.map(([, n]) => n));
  const perPost = data?.perPost ?? [];
  const selectedPost = selectedPostId
    ? (perPost.find((p) => p.id === selectedPostId) ?? null)
    : null;
  const avgViews =
    perPost.length > 0
      ? Math.round(((data?.totalViews ?? 0) / perPost.length) * 10) / 10
      : 0;

  function exportCsv() {
    const rows = [
      [
        "Post Title",
        "Slug",
        "Status",
        "Views",
        "Share %",
        "Top Device",
        "Top Location",
      ],
      ...perPost.map((r) => [
        r.heading,
        r.slug,
        r.status,
        String(r.views),
        `${r.sharePercent}%`,
        r.topDevice,
        r.topLocation,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `blog-analytics-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell right={<SignOutButton />}>
      <button
        onClick={() => navigate({ to: "/admin/dashboard" })}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to posts
      </button>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Blog Views &amp; Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedPost
              ? `Showing reader activity for “${selectedPost.heading}”.`
              : "Track views, locations, and devices across every blog post."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedPostId && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelectedPostId(null)}
            >
              Show All Blogs
            </Button>
          )}
          {RANGES.map(([label, value]) => (
            <Button
              key={label}
              size="sm"
              variant={days === value ? "default" : "outline"}
              onClick={() => setDays(value)}
            >
              {label}
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={exportCsv}>
            <Download className="size-4" /> CSV
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Eye className="size-5" />}
          value={data?.totalViews ?? 0}
          label={selectedPost ? "Selected Blog Views" : "Total Views"}
        />
        <StatCard
          icon={<Globe className="size-5" />}
          value={data?.uniqueLocations ?? 0}
          label="Reader Timezones"
        />
        <StatCard
          icon={<FileText className="size-5" />}
          value={data?.activePostsCount ?? 0}
          label="Live Posts"
        />
        <StatCard
          icon={<TrendingUp className="size-5" />}
          value={avgViews}
          label="Avg Views / Post"
        />
      </div>

      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">
            Views Over Time
            {selectedPost ? ` — ${selectedPost.heading}` : ""}
          </h2>
          <span className="text-xs text-muted-foreground">
            Last {days} days
          </span>
        </div>
        <div className="mt-6 flex h-40 items-end gap-1">
          {series.map(([date, count]) => (
            <div
              key={date}
              className="flex-1"
              title={`${date}: ${count} views`}
            >
              <div
                className="rounded-t bg-primary/70 transition-all"
                style={{
                  height: `${(count / peak) * 140}px`,
                  minHeight: "2px",
                }}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 overflow-x-auto rounded-xl border border-border bg-card">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold">
            Per-Blog View Analytics ({perPost.length} posts)
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Click any blog row to filter the chart, locations, and devices above
            for that specific post.
          </p>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-6 py-3">Blog Post</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3">Views</th>
              <th className="px-4 py-3">Share</th>
              <th className="px-4 py-3">Top Device</th>
              <th className="px-4 py-3 text-right">Links</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-8 text-center text-muted-foreground"
                >
                  Loading analytics…
                </td>
              </tr>
            ) : perPost.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-8 text-center text-muted-foreground"
                >
                  No blog posts yet.
                </td>
              </tr>
            ) : (
              perPost.map((row) => {
                const isSelected = selectedPostId === row.id;
                return (
                  <tr
                    key={row.id}
                    onClick={() =>
                      setSelectedPostId(isSelected ? null : row.id)
                    }
                    className={`cursor-pointer border-b border-border transition last:border-0 hover:bg-muted/40 ${
                      isSelected ? "bg-primary/10" : ""
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <span className="block font-medium">{row.heading}</span>
                      <span className="block text-xs text-muted-foreground">
                        /blog/{row.slug}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-muted-foreground">
                      {row.status}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {formatDate(row.publish_date)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-primary">
                      {row.views}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${row.sharePercent}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {row.sharePercent}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {row.topDevice}
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to="/blog/$slug"
                          params={{ slug: row.slug }}
                          title="Open blog post"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="size-4" />
                        </Link>
                        <Link
                          to="/admin/blog/$id"
                          params={{ id: row.id }}
                          className="text-xs text-primary hover:underline"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <ListCard
          title="Top Reader Timezones"
          rows={data?.topLocations ?? []}
          empty="No locations recorded yet."
        />
        <ListCard
          title="Devices"
          rows={data?.devices ?? []}
          empty="No device data recorded yet."
        />
      </div>
    </AdminShell>
  );
}

function ListCard({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: Array<[string, number]>;
  empty: string;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3 text-sm">
          {rows.map(([label, count]) => (
            <li key={label} className="flex items-center justify-between gap-3">
              <span className="truncate">{label}</span>
              <span className="shrink-0 font-medium text-muted-foreground">
                {count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
