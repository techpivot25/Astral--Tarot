import { createServerFn } from "@tanstack/react-start";
import { attachAdminAuth } from "./admin-session";
import type {
  AdminAnalyticsDTO,
  BlogPostRow,
  PostStatus,
} from "./blog-cms.types";

export const listPublicPostsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<BlogPostRow[]> => {
    const { listPublicPosts } = await import("./blog-cms.server");
    return listPublicPosts();
  },
);

export const getPublicPostBySlugFn = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !input.slug.trim()) {
      throw new Error("Invalid post slug.");
    }
    return { slug: input.slug.trim() };
  })
  .handler(async ({ data }): Promise<BlogPostRow | null> => {
    const { getPublicPostBySlug } = await import("./blog-cms.server");
    return getPublicPostBySlug(data.slug);
  });

export const recordPostViewFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      postId: string;
      device?: string | null;
      country?: string | null;
    }) => {
      if (!input || typeof input.postId !== "string" || !input.postId.trim()) {
        throw new Error("Invalid post ID.");
      }
      return {
        postId: input.postId.trim(),
        device: input.device ?? null,
        country: input.country ?? null,
      };
    },
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { recordPostView } = await import("./blog-cms.server");
    recordPostView(data);
    return { ok: true };
  });

export const listAdminPostsFn = createServerFn({ method: "GET" })
  .middleware([attachAdminAuth])
  .handler(async (): Promise<BlogPostRow[]> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { listAdminPosts } = await import("./blog-cms.server");
    return listAdminPosts();
  });

export const getAdminPostByIdFn = createServerFn({ method: "GET" })
  .middleware([attachAdminAuth])
  .inputValidator((input: { id: string }) => {
    if (!input || typeof input.id !== "string" || !input.id.trim()) {
      throw new Error("Post ID is required.");
    }
    return { id: input.id.trim() };
  })
  .handler(async ({ data }): Promise<BlogPostRow | null> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { getAdminPostById } = await import("./blog-cms.server");
    return getAdminPostById(data.id);
  });

export const saveAdminPostFn = createServerFn({ method: "POST" })
  .middleware([attachAdminAuth])
  .inputValidator(
    (input: {
      id?: string;
      heading: string;
      sub_heading?: string | null;
      slug: string;
      content: string;
      featured_image?: string | null;
      video_url?: string | null;
      category?: string | null;
      status: PostStatus;
      publish_date: string;
    }) => {
      if (
        !input ||
        typeof input.heading !== "string" ||
        !input.heading.trim()
      ) {
        throw new Error("Heading is required.");
      }
      if (
        input.status !== "draft" &&
        input.status !== "scheduled" &&
        input.status !== "published"
      ) {
        throw new Error("Invalid status.");
      }
      return input;
    },
  )
  .handler(async ({ data }): Promise<BlogPostRow> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { saveAdminPost } = await import("./blog-cms.server");
    return saveAdminPost(data);
  });

export const deleteAdminPostFn = createServerFn({ method: "POST" })
  .middleware([attachAdminAuth])
  .inputValidator((input: { id: string }) => {
    if (!input || typeof input.id !== "string" || !input.id.trim()) {
      throw new Error("Post ID is required.");
    }
    return { id: input.id.trim() };
  })
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { deleteAdminPost } = await import("./blog-cms.server");
    deleteAdminPost(data.id);
    return { ok: true };
  });

export const publishAdminPostNowFn = createServerFn({ method: "POST" })
  .middleware([attachAdminAuth])
  .inputValidator((input: { id: string }) => {
    if (!input || typeof input.id !== "string" || !input.id.trim()) {
      throw new Error("Post ID is required.");
    }
    return { id: input.id.trim() };
  })
  .handler(async ({ data }): Promise<BlogPostRow> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { publishAdminPostNow } = await import("./blog-cms.server");
    return publishAdminPostNow(data.id);
  });

export const getAdminAnalyticsFn = createServerFn({ method: "GET" })
  .middleware([attachAdminAuth])
  .inputValidator((input?: { days?: number; postId?: string | null }) => ({
    days: typeof input?.days === "number" ? input.days : 7,
    postId: typeof input?.postId === "string" ? input.postId : null,
  }))
  .handler(async ({ data }): Promise<AdminAnalyticsDTO> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { getAdminAnalytics } = await import("./blog-cms.server");
    return getAdminAnalytics(data);
  });

export const uploadBlogMediaFn = createServerFn({ method: "POST" })
  .middleware([attachAdminAuth])
  .inputValidator((input: { mimeType: string; base64Data: string }) => {
    if (
      !input ||
      typeof input.mimeType !== "string" ||
      typeof input.base64Data !== "string"
    ) {
      throw new Error("Invalid upload payload.");
    }
    return input;
  })
  .handler(async ({ data }): Promise<{ url: string }> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    await verifyAdminRequest();
    const { saveUploadedMedia } = await import("./blog-cms.server");
    return { url: saveUploadedMedia(data) };
  });
