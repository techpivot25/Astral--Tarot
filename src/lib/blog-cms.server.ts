import "@tanstack/react-start/server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sanitizeHtml from "sanitize-html";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type {
  AdminAnalyticsDTO,
  BlogPostRow,
  BlogViewRow,
  PerPostAnalyticsRow,
  PostStatus,
} from "./blog-cms.types";

const IS_SERVERLESS = Boolean(
  process.env["NETLIFY"] || process.env["AWS_LAMBDA_FUNCTION_NAME"],
);
const DATA_DIR = IS_SERVERLESS
  ? "/tmp/astral-data"
  : path.resolve(process.cwd(), "data");
const CMS_FILE = path.resolve(DATA_DIR, "blog-cms.json");
const UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");

interface CmsStore {
  posts: BlogPostRow[];
  views: BlogViewRow[];
  deletedSeedSlugs: string[];
}

const INITIAL_SEED_POSTS: Array<{
  slug: string;
  category: string;
  heading: string;
  sub_heading: string;
  paragraphs: string[];
}> = [
  {
    slug: "the-fool-new-beginnings",
    category: "Tarot Meanings",
    heading: "The Fool: Embracing New Beginnings Without Fear",
    sub_heading:
      "The Fool is the most misunderstood card in the Major Arcana. Far from representing foolishness, it carries the energy of pure potential.",
    paragraphs: [
      "The Fool stands at the very beginning of the Major Arcana, numbered zero — the moment before the first step, when every path is still open. Far from representing foolishness, the card carries the energy of pure potential.",
      "When The Fool appears in a reading, it usually answers a question about a beginning: a move, a relationship, a career change, a decision that feels larger than the information available. The card does not promise an easy road. It suggests that the leap itself is the lesson.",
      "In a practical reading, look at the cards surrounding The Fool. Beside cups, the beginning is emotional. Beside pentacles, it concerns work or money. Beside swords, a decision must be spoken aloud before it can move.",
    ],
  },
  {
    slug: "mercury-retrograde-meaning",
    category: "Numerology",
    heading: "Mercury Retrograde: What It Actually Means for You",
    sub_heading:
      "There is more to Mercury retrograde than communication breakdowns and old situations returning.",
    paragraphs: [
      "Mercury retrograde is the period when Mercury appears to move backwards through the zodiac from our vantage point on Earth. It happens three or four times a year, for roughly three weeks each time.",
      "Mercury governs communication, contracts, travel and the small mechanics of daily life. During the retrograde these areas often ask for a second look rather than a fresh start — reread the message, confirm the booking, revisit the conversation you left unfinished.",
      "The most useful approach is not avoidance but attention. Sign what must be signed, but read it twice. Travel if you must, but leave margin. Old names resurfacing are an invitation to close something, not always to reopen it.",
    ],
  },
  {
    slug: "lunar-phases-tarot-practice",
    category: "Tarot & Numerology",
    heading: "Reading the Moon: How Lunar Phases Amplify Your Tarot Practice",
    sub_heading:
      "The moon has guided mystics, farmers, and lovers for millennia. Aligning your tarot practice adds deeper rhythm.",
    paragraphs: [
      "The moon moves through its full cycle in about twenty-nine and a half days, and each phase carries a distinct quality that a tarot practice can borrow.",
      "At the new moon, pull for intentions: what wants to begin. Through the waxing phase, pull for what needs feeding. At the full moon, pull for what is now visible — this is the clearest moment for questions you have avoided. Through the waning phase, pull for release.",
      "Keeping a simple lunar journal for three cycles is enough to see the pattern. The cards do not change, but the questions you bring to them do.",
    ],
  },
  {
    slug: "the-tower-card-meaning",
    category: "Tarot Meanings",
    heading: "The Tower Card: Why Destruction Is Sometimes the Greatest Gift",
    sub_heading:
      "No card creates more fear than The Tower. Yet its message is one of release, truth, and renewal.",
    paragraphs: [
      "The Tower shows a structure struck by lightning, its occupants falling. Understandably, no card in the deck creates more fear when it lands on the table.",
      "What The Tower describes is a structure that was already unsound. The lightning reveals rather than causes. In readings it often arrives alongside relief — the job you knew you had outgrown, the arrangement that only held together through effort.",
      "The kind approach to a Tower reading is to ask what is actually falling and what remains standing. Almost always, more remains than the querent expects.",
    ],
  },
  {
    slug: "venus-in-your-birth-chart",
    category: "Numerology",
    heading:
      "Venus in Your Birth Chart: Love, Beauty, and What You Truly Value",
    sub_heading:
      "Venus reveals how you attract and experience love, what brings you joy, and what you consider beautiful.",
    paragraphs: [
      "Venus in a birth chart describes how you love rather than whom. Its sign shows the texture of your affection; its house shows the area of life where you seek beauty and ease.",
      "Venus in an earth sign tends to express love through reliability and shared resources. In water, through emotional attunement. In air, through conversation and shared ideas. In fire, through enthusiasm and pursuit.",
      "Reading Venus alongside the Lovers or the Two of Cups in a tarot spread often clarifies a relationship question faster than either method alone.",
    ],
  },
  {
    slug: "daily-tarot-practice",
    category: "Practice & Ritual",
    heading: "How to Build a Daily Tarot Practice That Actually Sticks",
    sub_heading:
      "A daily tarot practice is one of the most transformative habits a seeker can develop.",
    paragraphs: [
      "Most daily tarot practices fail because they are too ambitious. A three-card spread with written interpretation every morning is a project, not a habit.",
      "Start with one card and one sentence. Draw before the day begins, write a single line about what the card might be pointing at, and close the notebook. The whole practice takes ninety seconds.",
      "After a month, read the sentences back. The value of the practice is rarely in any single day's card — it is in the pattern that becomes visible only across weeks.",
    ],
  },
];

function createDefaultStore(): CmsStore {
  const baseDate = "2026-09-15T10:00:00.000Z";
  return {
    posts: INITIAL_SEED_POSTS.map((p) => ({
      id: `seed-${p.slug}`,
      heading: p.heading,
      sub_heading: p.sub_heading,
      slug: p.slug,
      content: p.paragraphs.map((text) => `<p>${text}</p>`).join("\n"),
      featured_image: null,
      video_url: null,
      category: p.category,
      status: "published" as const,
      publish_date: baseDate,
      created_at: baseDate,
      updated_at: baseDate,
    })),
    views: [],
    deletedSeedSlugs: [],
  };
}

function readStore(): CmsStore {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CMS_FILE)) {
    const initial = createDefaultStore();
    fs.writeFileSync(CMS_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const parsed = JSON.parse(
      fs.readFileSync(CMS_FILE, "utf8"),
    ) as Partial<CmsStore>;
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      views: Array.isArray(parsed.views) ? parsed.views : [],
      deletedSeedSlugs: Array.isArray(parsed.deletedSeedSlugs)
        ? parsed.deletedSeedSlugs
        : [],
    };
  } catch {
    return createDefaultStore();
  }
}

function writeStore(store: CmsStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${CMS_FILE}.${randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpFile, CMS_FILE);
}

export function sanitizePostHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "strike",
      "sub",
      "sup",
      "span",
      "font",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "blockquote",
      "pre",
      "code",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "hr",
      "div",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "style"],
      font: ["face", "size", "color"],
      "*": ["style", "align"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https"],
      a: ["http", "https", "mailto"],
    },
    allowProtocolRelative: false,
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
        "background-color": [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
        "text-align": [/^(left|right|center|justify)$/],
        "font-family": [/^[a-zA-Z0-9\s,"'-]+$/],
        "font-size": [/^\d+(?:px|pt|em|rem|%)$/],
        "border-collapse": [/^collapse$/],
        border: [/^[\w\s#().,%-]+$/],
        width: [/^\d+(?:px|%)$/],
        "max-width": [/^\d+(?:px|%)$/],
        padding: [/^\d+(?:px|em|rem)(?:\s+\d+(?:px|em|rem))*$/],
        "border-radius": [/^\d+(?:px|em|rem)$/],
      },
    },
  });
}

function sanitizeOptionalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function cleanSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function isPostLive(post: BlogPostRow, nowMs = Date.now()): boolean {
  if (post.status === "draft") return false;
  return new Date(post.publish_date).getTime() <= nowMs;
}

async function fetchSupabasePublicPosts(): Promise<BlogPostRow[]> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return [];
  try {
    const sb = createClient<Database>(url, key, {
      global: { headers: { apikey: key } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await sb
      .from("blog_posts")
      .select("*")
      .eq("status", "published")
      .lte("publish_date", new Date().toISOString())
      .order("publish_date", { ascending: false });
    return (data as BlogPostRow[] | null) ?? [];
  } catch {
    return [];
  }
}

export async function listPublicPosts(): Promise<BlogPostRow[]> {
  const store = readStore();
  const nowMs = Date.now();
  const localLive = store.posts
    .filter((p) => isPostLive(p, nowMs))
    .map((p) => ({ ...p, content: sanitizePostHtml(p.content) }));

  const sbLive = await fetchSupabasePublicPosts();
  const seenSlugs = new Set(localLive.map((p) => p.slug));
  const deleted = new Set(store.deletedSeedSlugs);

  const merged = [...localLive];
  for (const p of sbLive) {
    if (!seenSlugs.has(p.slug) && !deleted.has(p.slug)) {
      seenSlugs.add(p.slug);
      merged.push({ ...p, content: sanitizePostHtml(p.content) });
    }
  }

  return merged.sort(
    (a, b) =>
      new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime(),
  );
}

export async function getPublicPostBySlug(
  slug: string,
): Promise<BlogPostRow | null> {
  const all = await listPublicPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export function recordPostView(input: {
  postId: string;
  device?: string | null;
  country?: string | null;
}): void {
  const store = readStore();
  const post = store.posts.find(
    (p) => p.id === input.postId || p.slug === input.postId,
  );
  const resolvedId = post ? post.id : input.postId;

  store.views.push({
    id: randomUUID(),
    post_id: resolvedId,
    viewed_at: new Date().toISOString(),
    device: input.device ? String(input.device).slice(0, 40) : "Unknown",
    country: input.country ? String(input.country).slice(0, 80) : "Unknown",
  });

  if (store.views.length > 50000) {
    store.views = store.views.slice(-50000);
  }
  writeStore(store);
}

export function listAdminPosts(): BlogPostRow[] {
  const store = readStore();
  return [...store.posts].sort(
    (a, b) =>
      new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime(),
  );
}

export function getAdminPostById(id: string): BlogPostRow | null {
  const store = readStore();
  return store.posts.find((p) => p.id === id) ?? null;
}

export function saveAdminPost(input: {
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
}): BlogPostRow {
  const heading = input.heading.trim();
  if (!heading) {
    throw new Error("Heading is required.");
  }

  const store = readStore();
  const now = new Date().toISOString();
  const desiredSlug = cleanSlug(input.slug || heading) || `post-${Date.now()}`;
  const existingIdx = input.id
    ? store.posts.findIndex((p) => p.id === input.id)
    : -1;

  // Ensure slug uniqueness among other posts
  let uniqueSlug = desiredSlug;
  let suffix = 2;
  while (
    store.posts.some((p, idx) => idx !== existingIdx && p.slug === uniqueSlug)
  ) {
    uniqueSlug = `${desiredSlug.slice(0, 74)}-${suffix}`;
    suffix += 1;
  }

  const parsedDate = new Date(input.publish_date);
  const publishDateIso = Number.isNaN(parsedDate.getTime())
    ? now
    : parsedDate.toISOString();

  const sanitizedContent = sanitizePostHtml(input.content);
  const safeFeatured = sanitizeOptionalUrl(input.featured_image);
  const safeVideo = sanitizeOptionalUrl(input.video_url);

  if (existingIdx >= 0) {
    const prev = store.posts[existingIdx]!;
    const updated: BlogPostRow = {
      ...prev,
      heading,
      sub_heading: input.sub_heading?.trim() || null,
      slug: uniqueSlug,
      content: sanitizedContent,
      featured_image: safeFeatured,
      video_url: safeVideo,
      category: input.category?.trim() || null,
      status: input.status,
      publish_date: publishDateIso,
      updated_at: now,
    };
    store.posts[existingIdx] = updated;
    writeStore(store);
    return updated;
  }

  const created: BlogPostRow = {
    id: randomUUID(),
    heading,
    sub_heading: input.sub_heading?.trim() || null,
    slug: uniqueSlug,
    content: sanitizedContent,
    featured_image: safeFeatured,
    video_url: safeVideo,
    category: input.category?.trim() || null,
    status: input.status,
    publish_date: publishDateIso,
    created_at: now,
    updated_at: now,
  };
  store.posts.unshift(created);
  writeStore(store);
  return created;
}

export function deleteAdminPost(id: string): void {
  const store = readStore();
  const target = store.posts.find((p) => p.id === id);
  if (target && target.id.startsWith("seed-")) {
    if (!store.deletedSeedSlugs.includes(target.slug)) {
      store.deletedSeedSlugs.push(target.slug);
    }
  }
  store.posts = store.posts.filter((p) => p.id !== id);
  store.views = store.views.filter((v) => v.post_id !== id);
  writeStore(store);
}

export function publishAdminPostNow(id: string): BlogPostRow {
  const store = readStore();
  const idx = store.posts.findIndex((p) => p.id === id);
  if (idx < 0) {
    throw new Error("Post not found.");
  }
  const now = new Date().toISOString();
  const updated: BlogPostRow = {
    ...store.posts[idx]!,
    status: "published",
    publish_date: now,
    updated_at: now,
  };
  store.posts[idx] = updated;
  writeStore(store);
  return updated;
}

function topEntry(map: Map<string, number>): string {
  let bestKey = "—";
  let bestVal = 0;
  for (const [k, v] of map.entries()) {
    if (v > bestVal) {
      bestKey = k;
      bestVal = v;
    }
  }
  return bestKey;
}

export function getAdminAnalytics(input: {
  days: number;
  postId?: string | null;
}): AdminAnalyticsDTO {
  const store = readStore();
  const days = Math.min(365, Math.max(1, Math.round(input.days || 7)));
  const selectedPostId = input.postId?.trim() || null;
  const sinceMs = Date.now() - days * 864e5;

  const rangeViews = store.views.filter(
    (v) => new Date(v.viewed_at).getTime() >= sinceMs,
  );
  const filteredViews = selectedPostId
    ? rangeViews.filter((v) => v.post_id === selectedPostId)
    : rangeViews;

  const locationMap = new Map<string, number>();
  const deviceMap = new Map<string, number>();
  for (const v of filteredViews) {
    const loc = v.country || "Unknown";
    const dev = v.device || "Unknown";
    locationMap.set(loc, (locationMap.get(loc) ?? 0) + 1);
    deviceMap.set(dev, (deviceMap.get(dev) ?? 0) + 1);
  }

  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i -= 1) {
    buckets.set(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), 0);
  }
  for (const v of filteredViews) {
    const dayKey = v.viewed_at.slice(0, 10);
    if (buckets.has(dayKey)) {
      buckets.set(dayKey, (buckets.get(dayKey) ?? 0) + 1);
    }
  }

  const totalRangeViews = rangeViews.length;
  const perPost: PerPostAnalyticsRow[] = store.posts
    .map((p) => {
      const postViews = rangeViews.filter((v) => v.post_id === p.id);
      const devCounts = new Map<string, number>();
      const locCounts = new Map<string, number>();
      for (const pv of postViews) {
        const d = pv.device || "Unknown";
        const l = pv.country || "Unknown";
        devCounts.set(d, (devCounts.get(d) ?? 0) + 1);
        locCounts.set(l, (locCounts.get(l) ?? 0) + 1);
      }
      const count = postViews.length;
      return {
        id: p.id,
        heading: p.heading,
        slug: p.slug,
        category: p.category,
        status: p.status,
        publish_date: p.publish_date,
        views: count,
        sharePercent:
          totalRangeViews > 0 ? Math.round((count / totalRangeViews) * 100) : 0,
        topDevice: topEntry(devCounts),
        topLocation: topEntry(locCounts),
      };
    })
    .sort((a, b) => b.views - a.views);

  return {
    days,
    selectedPostId,
    totalViews: filteredViews.length,
    uniqueLocations: locationMap.size,
    activePostsCount: store.posts.filter((p) => isPostLive(p)).length,
    totalPostsCount: store.posts.length,
    series: [...buckets.entries()],
    topLocations: [...locationMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
    devices: [...deviceMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    perPost,
  };
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function saveUploadedMedia(input: {
  mimeType: string;
  base64Data: string;
}): string {
  const ext = MIME_TO_EXT[input.mimeType.toLowerCase()];
  if (!ext) {
    throw new Error("Only PNG, JPG, WebP, and GIF images are supported.");
  }

  const base64Clean = input.base64Data.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(base64Clean, "base64");
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    throw new Error("Image must be non-empty and under 5 MB.");
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const fileName = `${randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, fileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error("Invalid file path.");
  }

  fs.writeFileSync(targetPath, buffer);
  return `/api/blog-media/${fileName}`;
}
