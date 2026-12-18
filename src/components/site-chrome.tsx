import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { SlotPicker, formatSlot } from "@/components/slot-picker";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  ["/", "Home"],
  ["/services", "Services"],
  ["/about", "About"],
  ["/blog", "Blog"],
  ["/contact", "Contact"],
] as const;

export function Brand({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <Link
      to="/"
      aria-label="Astral Tarot 24 Home"
      className="inline-flex items-center rounded-md bg-[#040208] px-1.5 py-0.5 ring-1 ring-primary/25 transition hover:ring-primary/55"
    >
      <img
        src="/assets/aistudio/logo-logo_875fa064.webp"
        alt="Astral Tarot 24"
        width={1536}
        height={1024}
        decoding="async"
        className={`${size === "lg" ? "h-12" : "h-10"} w-auto object-contain`}
      />
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="header-cosmos fixed inset-x-0 top-0 z-50 border-b border-border/50 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <Brand />
        <nav
          className="hidden items-center gap-7 md:flex"
          aria-label="Main navigation"
        >
          {links.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              activeProps={{ className: "text-primary" }}
              className="nav-link"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          <Button asChild variant="celestial" size="sm">
            <Link to="/contact">Book a reading</Link>
          </Button>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav
          className="border-t border-border bg-background px-5 py-5 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-4">
            {links.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="nav-link text-base"
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export const CONTACT_PHONE = "+91 85869 70405";
export const CONTACT_PHONE_DIGITS = "918586970405";
export const CONTACT_EMAIL = "appointment@astraltarot24.in";
export const CAL_LINK = "astraltarot24/tarot-reading";

export function SiteFooter() {
  return (
    <footer className="footer-cosmos border-t border-border py-12">
      <div className="ornament mb-10">✦ &nbsp; ✦ &nbsp; ✦</div>
      <div className="mx-auto grid max-w-5xl gap-10 px-5 md:grid-cols-4">
        <div>
          <Brand size="lg" />
          <p className="mt-5 text-sm leading-7 text-muted-foreground">
            Illuminating your path through the ancient wisdom of tarot and the
            cosmic language of numerology.
          </p>
        </div>
        <FooterList
          title="Services"
          items={[
            { label: "Tarot Card Reading", to: "/services" },
            { label: "Numerology + Tarot", to: "/services" },
            { label: "Online Reading", to: "/services" },
            { label: "Book a Session", to: "/contact" },
          ]}
        />
        <FooterList
          title="Navigate"
          items={[
            { label: "Home", to: "/" },
            { label: "About", to: "/about" },
            { label: "Blog", to: "/blog" },
            { label: "Contact", to: "/contact" },
          ]}
        />
        <div>
          <p className="eyebrow">Connect</p>
          <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
            <div>
              <span className="block text-xs uppercase tracking-wider text-primary/80">
                WhatsApp
              </span>
              <a
                href={`https://wa.me/${CONTACT_PHONE_DIGITS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-0.5 transition hover:text-primary"
              >
                {CONTACT_PHONE}
              </a>
            </div>
            <div>
              <span className="block text-xs uppercase tracking-wider text-primary/80">
                Email
              </span>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-block break-all py-0.5 transition hover:text-primary"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
            <p className="text-xs text-muted-foreground/85">
              Mon–Sat, 11am–7pm IST
            </p>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-5xl flex-col justify-between gap-3 border-t border-border px-5 pt-6 text-xs text-muted-foreground sm:flex-row">
        <span>© 2026 Astral Tarot 24. All rights reserved.</span>
        <span>Private &amp; Confidential Consultations</span>
      </div>
    </footer>
  );
}

function FooterList({
  title,
  items,
}: {
  title: string;
  items: Array<{
    label: string;
    to: "/" | "/services" | "/about" | "/blog" | "/contact";
  }>;
}) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              to={item.to}
              className="inline-flex items-center gap-2 py-0.5 transition hover:text-primary"
            >
              <span aria-hidden="true">✦</span>
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  copy,
}: {
  eyebrow?: string;
  title: string;
  copy?: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="section-title mt-3">{title}</h2>
      {copy && <p className="mt-4 text-muted-foreground">{copy}</p>}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  copy,
}: {
  eyebrow: string;
  title: string;
  copy: string;
}) {
  return (
    <section className="page-intro">
      <div className="mx-auto max-w-3xl px-5 text-center animate-rise">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="hero-title mt-4">{title}</h1>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-muted-foreground">
          {copy}
        </p>
      </div>
    </section>
  );
}

export function EnquiryForm({
  compact = false,
  source,
  initialReadingType = "",
}: {
  compact?: boolean;
  source?: "book-a-reading" | "contact-form";
  initialReadingType?: string;
}) {
  const effectiveSource =
    source ?? (compact ? "contact-form" : "book-a-reading");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    reading_type: initialReadingType,
    preferred_time: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [slotDate, setSlotDate] = useState<Date | undefined>();
  const [slot, setSlot] = useState<string | undefined>();
  const set =
    (key: keyof typeof form) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/contact-enquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          source: effectiveSource,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          reading_type: form.reading_type || null,
          preferred_time: form.preferred_time.trim() || null,
          message: form.message.trim() || null,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !result.ok) {
        toast.error("Your message could not be sent", {
          description:
            result.error || "Please try again or reach us on WhatsApp.",
        });
        return;
      }

      setSent(true);
      setSlotDate(undefined);
      setSlot(undefined);
      setForm({
        name: "",
        email: "",
        phone: "",
        reading_type: "",
        preferred_time: "",
        message: "",
      });
      toast.success("Thank you — your request has been received", {
        description: "We reply within a few hours during working hours.",
      });
    } catch {
      toast.error("Your message could not be sent", {
        description: "Please try again or reach us on WhatsApp.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel grid gap-4 p-6 md:grid-cols-2" onSubmit={onSubmit}>
      <Field label="Your name">
        <input
          required
          autoComplete="name"
          placeholder="Enter your name"
          value={form.name}
          onChange={set("name")}
        />
      </Field>
      <Field label="Email address">
        <input
          required
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={form.email}
          onChange={set("email")}
        />
      </Field>
      <Field label="WhatsApp / phone">
        <input
          type="tel"
          autoComplete="tel"
          placeholder="+91 00000 00000"
          value={form.phone}
          onChange={set("phone")}
        />
      </Field>
      <Field label="Type of reading">
        <select value={form.reading_type} onChange={set("reading_type")}>
          <option value="" disabled>
            Select a reading...
          </option>
          <option>One-on-one tarot reading</option>
          <option>Numerology + tarot combined</option>
          <option>Online reading</option>
        </select>
      </Field>
      {!compact && (
        <div className="md:col-span-2" id="schedule">
          <span className="eyebrow text-[0.72rem]">Schedule your slot</span>
          <div className="mt-2">
            <SlotPicker
              date={slotDate}
              slot={slot}
              onChange={(d, s) => {
                setSlotDate(d);
                setSlot(s);
                setForm((f) => ({
                  ...f,
                  preferred_time: d && s ? formatSlot(d, s) : "",
                }));
              }}
            />
          </div>
          {form.preferred_time && (
            <p className="mt-2 text-sm text-primary">
              Selected: {form.preferred_time}
            </p>
          )}
        </div>
      )}
      <div className="md:col-span-2">
        <Field label="Your message">
          <textarea
            rows={compact ? 3 : 4}
            placeholder="Share what's on your heart — what guidance are you seeking?"
            value={form.message}
            onChange={set("message")}
          />
        </Field>
      </div>
      <Button variant="celestial" className="md:col-span-2" disabled={busy}>
        {busy
          ? "Sending…"
          : sent
            ? "Send another message"
            : `Send my ${compact ? "message" : "enquiry"}`}
      </Button>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2">
      <span className="eyebrow text-[0.72rem]">{label}</span>
      {children}
    </label>
  );
}
