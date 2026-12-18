import { Link } from "@tanstack/react-router";
import { HeartPulse, Infinity as InfinityIcon, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import tarotHands from "@/assets/tarot-hands.jpg";
import astrologyWheel from "@/assets/astrology-wheel.jpg";
import onlineReading from "@/assets/online-reading.jpg";

export type ServiceVariant = "tarot" | "wheel" | "cosmos";

export const services: Array<{
  title: string;
  image: string;
  variant: ServiceVariant;
  price: string;
  duration: string;
  eyebrow: string;
  desc: string;
}> = [
  {
    title: "One-on-One Tarot Reading",
    image: tarotHands,
    variant: "tarot",
    price: "₹1,500",
    duration: "60 minutes",
    eyebrow: "A deeply personal journey through the cards",
    desc: "This individual reading offers personal guidance across relationships, career, life purpose, and the questions closest to your heart.",
  },
  {
    title: "Numerology + Tarot Combined",
    image: astrologyWheel,
    variant: "wheel",
    price: "₹2,500",
    duration: "90 minutes",
    eyebrow: "The cosmos and the cards, together for you",
    desc: "A layered session blending your birth chart with tarot for cosmic insights into your present path, patterns, and possibilities.",
  },
  {
    title: "Online Reading",
    image: onlineReading,
    variant: "cosmos",
    price: "From ₹1,200",
    duration: "45–60 minutes",
    eyebrow: "Cosmic connection from anywhere",
    desc: "Connect from anywhere in the world by secure video call and receive the same personal, intuitive guidance from the comfort of home.",
  },
];

const KEY_LIFE_AREAS = [
  {
    title: "Health",
    subtitle: "Vitality · Healing · Emotional Balance",
    icon: HeartPulse,
  },
  {
    title: "Wealth & Career",
    subtitle: "Abundance · New Opportunities · Growth · Stability",
    icon: TrendingUp,
  },
  {
    title: "Relationships",
    subtitle: "Harmony · Deeper Connection · Healing Past Patterns",
    icon: InfinityIcon,
  },
] as const;

export function ServiceMedia({
  src,
  alt,
  variant,
  className = "h-52 w-full",
}: {
  src: string;
  alt: string;
  variant: ServiceVariant;
  className?: string;
}) {
  const panClass =
    variant === "tarot"
      ? "service-pan-tarot"
      : variant === "wheel"
        ? "service-pan-wheel"
        : "service-pan-cosmos";

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="size-full transition-transform duration-700 ease-out group-hover:scale-105">
        <img
          src={src}
          alt={alt}
          width={1200}
          height={800}
          loading="lazy"
          decoding="async"
          className={`size-full object-cover ${panClass}`}
        />
      </div>

      {/* Subtle ambient astral sheen & bottom blend */}
      <div
        aria-hidden="true"
        className="service-sheen pointer-events-none absolute inset-0 mix-blend-screen"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
      />

      {variant === "tarot" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="service-candle-glow absolute right-[3%] top-[10%] size-28 rounded-full mix-blend-screen" />
          <span
            className="service-ember absolute right-[16%] top-[44%] size-1 rounded-full bg-amber-200/90"
            style={{ animationDelay: "0s" }}
          />
          <span
            className="service-ember absolute right-[20%] top-[56%] size-1.5 rounded-full bg-amber-300/80"
            style={{ animationDelay: "1.6s" }}
          />
          <span
            className="service-ember absolute left-[38%] top-[62%] size-1 rounded-full bg-amber-100/75"
            style={{ animationDelay: "3.1s" }}
          />
        </div>
      )}

      {variant === "wheel" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="service-wheel-aura absolute left-1/2 top-1/2 size-44 rounded-full opacity-65 mix-blend-screen transition-opacity duration-500 group-hover:opacity-90" />
          <div className="service-wheel-ring absolute left-1/2 top-1/2 size-36 rounded-full border border-dashed border-amber-200/30" />
          <span
            className="service-twinkle-star absolute left-[20%] top-[24%] size-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_rgba(253,230,138,0.9)]"
            style={{ animationDelay: "0.4s" }}
          />
          <span
            className="service-twinkle-star absolute right-[18%] top-[22%] size-1 rounded-full bg-violet-200 shadow-[0_0_8px_rgba(221,214,254,0.9)]"
            style={{ animationDelay: "1.7s" }}
          />
        </div>
      )}

      {variant === "cosmos" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="service-horizon-glow absolute bottom-[8%] left-1/2 h-24 w-48 -translate-x-1/2 rounded-full mix-blend-screen" />
          <div className="service-sky-glint absolute left-[18%] top-[22%] h-[1.5px] w-16 rounded-full" />
          <span
            className="service-twinkle-star absolute left-[22%] top-[26%] size-1 rounded-full bg-amber-100 shadow-[0_0_8px_rgba(255,243,196,0.95)]"
            style={{ animationDelay: "0.2s" }}
          />
          <span
            className="service-twinkle-star absolute left-[52%] top-[18%] size-1.5 rounded-full bg-amber-200 shadow-[0_0_10px_rgba(253,224,132,0.95)]"
            style={{ animationDelay: "1.1s" }}
          />
          <span
            className="service-twinkle-star absolute right-[24%] top-[34%] size-1 rounded-full bg-sky-100 shadow-[0_0_8px_rgba(224,242,254,0.95)]"
            style={{ animationDelay: "2.1s" }}
          />
        </div>
      )}
    </div>
  );
}

export function ServiceCards() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {services.map((service) => (
        <article
          key={service.title}
          className="panel group flex flex-col overflow-hidden"
        >
          <ServiceMedia
            src={service.image}
            alt={`${service.title} – ${service.eyebrow}`}
            variant={service.variant}
            className="h-52 w-full"
          />
          <div className="flex flex-1 flex-col p-6">
            <h3 className="font-display text-3xl leading-tight text-foreground">
              {service.title}
            </h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {service.desc}
            </p>
            <div className="mt-auto pt-5">
              <div className="flex items-center justify-between text-xs uppercase text-primary">
                <span>{service.duration}</span>
                <span>{service.price}</span>
              </div>
              <Button
                asChild
                variant="celestial"
                size="sm"
                className="mt-4 w-full"
              >
                <Link to="/contact">Book a meeting</Link>
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function TransformAreasStrip() {
  return (
    <div className="mt-12 text-center">
      <div className="key-areas-ribbon mx-auto inline-flex items-center gap-3 rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-[0.14em]">
        <span>✦</span>
        <span>Transform Your Life in Key Areas</span>
        <span>✦</span>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {KEY_LIFE_AREAS.map(({ title, subtitle, icon: Icon }) => (
          <div
            key={title}
            className="panel-bright flex flex-col items-center px-5 py-6 text-center"
          >
            <span className="medallion-badge grid size-14 place-items-center rounded-full">
              <Icon className="size-6" />
            </span>
            <h3 className="mt-4 font-display text-2xl leading-tight text-foreground">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {subtitle}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CallToAction({
  title = "Ready to begin?",
  copy = "The cards are waiting. Your path is ready to be revealed.",
}: {
  title?: string;
  copy?: string;
}) {
  return (
    <section className="section-space text-center">
      <div className="ornament mb-5">✦</div>
      <h2 className="section-title">{title}</h2>
      <p className="mt-3 text-muted-foreground">{copy}</p>
      <Button asChild variant="celestial" className="mt-7">
        <Link to="/contact">Book your reading</Link>
      </Button>
    </section>
  );
}
