import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PostEditor } from "@/components/admin/post-editor";
import { getAdminPostByIdFn } from "@/lib/blog-cms.functions";

export const Route = createFileRoute("/_authenticated/admin/blog/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Edit Blog Post | Astral Tarot 24" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditPost,
});

function EditPost() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-post", id],
    queryFn: () => getAdminPostByIdFn({ data: { id } }),
  });

  if (isLoading)
    return (
      <div className="admin-shell grid min-h-screen place-items-center bg-background text-muted-foreground">
        Loading post…
      </div>
    );
  if (!data)
    return (
      <div className="admin-shell grid min-h-screen place-items-center bg-background text-muted-foreground">
        This post could not be found.
      </div>
    );
  return <PostEditor post={data} />;
}
