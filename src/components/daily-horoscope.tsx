import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  Heart,
  Loader2,
  RefreshCw,
  Sparkles,
  Sun,
} from "lucide-react";
import { SectionHeading } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getDailyHoroscope } from "@/lib/horoscope.functions";
import {
  HOROSCOPE_FOCUSES,
  ZODIAC_SIGNS,
  type DailyHoroscopeResult,
  type HoroscopeFocus,
} from "@/lib/horoscope-types";

export function DailyHoroscopeSection() {
  const [selectedSign, setSelectedSign] = useState<string>(
    ZODIAC_SIGNS[0]!.name,
  );
  const [focus, setFocus] = useState<HoroscopeFocus>("General");
  const [reading, setReading] = useState<DailyHoroscopeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSignInfo =
    ZODIAC_SIGNS.find((s) => s.name === selectedSign) ?? ZODIAC_SIGNS[0]!;

  async function handleGenerate(signName = selectedSign, focusArea = focus) {
    setLoading(true);
    setError(null);
    try {
      const result = await getDailyHoroscope({
        data: { sign: signName, focus: focusArea },
      });
      setReading(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your daily horoscope right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="daily-horoscope" className="section-space">
      <div className="mx-auto max-w-5xl px-5">
        <SectionHeading
          eyebrow="Celestial alignment"
          title="Daily Horoscope"
          copy="Select your zodiac sign and focus area to receive a personalized daily insight guided by the stars."
        />

        <div className="horoscope-cosmos panel p-6 md:p-8">
          <div>
            <p className="eyebrow text-[0.72rem]">1. Choose your zodiac sign</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {ZODIAC_SIGNS.map((sign) => {
                const active = sign.name === selectedSign;
                return (
                  <button
                    key={sign.name}
                    type="button"
                    onClick={() => setSelectedSign(sign.name)}
                    aria-pressed={active}
                    className={`flex flex-col items-center rounded-lg border px-3 py-3 text-center transition ${
                      active
                        ? "border-primary bg-primary/15 text-foreground shadow-[0_0_20px_var(--gold-glow)]"
                        : "border-border bg-deep/55 text-muted-foreground hover:border-primary/60 hover:bg-card/80 hover:text-foreground"
                    }`}
                  >
                    <span className="text-2xl leading-none text-primary">
                      {sign.symbol}
                    </span>
                    <span className="mt-2 font-body text-xs font-semibold uppercase tracking-wide text-foreground">
                      {sign.name}
                    </span>
                    <span className="mt-1 text-[0.7rem] text-muted-foreground">
                      {sign.dates}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-4 border-t border-border pt-6 md:flex-row md:items-end md:justify-between">
            <div className="flex-1">
              <label
                htmlFor="horoscope-focus"
                className="eyebrow block text-[0.72rem]"
              >
                2. Focus area
              </label>
              <select
                id="horoscope-focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value as HoroscopeFocus)}
                className="mt-2 max-w-sm"
              >
                {HOROSCOPE_FOCUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="celestial"
              disabled={loading}
              onClick={() => void handleGenerate()}
              className="shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Reading the stars…
                </>
              ) : reading?.sign === selectedSign && reading?.focus === focus ? (
                <>
                  <RefreshCw className="size-4" />
                  Refresh insight
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  Reveal {activeSignInfo.name} Horoscope
                </>
              )}
            </Button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground"
            >
              <p className="font-medium">Unable to generate horoscope</p>
              <p className="mt-1 text-muted-foreground">{error}</p>
            </div>
          )}

          {loading && !reading && (
            <div className="mt-6 rounded-lg border border-border bg-deep/40 p-8 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-primary" />
              <p className="mt-3 text-sm text-muted-foreground">
                Aligning today&apos;s celestial insight for{" "}
                {activeSignInfo.name}…
              </p>
            </div>
          )}

          {reading && (
            <div className="panel-bright mt-7 p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                <div className="flex items-center gap-4">
                  <span className="grid size-12 place-items-center rounded-full border border-primary/40 bg-primary/15 text-2xl text-primary">
                    {ZODIAC_SIGNS.find((s) => s.name === reading.sign)
                      ?.symbol ?? "✦"}
                  </span>
                  <div>
                    <p className="eyebrow text-[0.72rem]">
                      {reading.sign} · {reading.focus}
                    </p>
                    <h3 className="mt-1 font-display text-3xl leading-tight text-foreground md:text-4xl">
                      {reading.headline}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {reading.dateLabel}
                </p>
              </div>

              <p className="mt-5 text-base leading-7 text-foreground/90">
                {reading.overview}
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-deep/40 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Heart className="size-4" />
                    <span className="eyebrow text-[0.72rem]">
                      Love &amp; Connection
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                    {reading.love}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-deep/40 p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <Briefcase className="size-4" />
                    <span className="eyebrow text-[0.72rem]">
                      Career &amp; Path
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                    {reading.career}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-6 text-sm">
                  <div>
                    <span className="text-muted-foreground">
                      Lucky Number:{" "}
                    </span>
                    <strong className="text-primary">
                      {reading.luckyNumber}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Lucky Color: </span>
                    <strong className="text-primary">
                      {reading.luckyColor}
                    </strong>
                  </div>
                </div>

                <Link
                  to="/contact"
                  className="text-xs font-medium uppercase tracking-wider text-primary hover:underline"
                >
                  Book a personal reading →
                </Link>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-md border border-primary/25 bg-primary/5 p-3.5 text-sm text-muted-foreground">
                <Sun className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Cosmic Tip: </strong>
                  {reading.cosmicTip}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
