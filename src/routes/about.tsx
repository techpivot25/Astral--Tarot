import { createFileRoute } from "@tanstack/react-router";
import { Award, BookOpen, Clock3, Sparkles, Star, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import guideStory from "@/assets/guide-story.jpg";
import { CallToAction } from "@/components/site-content";
import { PageIntro, SectionHeading } from "@/components/site-chrome";
import { buildPageHead, resolveAbsoluteUrl } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () =>
    buildPageHead({
      title: "About Your Tarot Guide | Astral Tarot 24",
      description:
        "Discover over a decade of Rider-Waite tarot and Vedic numerology practice at Astral Tarot 24—compassionate, confidential readings tailored to you.",
      path: "/about",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: "About Your Tarot Guide | Astral Tarot 24",
        url: resolveAbsoluteUrl("/about"),
        description:
          "Over ten years of Rider-Waite tarot, Vedic numerology, and past life regression experience.",
      },
    }),
  component: AboutPage,
});
function AboutPage() {
  const stats = [
    ["10+", "Years of practice"],
    ["500+", "Readings delivered"],
    ["24/7", "Availability"],
    ["100%", "Confidential"],
  ];
  const expertise: Array<[LucideIcon, string]> = [
    [Award, "Certified tarot reader"],
    [Star, "Vedic numerology"],
    [Sparkles, "Numerology"],
    [BookOpen, "Past life regression"],
    [Users, "500+ readings delivered"],
    [Clock3, "Available 24/7"],
  ];
  return (
    <main id="main-content">
      <PageIntro
        eyebrow="The reader behind the cards"
        title="Meet Your Guide Through the Stars"
        copy="A decade of practice, thousands of readings, and one unwavering belief — the universe always has a message for you."
      />
      <section className="py-12">
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 px-5 md:grid-cols-4">
          {stats.map(([n, l]) => (
            <div className="panel-bright p-5 text-center" key={l}>
              <p className="font-display text-2xl text-primary">{n}</p>
              <p className="eyebrow mt-2 text-[.66rem]">{l}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="section-space">
        <div className="mx-auto grid max-w-4xl items-center gap-10 px-5 md:grid-cols-2">
          <div className="relative">
            <img
              src={guideStory}
              alt="Tarot and numerology guide lighting a traditional diya lamp at Astral Tarot 24"
              width={912}
              height={1200}
              loading="lazy"
              decoding="async"
              className="h-80 w-full rounded-lg object-cover sm:h-[28rem] md:h-[34rem]"
            />
            <div className="panel-bright absolute bottom-3 right-3 p-4 text-center sm:-bottom-4 sm:-right-4">
              <strong className="font-display text-primary">10+</strong>
              <span className="block text-xs uppercase">years of practice</span>
            </div>
          </div>
          <div>
            <p className="eyebrow">My story</p>
            <h2 className="section-title mt-3">My Journey to the Cards</h2>
            <div className="mt-6 space-y-4 leading-7 text-muted-foreground">
              <p>
                My relationship with tarot began over ten years ago, not as a
                profession, but as a personal lifeline. During a period of
                profound uncertainty, a single reading shifted something deep
                within me.
              </p>
              <p>
                That experience set me on a path of dedicated study in
                Rider–Waite tradition, Vedic numerology, and the ancient wisdom
                of the Major Arcana.
              </p>
              <p>
                Today, Astral Tarot 24 is the culmination of that journey — a
                sacred space where seekers find clarity, healing, and direction.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="section-space bg-deep/60">
        <div className="mx-auto max-w-3xl px-5">
          <SectionHeading eyebrow="Guiding principle" title="My Philosophy" />
          <blockquote className="panel-bright p-8 text-center text-lg italic leading-8">
            “Tarot does not tell you what will happen. It shows you what is
            already happening — beneath the surface, in the language of symbols
            and archetypes — so you can make choices from a place of awareness
            rather than fear.”
          </blockquote>
        </div>
      </section>
      <section className="section-space">
        <div className="mx-auto max-w-4xl px-5">
          <SectionHeading eyebrow="Expertise" title="Training & Expertise" />
          <div className="grid gap-4 md:grid-cols-3">
            {expertise.map(([Icon, t]) => (
              <div className="panel-bright p-6" key={String(t)}>
                <Icon className="size-5 text-primary" />
                <h3 className="mt-4 font-display text-2xl leading-tight">
                  {String(t)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Grounded in years of study, practice, and compassionate
                  guidance.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <CallToAction
        title="Ready to connect?"
        copy="Book a session and experience a reading that speaks directly to your soul."
      />
    </main>
  );
}
