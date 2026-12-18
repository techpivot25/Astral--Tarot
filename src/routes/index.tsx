import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import tarotHands from "@/assets/tarot-hands.jpg";
import astrologyWheel from "@/assets/astrology-wheel.jpg";
import onlineReading from "@/assets/online-reading.jpg";
import { EnquiryForm, SectionHeading } from "@/components/site-chrome";
import { ServiceCards, TransformAreasStrip } from "@/components/site-content";
import { DailyHoroscopeSection } from "@/components/daily-horoscope";
import { HeroGalaxy } from "@/components/hero-galaxy";
import { JupiterPlanet, SaturnPlanet } from "@/components/hero-planets";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Astral Tarot 24 | Tarot & Numerology Readings" },
      {
        name: "description",
        content:
          "Personal tarot and numerology readings that illuminate your path, clarify your present, and guide your future.",
      },
      {
        property: "og:title",
        content: "Astral Tarot 24 | Tarot & Numerology Readings",
      },
      {
        property: "og:description",
        content: "Unlock the secrets the stars hold for you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <main>
      <section className="relative flex min-h-[88vh] items-center justify-center overflow-hidden border-b border-border/40 px-5 pt-20 text-center">
        <HeroGalaxy />
        <div className="celestial-ring-outer pointer-events-none" />
        <div className="celestial-ring pointer-events-none" />
        <JupiterPlanet className="absolute right-[7%] top-[14%]" />
        <SaturnPlanet className="absolute bottom-[16%] left-[5%]" />
        <div className="relative z-10 max-w-3xl animate-rise">
          <p className="eyebrow">Astral Tarot 24</p>
          <h1 className="hero-script-title mt-5">
            Unlock the Secrets
            <br />
            the Stars Hold for You
          </h1>
          <div className="ornament my-6">✦ &nbsp; ✦ &nbsp; ✦</div>
          <p className="mx-auto max-w-xl leading-7 text-muted-foreground">
            Astral Tarot 24 offers deeply personal tarot and numerology readings
            — illuminating your past, clarifying your present, and guiding your
            future.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="celestial">
              <Link to="/contact">Book a reading</Link>
            </Button>
            <Button asChild variant="celestialOutline">
              <Link to="/services">Explore services</Link>
            </Button>
          </div>
        </div>
      </section>
      <section className="section-space bg-deep/50">
        <div className="mx-auto max-w-5xl px-5">
          <SectionHeading
            eyebrow="Sacred offerings"
            title="Sacred Pathways"
            copy="Choose the reading that resonates with your soul's journey."
          />
          <ServiceCards />
          <TransformAreasStrip />
        </div>
      </section>
      <DailyHoroscopeSection />
      <section className="section-space bg-deep/50">
        <div className="mx-auto max-w-5xl px-5">
          <SectionHeading
            eyebrow="The major arcana"
            title="The Cards Speak"
            copy="Each card holds a universe of meaning. Hover to reveal the wisdom within."
          />
          <div className="tarot-fan">
            {[
              tarotHands,
              astrologyWheel,
              onlineReading,
              tarotHands,
              astrologyWheel,
            ].map((img, i) => (
              <img
                key={i}
                src={img}
                alt={`Mystical tarot card ${i + 1}`}
                width={1200}
                height={800}
                loading="lazy"
                className="tarot-card"
              />
            ))}
          </div>
          <p className="mt-10 text-center text-sm italic text-muted-foreground">
            Hover over each card to reveal its sacred meaning.
          </p>
        </div>
      </section>
      <section className="section-space">
        <div className="mx-auto max-w-5xl px-5">
          <SectionHeading
            eyebrow="Testimonials"
            title="Voices from the Journey"
            copy="Real experiences from seekers who found their path."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                quote:
                  "Every reading feels like opening a window I didn't know was there. I felt seen and understood.",
                name: "Ankita Singh",
              },
              {
                quote:
                  "The numerology and tarot combination brought remarkable clarity to a difficult turning point.",
                name: "Jatin Kaushik",
              },
              {
                quote:
                  "A compassionate, grounded, and deeply accurate reading. I left with peace and direction.",
                name: "Roshika",
              },
            ].map(({ quote, name }) => (
              <figure className="panel p-6" key={name}>
                <div className="text-primary">★★★★★</div>
                <blockquote className="mt-4 italic leading-7 text-muted-foreground">
                  “{quote}”
                </blockquote>
                <figcaption className="mt-5 text-sm text-primary">
                  — {name}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section className="section-space bg-deep/50">
        <div className="mx-auto max-w-2xl px-5">
          <SectionHeading
            eyebrow="Connect with the stars"
            title="Begin Your Journey"
            copy="The stars are aligned. Your reading awaits. Reach out and take the first step toward clarity."
          />
          <EnquiryForm compact source="contact-form" />
        </div>
      </section>
    </main>
  );
}
