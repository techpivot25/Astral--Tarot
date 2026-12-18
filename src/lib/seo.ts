export const SITE_NAME = "Astral Tarot 24";
export const DEFAULT_ORIGIN = "https://astraltarot24.in";
export const DEFAULT_OG_IMAGE_PATH = "/og-cover.jpg";
export const DEFAULT_OG_IMAGE_ALT =
  "Candlelit tarot card spread for intuitive tarot and numerology readings at Astral Tarot 24";

export function resolveSiteOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  const envOrigin =
    typeof process !== "undefined"
      ? process.env["APP_URL"] || process.env["URL"] || ""
      : "";
  if (envOrigin) {
    try {
      const parsed = new URL(envOrigin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to default canonical origin
    }
  }
  return DEFAULT_ORIGIN;
}

export function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const origin = resolveSiteOrigin();
  const normalizedPath = pathOrUrl.startsWith("/")
    ? pathOrUrl
    : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  publishedTime?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export function buildPageHead(input: PageSeoInput) {
  const canonicalUrl = resolveAbsoluteUrl(input.path);
  const imageUrl = resolveAbsoluteUrl(input.image || DEFAULT_OG_IMAGE_PATH);
  const imageAlt = input.imageAlt || DEFAULT_OG_IMAGE_ALT;
  const robots = input.noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1";

  const meta: Array<Record<string, string>> = [
    { title: input.title },
    { name: "description", content: input.description },
    { name: "robots", content: robots },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_IN" },
    { property: "og:type", content: input.type ?? "website" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:title", content: input.title },
    { property: "og:description", content: input.description },
    { property: "og:image", content: imageUrl },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "800" },
    { property: "og:image:alt", content: imageAlt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: input.title },
    { name: "twitter:description", content: input.description },
    { name: "twitter:image", content: imageUrl },
    { name: "twitter:image:alt", content: imageAlt },
  ];

  if (input.publishedTime) {
    meta.push({
      property: "article:published_time",
      content: input.publishedTime,
    });
  }

  const links = [{ rel: "canonical", href: canonicalUrl }];

  const jsonLdList = input.jsonLd
    ? Array.isArray(input.jsonLd)
      ? input.jsonLd
      : [input.jsonLd]
    : [];

  const scripts = jsonLdList.map((schema) => ({
    type: "application/ld+json",
    children: safeJsonLd(schema),
  }));

  return { meta, links, scripts };
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  const origin = resolveSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${origin}/#organization`,
    name: SITE_NAME,
    url: origin,
    logo: `${origin}/assets/aistudio/logo-logo_875fa064.webp`,
    image: `${origin}${DEFAULT_OG_IMAGE_PATH}`,
    description:
      "Personal tarot card readings and Vedic numerology consultations for clarity in relationships, career, and life path.",
    telephone: "+91-85869-70405",
    email: "appointment@astraltarot24.in",
    priceRange: "₹1,200 - ₹2,500",
    areaServed: ["India", "Worldwide"],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "11:00",
        closes: "19:00",
      },
    ],
  };
}
