import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { posts as staticPosts } from "@/lib/posts";
import { deviceLabel, formatDate, readingTime } from "@/lib/blog-admin";
import {
  getPublicPostBySlugFn,
  recordPostViewFn,
} from "@/lib/blog-cms.functions";
import {
  isSafeHttpOrRelativeUrl,
  sanitizeClientHtml,
} from "@/lib/sanitize-client";
import { CallToAction } from "@/components/site-content";
import tarotHands from "@/assets/tarot-hands.jpg";
import {
  buildPageHead,
  resolveAbsoluteUrl,
  resolveSiteOrigin,
} from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const post = staticPosts.find((p) => p.slug === params.slug);
    const origin = resolveSiteOrigin();
    const title = post
      ? `${post.title} | Astral Tarot 24`
      : "The Astral Journal Article | Astral Tarot 24";
    const description =
      post?.text ??
      "Explore tarot card meanings, Vedic numerology guides, and intuitive spiritual insights from The Astral Journal at Astral Tarot 24.";
    const path = `/blog/${params.slug}`;

    return buildPageHead({
      title,
      description,
      path,
      type: "article",
      imageAlt: post?.alt ?? title,
      publishedTime: "2026-09-15T10:00:00.000Z",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post?.title ?? "The Astral Journal",
        description,
        url: resolveAbsoluteUrl(path),
        image: resolveAbsoluteUrl("/og-cover.jpg"),
        datePublished: "2026-09-15T10:00:00.000Z",
        author: {
          "@type": "Organization",
          name: "Astral Tarot 24",
          url: origin,
        },
        publisher: { "@id": `${origin}/#organization` },
        mainEntityOfPage: resolveAbsoluteUrl(path),
      },
    });
  },
  component: PostPage,
  notFoundComponent: () => (
    <main className="section-space mx-auto max-w-2xl px-5 text-center">
      <h1 className="section-title">Article not found</h1>
      <p className="mt-4 text-muted-foreground">
        This article may have moved or is not published yet.
      </p>
      <Link
        to="/blog"
        className="mt-6 inline-block text-sm uppercase text-primary"
      >
        ← Back to the journal
      </Link>
    </main>
  ),
  errorComponent: () => (
    <main className="section-space mx-auto max-w-2xl px-5 text-center">
      <h1 className="section-title">This article didn't load</h1>
      <Link
        to="/blog"
        className="mt-6 inline-block text-sm uppercase text-primary"
      >
        ← Back to the journal
      </Link>
    </main>
  ),
});

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function PostPage() {
  const { slug } = Route.useParams();
  const staticPost = staticPosts.find((p) => p.slug === slug);
  const recordedSlugRef = useRef<string | null>(null);

  const { data: livePost, isLoading } = useQuery({
    queryKey: ["post", slug],
    queryFn: () => getPublicPostBySlugFn({ data: { slug } }),
  });

  useEffect(() => {
    const postId = livePost?.id ?? (staticPost ? `seed-${slug}` : null);
    if (!postId || recordedSlugRef.current === slug) return;
    recordedSlugRef.current = slug;

    const tz =
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : null;
    const device = deviceLabel();

    void recordPostViewFn({
      data: {
        postId,
        device,
        country: tz,
      },
    }).catch(() => undefined);

    if (livePost && UUID_RE.test(livePost.id)) {
      void supabase
        .from("blog_post_views")
        .insert({
          post_id: livePost.id,
          device,
          country: tz,
        })
        .then(() => undefined);
    }
  }, [livePost, staticPost, slug]);

  if (!livePost && !staticPost) {
    if (isLoading)
      return (
        <main className="section-space px-5 text-center text-muted-foreground">
          Loading article…
        </main>
      );
    throw notFound();
  }

  const title = livePost?.heading ?? staticPost!.title;
  const sub = livePost?.sub_heading ?? staticPost?.text ?? null;
  const image = livePost?.featured_image ?? staticPost?.img ?? tarotHands;
  const category = livePost?.category ?? staticPost?.cat ?? "Journal";
  const date = livePost ? formatDate(livePost.publish_date) : "Sep 15, 2026";
  const mins = livePost ? readingTime(livePost.content) : 4;
  const safeVideo =
    livePost?.video_url && isSafeHttpOrRelativeUrl(livePost.video_url)
      ? livePost.video_url
      : null;

  return (
    <main id="main-content">
      <article className="section-space mx-auto max-w-3xl px-5">
        <p className="eyebrow">{category}</p>
        <h1 className="hero-title mt-4 text-4xl md:text-5xl">{title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {date} · {mins} min read
        </p>
        {isSafeHttpOrRelativeUrl(image) && (
          <img
            src={image}
            alt={staticPost?.alt ?? title}
            width={1200}
            height={800}
            decoding="async"
            fetchPriority="high"
            className="mt-8 w-full rounded-lg border border-border object-cover"
          />
        )}
        {sub && (
          <p className="mt-8 text-lg leading-8 text-muted-foreground">{sub}</p>
        )}

        {safeVideo && (
          <div className="mt-8 aspect-video overflow-hidden rounded-lg border border-border">
            <iframe
              src={safeVideo}
              title={title}
              allowFullScreen
              className="size-full"
            />
          </div>
        )}

        {livePost ? (
          <div
            className="admin-prose mt-8 leading-8 text-muted-foreground"
            dangerouslySetInnerHTML={{
              __html: sanitizeClientHtml(livePost.content),
            }}
          />
        ) : (
          <div className="mt-8 space-y-6 leading-8 text-muted-foreground">
            {staticPost!.body.map((para) => (
              <p key={para.slice(0, 24)}>{para}</p>
            ))}
          </div>
        )}

        <Link
          to="/blog"
          className="mt-12 inline-block text-sm uppercase text-primary"
        >
          ← Back to the journal
        </Link>
      </article>
      <CallToAction />
    </main>
  );
}
