import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BarChart3,
  CalendarClock,
  Eye,
  FileText,
  Inbox,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminShell,
  SignOutButton,
  StatCard,
} from "@/components/admin/admin-chrome";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  formatDate,
  type BlogPostRow,
  type PostStatus,
} from "@/lib/blog-admin";
import {
  deleteAdminPostFn,
  getAdminAnalyticsFn,
  listAdminPostsFn,
  publishAdminPostNowFn,
} from "@/lib/blog-cms.functions";

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Blog Dashboard | Astral Tarot 24" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const statusStyle: Record<PostStatus, string> = {
  published: "bg-emerald-500/15 text-emerald-500",
  scheduled: "bg-amber-500/15 text-amber-500",
  draft: "bg-muted text-muted-foreground",
};

const STATUS_TABS: Array<{ label: string; value: "all" | PostStatus }> = [
  { label: "All Posts", value: "all" },
  { label: "Published", value: "published" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Drafts", value: "draft" },
];

function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"all" | PostStatus>("all");
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<BlogPostRow | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["admin-posts"],
    queryFn: () => listAdminPostsFn(),
  });

  const { data: analytics } = useQuery({
    queryKey: ["admin-analytics-summary"],
    queryFn: () => getAdminAnalyticsFn({ data: { days: 30 } }),
  });

  const viewsById = new Map(
    (analytics?.perPost ?? []).map((p) => [p.id, p.views]),
  );
  const totalViews = analytics?.totalViews ?? 0;

  const filteredPosts = posts.filter((post) => {
    if (statusFilter !== "all" && post.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        post.heading.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        (post.category ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function confirmRemove() {
    if (!confirmDelete) return;
    setBusyDelete(true);
    try {
      await deleteAdminPostFn({ data: { id: confirmDelete.id } });
      toast.success("Post deleted");
      setConfirmDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      await queryClient.invalidateQueries({
        queryKey: ["admin-analytics-summary"],
      });
    } catch (err) {
      toast.error("Could not delete the post", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusyDelete(false);
    }
  }

  async function publishNow(post: BlogPostRow) {
    try {
      await publishAdminPostNowFn({ data: { id: post.id } });
      toast.success("Post published");
      await queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
    } catch (err) {
      toast.error("Could not publish the post", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    }
  }

  return (
    <AdminShell
      right={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/admin/enquiries" })}
          >
            <Inbox className="size-4" /> Enquiries
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/admin/analytics" })}
          >
            <BarChart3 className="size-4" /> Analytics
          </Button>
          <Button size="sm" onClick={() => navigate({ to: "/admin/blog/new" })}>
            <Plus className="size-4" /> New Post
          </Button>
          <SignOutButton />
        </>
      }
    >
      <h1 className="text-2xl font-semibold">Blog Posts</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Create new articles, view past posts, schedule upcoming publications,
        and track reader views.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<FileText className="size-5" />}
          value={posts.length}
          label="Total Posts"
        />
        <StatCard
          icon={<Send className="size-5" />}
          value={posts.filter((p) => p.status === "published").length}
          label="Published"
        />
        <StatCard
          icon={<CalendarClock className="size-5" />}
          value={posts.filter((p) => p.status === "scheduled").length}
          label="Scheduled"
        />
        <StatCard
          icon={<Eye className="size-5" />}
          value={totalViews}
          label="Views (30d)"
        />
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <Button
              key={tab.value}
              size="sm"
              variant={statusFilter === tab.value ? "default" : "outline"}
              onClick={() => setStatusFilter(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search posts…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-5 py-3">Title</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Publish Date</th>
              <th className="px-5 py-3">Views (30d)</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-muted-foreground"
                >
                  Loading posts…
                </td>
              </tr>
            ) : filteredPosts.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-muted-foreground"
                >
                  No posts match this filter.
                </td>
              </tr>
            ) : (
              filteredPosts.map((post) => (
                <tr
                  key={post.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-5 py-4">
                    <span className="block font-medium">{post.heading}</span>
                    <span className="block text-xs text-muted-foreground">
                      /blog/{post.slug}
                      {post.category ? ` · ${post.category}` : ""}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle[post.status]}`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">
                    {formatDate(post.publish_date)}
                  </td>
                  <td className="px-5 py-4 font-medium">
                    {viewsById.get(post.id) ?? 0}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <Link
                        to="/blog/$slug"
                        params={{ slug: post.slug }}
                        title="View post"
                        className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Eye className="size-4" />
                      </Link>
                      <Link
                        to="/admin/blog/$id"
                        params={{ id: post.id }}
                        title="Edit post"
                        className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      {post.status !== "published" && (
                        <button
                          type="button"
                          onClick={() => void publishNow(post)}
                          title="Publish now"
                          className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Send className="size-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(post)}
                        title="Delete post"
                        className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete blog post?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete &ldquo;{confirmDelete?.heading}
            &rdquo;? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busyDelete}
              onClick={() => void confirmRemove()}
            >
              {busyDelete ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
