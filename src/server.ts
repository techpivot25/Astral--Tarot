import fs from "node:fs";
import path from "node:path";
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

const UPLOADS_DIR = path.resolve(process.cwd(), "data", "uploads");
const MEDIA_MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function tryServeBlogMedia(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/blog-media/")) return null;

  const rawName = url.pathname.slice("/api/blog-media/".length);
  if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(rawName)) {
    return new Response("Not found", { status: 404 });
  }

  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return new Response("Forbidden", { status: 403 });
  }
  if (!fs.existsSync(resolved)) {
    return new Response("Not found", { status: 404 });
  }

  const ext = path.extname(rawName).toLowerCase();
  const contentType = MEDIA_MIME_TYPES[ext] ?? "application/octet-stream";
  const body = fs.readFileSync(resolved);
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}

type ServerEntry = {
  fetch: (
    request: Request,
    env: unknown,
    ctx: unknown,
  ) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  response: Response,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(
    consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`),
  );
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as {
      unhandled?: unknown;
      message?: unknown;
    };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

function resolvePublicOrigin(request: Request): string {
  const envOrigin = process.env["APP_URL"] || process.env["URL"] || "";
  if (envOrigin) {
    try {
      const parsed = new URL(envOrigin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to request headers
    }
  }
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    const proto = forwardedProto === "http" ? "http" : "https";
    return `${proto}://${forwardedHost}`;
  }
  const url = new URL(request.url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    return url.origin;
  }
  return url.origin;
}

async function tryServeSitemap(request: Request): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (url.pathname !== "/sitemap.xml") return null;

  const [{ sitemapXML }, { listPublicPosts }, { posts: staticPosts }] =
    await Promise.all([
      import("./lib/sitemap"),
      import("./lib/blog-cms.server"),
      import("./lib/posts"),
    ]);

  const origin = resolvePublicOrigin(request);
  const staticEntries = [
    { path: "/" },
    { path: "/services" },
    { path: "/about" },
    { path: "/blog" },
    { path: "/contact" },
  ];

  const livePosts = await listPublicPosts().catch(() => []);
  const seenSlugs = new Set<string>();
  const blogEntries: Array<{ path: string; lastmod?: string }> = [];

  for (const post of livePosts) {
    if (!post.slug || seenSlugs.has(post.slug)) continue;
    seenSlugs.add(post.slug);
    blogEntries.push({
      path: `/blog/${post.slug}`,
      lastmod:
        (post.updated_at || post.publish_date || "").slice(0, 10) || undefined,
    });
  }

  for (const post of staticPosts) {
    if (!post.slug || seenSlugs.has(post.slug)) continue;
    seenSlugs.add(post.slug);
    blogEntries.push({ path: `/blog/${post.slug}` });
  }

  const xml = sitemapXML(origin, [...staticEntries, ...blogEntries]);
  return new Response(request.method === "HEAD" ? null : xml, {
    status: 200,
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/astral-chat") {
        const { handleAstralChatRequest } =
          await import("./lib/astral-chat.server");
        return await handleAstralChatRequest(request);
      }
      if (url.pathname === "/api/astral-lead") {
        const { handleAstralLeadRequest } =
          await import("./lib/astral-chat.server");
        return await handleAstralLeadRequest(request);
      }
      if (url.pathname === "/api/contact-enquiry") {
        const { handleContactEnquiryRequest } =
          await import("./lib/astral-chat.server");
        return await handleContactEnquiryRequest(request);
      }

      const sitemapResponse = await tryServeSitemap(request);
      if (sitemapResponse) return sitemapResponse;

      const mediaResponse = tryServeBlogMedia(request);
      if (mediaResponse) return mediaResponse;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
