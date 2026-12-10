import "@tanstack/react-start/server-only";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";

const DATA_DIR = path.resolve(process.cwd(), "data");
const AUTH_FILE = path.resolve(DATA_DIR, "admin-auth.json");
const DEFAULT_ADMIN_EMAIL = "astraktarot24@gmauil.com";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

let fallbackSessionSecret: Buffer | undefined;

function getSessionSecret(): Buffer {
  const envSecret = process.env["ADMIN_SESSION_SECRET"];
  if (envSecret && envSecret.length >= 16) {
    return Buffer.from(envSecret, "utf8");
  }
  if (!fallbackSessionSecret) {
    fallbackSessionSecret = randomBytes(32);
  }
  return fallbackSessionSecret;
}

interface StoredAdminRecord {
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

function readClaimedRecord(): StoredAdminRecord | null {
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(AUTH_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoredAdminRecord>;
    if (
      typeof parsed.email === "string" &&
      typeof parsed.salt === "string" &&
      typeof parsed.passwordHash === "string"
    ) {
      return parsed as StoredAdminRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvCredentials(): { email: string; password: string } | null {
  const password = process.env["ADMIN_PASSWORD"]?.trim();
  if (!password) return null;
  const email = (
    process.env["ADMIN_EMAIL"]?.trim() || DEFAULT_ADMIN_EMAIL
  ).toLowerCase();
  return { email, password };
}

function hashPassword(password: string, salt: string): Buffer {
  return scryptSync(password, salt, 64);
}

function signSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: email,
      role: "admin",
      exp: Date.now() + SESSION_TTL_MS,
    }),
    "utf8",
  ).toString("base64url");
  const sig = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyHmacToken(token: string): { email: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const payload = parts[0];
  const sig = parts[1];
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { sub?: unknown; role?: unknown; exp?: unknown };
    if (
      parsed.role !== "admin" ||
      typeof parsed.sub !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { email: parsed.sub };
  } catch {
    return null;
  }
}

export interface AdminAuthStatus {
  mode: "env" | "claimed" | "setup_required";
  defaultEmail: string;
}

export function getAdminAuthStatus(): AdminAuthStatus {
  const envCreds = getEnvCredentials();
  if (envCreds) {
    return { mode: "env", defaultEmail: envCreds.email };
  }
  const claimed = readClaimedRecord();
  if (claimed) {
    return { mode: "claimed", defaultEmail: claimed.email };
  }
  return { mode: "setup_required", defaultEmail: DEFAULT_ADMIN_EMAIL };
}

export function claimAdminCredentials(input: {
  email: string;
  password: string;
}): { token: string; email: string } {
  if (getEnvCredentials()) {
    throw new Error(
      "Admin credentials are configured via environment secrets; please sign in directly.",
    );
  }
  if (readClaimedRecord()) {
    throw new Error("Admin account is already claimed. Please sign in.");
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Enter a valid admin email address.");
  }
  if (input.password.length < 4) {
    throw new Error("Password must be at least 4 characters.");
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const salt = randomBytes(16).toString("hex");
  const passwordHash = hashPassword(input.password, salt).toString("hex");
  const record: StoredAdminRecord = {
    email: normalizedEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  try {
    fs.writeFileSync(AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600,
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "EEXIST") {
      throw new Error("Admin account is already claimed. Please sign in.");
    }
    throw err;
  }

  return {
    token: signSessionToken(normalizedEmail),
    email: normalizedEmail,
  };
}

export function loginAdminWithPassword(input: {
  email: string;
  password: string;
}): { token: string; email: string } {
  const normalizedEmail = input.email.trim().toLowerCase();
  const envCreds = getEnvCredentials();

  if (envCreds) {
    const allowedEmails = new Set([
      envCreds.email,
      "astraktarot24@gmauil.com",
      "astratarot24@gmail.com",
      "astraltarot24@gmail.com",
    ]);
    const emailMatches = process.env["ADMIN_EMAIL"]?.trim()
      ? normalizedEmail === envCreds.email
      : allowedEmails.has(normalizedEmail);

    const salt = "astral-env-check";
    const providedHash = hashPassword(input.password, salt);
    const expectedHash = hashPassword(envCreds.password, salt);
    const passwordMatches = timingSafeEqual(providedHash, expectedHash);

    if (!emailMatches || !passwordMatches) {
      throw new Error("Invalid admin email or password.");
    }
    return {
      token: signSessionToken(normalizedEmail),
      email: normalizedEmail,
    };
  }

  const claimed = readClaimedRecord();
  if (!claimed) {
    throw new Error(
      "Admin account has not been set up yet. Use the setup form to claim admin access.",
    );
  }

  const emailMatches = normalizedEmail === claimed.email.toLowerCase();
  const providedHash = hashPassword(input.password, claimed.salt);
  const expectedHash = Buffer.from(claimed.passwordHash, "hex");
  const passwordMatches =
    providedHash.length === expectedHash.length &&
    timingSafeEqual(providedHash, expectedHash);

  if (!emailMatches || !passwordMatches) {
    throw new Error("Invalid admin email or password.");
  }

  return {
    token: signSessionToken(claimed.email),
    email: claimed.email,
  };
}

async function verifySupabaseAdminJwt(
  token: string,
): Promise<{ email: string } | null> {
  if (token.split(".").length !== 3) return null;
  const supabaseUrl = process.env["SUPABASE_URL"];
  const supabaseKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!supabaseUrl || !supabaseKey) return null;

  const client = createClient<Database>(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: claimsData, error } = await client.auth.getClaims(token);
  if (error || !claimsData?.claims?.sub) return null;

  const { data: roleRow } = await client
    .from("user_roles")
    .select("role")
    .eq("user_id", claimsData.claims.sub)
    .eq("role", "admin")
    .maybeSingle();

  if (!roleRow) return null;
  const emailClaim =
    typeof claimsData.claims["email"] === "string"
      ? claimsData.claims["email"]
      : claimsData.claims.sub;
  return { email: emailClaim };
}

export async function verifyAdminRequest(): Promise<{ email: string }> {
  const request = getRequest();
  const authHeader = request?.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized: Please sign in to the admin panel.");
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new Error("Unauthorized: Missing admin session token.");
  }

  const hmacUser = verifyHmacToken(token);
  if (hmacUser) return hmacUser;

  const sbUser = await verifySupabaseAdminJwt(token);
  if (sbUser) return sbUser;

  throw new Error("Unauthorized: Session expired or invalid.");
}
