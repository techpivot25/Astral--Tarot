import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Lock } from "lucide-react";
import { PageIntro } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { posts as staticPosts, categories } from "@/lib/posts";
import { formatDate, readingTime } from "@/lib/blog-admin";
import { listPublicPostsFn } from "@/lib/blog-cms.functions";
import { hasAdminSession } from "@/lib/admin-session";
import tarotHands from "@/assets/tarot-hands.jpg";
import {
  buildPageHead,
  resolveAbsoluteUrl,
  resolveSiteOrigin,
} from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  staticData: { sitemap: true },
  head: () => {
    const origin = resolveSiteOrigin();
    return buildPageHead({
      title: "The Astral Journal – Tarot & Numerology | Astral Tarot 24",
      description:
        "Read practical tarot card meanings, lunar phase guides, birth chart insights, and daily spiritual rituals curated by Astral Tarot 24.",
      path: "/blog",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Blog",
        name: "The Astral Journal",
        url: resolveAbsoluteUrl("/blog"),
        publisher: { "@id": `${origin}/#organization` },
      },
    });
  },
  component: BlogPage,
});

interface Card {
  slug: string;
  cat: string;
  title: string;
  img: string;
  alt: string;
  text: string;
  date: string;
  readMins: number;
}

function BlogPage() {
  const [filter, setFilter] = useState("All");

  const { data: published } = useQuery({
    queryKey: ["published-posts"],
    queryFn: () => listPublicPostsFn(),
  });

  const all: Card[] =
    published && published.length > 0
      ? published.map((p) => {
          const fallback = staticPosts.find((s) => s.slug === p.slug);
          return {
            slug: p.slug,
            cat: p.category ?? fallback?.cat ?? "Journal",
            title: p.heading,
            img: p.featured_image ?? fallback?.img ?? tarotHands,
            alt: fallback?.alt ?? p.heading,
            text:
              p.sub_heading ??
              p.content
                .replace(/<[^>]*>/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 150),
            date: formatDate(p.publish_date),
            readMins: readingTime(p.content),
          };
        })
      : staticPosts.map((p) => ({
          slug: p.slug,
          cat: p.cat,
          title: p.title,
          img: p.img,
          alt: p.alt,
          text: p.text,
          date: "Sep 15, 2026",
          readMins: 4,
        }));

  const cats = [...new Set([...categories, ...all.map((c) => c.cat)])];
  const visible = filter === "All" ? all : all.filter((p) => p.cat === filter);
  const featured = all[0];

  return (
    <main id="main-content">
      <PageIntro
        eyebrow="Insights & wisdom"
        title="The Astral Journal"
        copy="Tarot card meanings, numerology guides, and spiritual wisdom to illuminate your everyday path."
      />
      <section className="section-space">
        <div className="mx-auto max-w-5xl px-5">
          <div className="panel mb-8 flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <p className="text-sm text-muted-foreground">
              Manage articles, scheduling, rich editing, and view analytics.
            </p>
            <Button asChild variant="celestialOutline" size="sm">
              <Link
                to={hasAdminSession() ? "/admin/dashboard" : "/admin/login"}
              >
                <Lock className="size-3.5" /> Admin Panel
              </Link>
            </Button>
          </div>

          {featured && (
            <Link
              to="/blog/$slug"
              params={{ slug: featured.slug }}
              className="panel mb-16 grid overflow-hidden md:grid-cols-2"
            >
              <img
                src={featured.img}
                alt={featured.alt}
                width={1200}
                height={800}
                decoding="async"
                fetchPriority="high"
                className="h-full min-h-72 w-full object-cover"
              />
              <div className="flex flex-col justify-center p-8">
                <p className="eyebrow">Featured · {featured.cat}</p>
                <h2 className="mt-4 font-display text-3xl leading-tight md:text-4xl">
                  {featured.title}
                </h2>
                <p className="mt-4 leading-7 text-muted-foreground">
                  {featured.text}
                </p>
                <span className="mt-6 text-sm uppercase text-primary">
                  Read article →
                </span>
              </div>
            </Link>
          )}

          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`rounded-full border px-4 py-2 text-[.75rem] font-medium uppercase transition ${filter === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary"}`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {visible.map((p) => (
              <Link
                to="/blog/$slug"
                params={{ slug: p.slug }}
                className="panel overflow-hidden"
                key={p.slug}
              >
                <div className="relative">
                  <img
                    src={p.img}
                    alt={p.alt}
                    width={1200}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className="h-40 w-full object-cover opacity-60"
                  />
                  <span className="eyebrow absolute left-4 top-4 rounded bg-background/80 px-2 py-1 text-[.66rem]">
                    {p.cat}
                  </span>
                </div>
                <div className="p-6">
                  <p className="text-xs text-muted-foreground">
                    {p.date} · {p.readMins} min read
                  </p>
                  <h2 className="mt-3 font-display text-2xl leading-tight">
                    {p.title}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {p.text}
                  </p>
                  <p className="mt-5 text-xs uppercase text-primary">
                    Read article →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
