import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  EnquiryForm,
  PageIntro,
} from "@/components/site-chrome";
import { buildPageHead, resolveAbsoluteUrl } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () =>
    buildPageHead({
      title: "Book a Tarot Reading | Astral Tarot 24",
      description:
        "Schedule your personal tarot or numerology reading online or via WhatsApp with Astral Tarot 24. Pick a time slot and receive prompt confirmation.",
      path: "/contact",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: "Book a Tarot Reading | Astral Tarot 24",
        url: resolveAbsoluteUrl("/contact"),
        description:
          "Book a personal tarot reading, Vedic numerology session, or online consultation.",
      },
    }),
  component: ContactPage,
});
function ContactPage() {
  const info = [
    [MapPin, "Availability", "Monday – Saturday, 11am–7pm IST"],
    [MessageCircle, "WhatsApp", CONTACT_PHONE],
    [Mail, "Email", CONTACT_EMAIL],
    [Clock, "Online readings", "Available worldwide via video call or chat"],
  ] as const;
  return (
    <main id="main-content">
      <PageIntro
        eyebrow="Get in touch"
        title="Begin Your Reading"
        copy="Reach out via the form below or WhatsApp. We confirm appointments within a few hours."
      />
      <section className="section-space">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 md:grid-cols-[.75fr_1.25fr]">
          <div className="space-y-5">
            <div className="panel p-7">
              <h2 className="font-display text-3xl leading-tight">
                Contact details
              </h2>
              <div className="mt-6 space-y-6">
                {info.map(([Icon, t, d]) => (
                  <div className="flex gap-4" key={t}>
                    <Icon className="mt-1 size-4 shrink-0 text-primary" />
                    <div>
                      <p className="eyebrow text-[.7rem]">{t}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-7 text-xs italic text-muted-foreground">
                All requests and enquiries receive a reply during working hours.
              </p>
            </div>
            <div className="panel-bright p-7">
              <h2 className="font-display text-3xl leading-tight">
                Ready to start?
              </h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Pick a date and a free time slot in the form, and we will
                confirm your reading within a few hours.
              </p>
              <a
                href="#schedule"
                className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-xs font-medium uppercase tracking-wide text-primary-foreground transition hover:opacity-90"
              >
                <CalendarDays className="size-4" /> Schedule a reading
              </a>
            </div>
          </div>
          <div>
            <h2 className="mb-5 font-display text-3xl leading-tight">
              Send us a message
            </h2>
            <EnquiryForm source="book-a-reading" />
          </div>
        </div>
      </section>
    </main>
  );
}
