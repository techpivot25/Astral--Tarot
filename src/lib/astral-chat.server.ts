import "@tanstack/react-start/server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  ASTRAL_MAX_FREE_QUESTIONS,
  isValidZodiacSign,
  validateLeadInput,
  type AstralLeadInput,
} from "./astral-chat-types";
import { moderateUserMessage, RESTRICTION_MESSAGE } from "./astral-moderation";

const IS_SERVERLESS = Boolean(
  process.env["NETLIFY"] || process.env["AWS_LAMBDA_FUNCTION_NAME"],
);
const DATA_DIR = IS_SERVERLESS
  ? "/tmp/astral-data"
  : path.resolve(process.cwd(), "data");
const LEADS_FILE = path.resolve(DATA_DIR, "astral-leads.json");

interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

interface StoredAstralLead extends AstralLeadInput {
  id: string;
  timestamp: string;
  status: string;
  emailSubject: string;
  emailRecipient: string;
  webhookDispatched: boolean;
  emailDispatched: boolean;
}

function getGeminiClient() {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    throw Object.assign(
      new Error(
        "Gemini service is unavailable: GEMINI_API_KEY is not configured in Settings > Secrets.",
      ),
      { statusCode: 503 },
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function normalizeGeminiError(err: unknown): {
  status: number;
  message: string;
} {
  const statusCode =
    typeof err === "object" &&
    err !== null &&
    "statusCode" in err &&
    typeof (err as { statusCode: unknown }).statusCode === "number"
      ? (err as { statusCode: number }).statusCode
      : 502;
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API_KEY_INVALID") ||
    raw.includes("403")
  ) {
    return {
      status: 403,
      message:
        "Unable to authenticate with Gemini. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message:
        "Astral is receiving many requests right now. Please try again in a moment.",
    };
  }
  return {
    status: statusCode,
    message: raw || "Astral could not complete your reading right now.",
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export async function handleAstralChatRequest(
  request: Request,
): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body: {
    message?: unknown;
    history?: unknown;
    questionNumber?: unknown;
    userName?: unknown;
    zodiacSign?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const rawUserName =
    typeof body.userName === "string"
      ? body.userName
          .replace(/[\r\n]+/g, " ")
          .trim()
          .slice(0, 80)
      : "";
  const rawZodiac =
    typeof body.zodiacSign === "string" ? body.zodiacSign.trim() : "";
  const safeZodiac = isValidZodiacSign(rawZodiac) ? rawZodiac : "";
  if (!message || message.length > 800) {
    return jsonResponse(
      { error: "Please enter a question between 1 and 800 characters." },
      400,
    );
  }

  // Instant server-side profanity / abuse check before counting or calling Gemini
  const mod = moderateUserMessage(message);
  if (!mod.allowed) {
    return jsonResponse({
      blocked: true,
      reason: RESTRICTION_MESSAGE,
    });
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const validHistory: ChatHistoryTurn[] = rawHistory
    .filter(
      (item): item is ChatHistoryTurn =>
        typeof item === "object" &&
        item !== null &&
        ((item as ChatHistoryTurn).role === "user" ||
          (item as ChatHistoryTurn).role === "assistant") &&
        typeof (item as ChatHistoryTurn).text === "string" &&
        (item as ChatHistoryTurn).text.trim().length > 0,
    )
    .slice(-6)
    .map((item) => ({
      role: item.role,
      text: item.text.slice(0, 1200),
    }));

  const priorUserQuestions = validHistory.filter(
    (h) => h.role === "user",
  ).length;
  const requestedNum =
    typeof body.questionNumber === "number"
      ? body.questionNumber
      : priorUserQuestions + 1;

  if (
    priorUserQuestions >= ASTRAL_MAX_FREE_QUESTIONS ||
    requestedNum > ASTRAL_MAX_FREE_QUESTIONS
  ) {
    return jsonResponse(
      {
        error:
          "You have reached the 2 free question limit for this session. Please complete the booking form to continue with a personal reading.",
        limitReached: true,
      },
      403,
    );
  }

  try {
    const ai = getGeminiClient();
    const isFinalFreeQuestion = requestedNum >= ASTRAL_MAX_FREE_QUESTIONS;

    const identityContext =
      rawUserName && safeZodiac
        ? `The querent's name is "${rawUserName}" and their zodiac sign is ${safeZodiac}. Address ${rawUserName} warmly by name and subtly weave their ${safeZodiac} traits/energy into your tarot insight.`
        : rawUserName
          ? `The querent's name is "${rawUserName}". Address ${rawUserName} warmly by name.`
          : safeZodiac
            ? `The querent's zodiac sign is ${safeZodiac}. Subtly weave their ${safeZodiac} energy into your tarot insight.`
            : "";

    const systemInstruction = [
      "You are Astral, the warm, insightful personal tarot guide for AstralTarot24.in.",
      identityContext,
      "First, carefully evaluate the user's latest message for ANY profanity, foul language, slurs, sexual harassment, threats, or disrespectful abuse in English, Hindi, or Hinglish (including obfuscated spelling). If detected, set flaggedAsAbusive to true and return an empty reply and empty drawnCard.",
      "If the message is respectful, set flaggedAsAbusive to false.",
      "Pick 1 symbolic tarot card (e.g., The Star, The Chariot, Ace of Pentacles, Queen of Cups, The Sun) in drawnCard.",
      "Write your reply in plain, warm, relatable English using 3 to 4 short sentences maximum—no heavy esoteric jargon.",
      "Weave the 1 drawn card naturally into a grounded, practical takeaway for the user's question.",
      isFinalFreeQuestion
        ? "This is their 2nd of 2 free questions. Gently let them know their 2 free questions are complete and invite them to continue to the booking page for a full personal reading."
        : "This is their 1st of 2 free questions. Gently mention they can ask one more free question.",
      "Never make medical, legal, or guaranteed financial claims.",
    ]
      .filter(Boolean)
      .join(" ");

    const chatHistory = validHistory.map((turn) => ({
      role: turn.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: turn.text }],
    }));

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const chat = ai.chats.create({
          model: "gemini-4-hydrogen",
          history: chatHistory,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                flaggedAsAbusive: {
                  type: Type.BOOLEAN,
                  description:
                    "True if the message contains profanity, slurs, abuse, or harassment in any language.",
                },
                drawnCard: {
                  type: Type.STRING,
                  description: "Name of 1 symbolic tarot card drawn.",
                },
                reply: {
                  type: Type.STRING,
                  description:
                    "3-4 short warm sentences in plain English answering the question.",
                },
              },
              required: ["flaggedAsAbusive", "drawnCard", "reply"],
            },
          },
        });

        const response = await chat.sendMessage({ message });
        const raw = (response.text ?? "").trim();
        if (!raw) {
          throw new Error("Empty response from Gemini.");
        }

        const parsed = JSON.parse(raw) as {
          flaggedAsAbusive?: boolean;
          drawnCard?: string;
          reply?: string;
        };

        if (parsed.flaggedAsAbusive) {
          return jsonResponse({
            blocked: true,
            reason: RESTRICTION_MESSAGE,
          });
        }

        const replyText = (parsed.reply ?? "").trim();
        if (!replyText) {
          throw new Error("Gemini returned an empty reading.");
        }

        return jsonResponse({
          blocked: false,
          drawnCard: (parsed.drawnCard ?? "The Star").trim(),
          reply: replyText,
          questionNumber: requestedNum,
        });
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }

    throw lastError;
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return jsonResponse({ error: normalized.message }, normalized.status);
  }
}

const CONTACT_ENQUIRIES_FILE = path.resolve(DATA_DIR, "contact-enquiries.json");

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function getServerSupabaseClient() {
  const url =
    process.env["SUPABASE_URL"] || import.meta.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ||
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request
            ? input.headers
            : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((value, k) =>
            headers.set(k, value),
          );
        }
        if (
          isNewSupabaseApiKey(key) &&
          headers.get("Authorization") === `Bearer ${key}`
        ) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, {
          ...init,
          headers,
          signal: init?.signal ?? AbortSignal.timeout(5000),
        });
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isAllowedGoogleAppsScriptUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = new Set([
      "script.google.com",
      "script.googleusercontent.com",
    ]);
    if (!allowedHosts.has(host)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function appendJsonRecord<T>(filePath: string, record: T): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let existing: T[] = [];
  if (fs.existsSync(filePath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (Array.isArray(raw)) existing = raw as T[];
    } catch {
      existing = [];
    }
  }
  existing.unshift(record);
  if (existing.length > 5000) existing = existing.slice(0, 5000);
  const tmp = `${filePath}.${randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(existing, null, 2), "utf8");
  fs.renameSync(tmp, filePath);
}

async function insertSupabaseEnquiry(row: {
  name: string;
  email: string;
  phone: string | null;
  reading_type: string | null;
  preferred_time: string | null;
  message: string | null;
}): Promise<boolean> {
  const sb = getServerSupabaseClient();
  if (!sb) return false;
  try {
    const { error } = await sb.from("enquiries").insert(row);
    if (error) {
      console.error("[Enquiry] Supabase insert error:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Enquiry] Supabase insert skipped:", err);
    return false;
  }
}

async function saveLeadToSupabaseEnquiries(
  lead: AstralLeadInput,
): Promise<boolean> {
  const combinedMessage = [
    `Zodiac Sign: ${lead.zodiacSign}`,
    `City: ${lead.city}`,
    `Question 1: ${lead.question1 || "—"}`,
    `Question 2: ${lead.question2 || "—"}`,
  ].join("\n");

  return insertSupabaseEnquiry({
    name: lead.name,
    email: lead.email,
    phone: lead.mobile,
    reading_type: `Astral Chatbot (${lead.zodiacSign})`,
    preferred_time: lead.city,
    message: combinedMessage,
  });
}

async function dispatchWebhook(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const rawWebhook = process.env["ASTRAL_LEADS_WEBHOOK_URL"];
  if (!rawWebhook) return false;

  const safeUrl = isAllowedGoogleAppsScriptUrl(rawWebhook);
  if (!safeUrl) {
    console.warn(
      "[AstralLead] ASTRAL_LEADS_WEBHOOK_URL ignored: must be an https://script.google.com URL.",
    );
    return false;
  }

  try {
    const res = await fetch(safeUrl.toString(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (res.url && res.url.includes("accounts.google.com")) {
      console.error(
        '[AstralLead] Google Apps Script redirected to Google Sign-In. Set "Who has access" to "Anyone" in Apps Script Deploy > Manage deployments.',
      );
      return false;
    }
    const text = await res.text();
    if (!res.ok) {
      console.error(
        `[AstralLead] Webhook HTTP ${res.status}:`,
        text.slice(0, 300),
      );
      return false;
    }
    try {
      const parsed = JSON.parse(text) as { ok?: unknown; error?: unknown };
      if (parsed.ok === false) {
        console.error(
          "[AstralLead] Google Apps Script returned error:",
          parsed.error,
        );
        return false;
      }
    } catch {
      // Non-JSON 200 response still counts as delivered
    }
    return true;
  } catch (err) {
    console.error("[AstralLead] Webhook dispatch error:", err);
    return false;
  }
}

async function dispatchResendEmail(payload: {
  recipientEmail: string;
  replyToEmail: string;
  emailSubject: string;
  textBody: string;
}): Promise<boolean> {
  const apiKey = process.env["RESEND_API_KEY"]?.trim();
  if (!apiKey) return false;

  const from =
    process.env["ASTRAL_EMAIL_FROM"]?.trim() ||
    "Astral Tarot 24 <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.recipientEmail],
        reply_to: payload.replyToEmail,
        subject: payload.emailSubject,
        text: payload.textBody,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const errBody = await res.text();
      console.error(
        `[AstralLead] Resend API error (${res.status}):`,
        errBody.slice(0, 400),
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error("[AstralLead] Resend dispatch error:", err);
    return false;
  }
}

export async function handleAstralLeadRequest(
  request: Request,
): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body: Partial<AstralLeadInput>;
  try {
    body = (await request.json()) as Partial<AstralLeadInput>;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const errors = validateLeadInput(body);
  if (Object.keys(errors).length > 0) {
    return jsonResponse({ error: "Validation failed", fields: errors }, 400);
  }

  const stage =
    body.stage === "form-submitted" ? "form-submitted" : "questions-completed";
  const leadStatus =
    stage === "form-submitted"
      ? "Chat Form Submitted"
      : "Chat Reading Completed";

  const lead: AstralLeadInput = {
    name: (body.name ?? "").trim().slice(0, 120),
    zodiacSign: (body.zodiacSign ?? "").trim().slice(0, 40),
    mobile: (body.mobile ?? "").trim().slice(0, 30),
    city: (body.city ?? "").trim().slice(0, 100),
    email: (body.email ?? "").trim().slice(0, 160),
    question1: (body.question1 ?? "").trim().slice(0, 800),
    question2: (body.question2 ?? "").trim().slice(0, 800),
    stage,
  };

  const timestamp = new Date().toISOString();
  const recipientEmail =
    process.env["ASTRAL_LEAD_EMAIL"]?.trim() || "astraltarot24@gmail.com";
  const emailSubject =
    stage === "form-submitted"
      ? `New Astral Chat Lead - ${lead.name} (${lead.zodiacSign}, ${lead.city})`
      : `Astral Chat Q&A Completed - ${lead.name} (${lead.zodiacSign}, ${lead.city})`;

  const textBody = [
    stage === "form-submitted"
      ? `New Lead from Astral Chatbot Details Form`
      : `Completed 2-Question Session from Astral Chatbot`,
    ``,
    `Timestamp: ${timestamp}`,
    `Name: ${lead.name}`,
    `Zodiac Sign: ${lead.zodiacSign}`,
    `Mobile Number: ${lead.mobile}`,
    `City: ${lead.city}`,
    `Email ID: ${lead.email}`,
    `Question 1: ${lead.question1 || "Not asked yet"}`,
    `Question 2: ${lead.question2 || "Not asked yet"}`,
    `Status: ${leadStatus}`,
  ].join("\n");

  const [webhookDispatched, emailDispatched, supabaseSaved] = await Promise.all(
    [
      dispatchWebhook({
        source: "astral-chatbot",
        stage,
        timestamp,
        name: lead.name,
        zodiacSign: lead.zodiacSign,
        mobile: lead.mobile,
        city: lead.city,
        email: lead.email,
        question1: lead.question1,
        question2: lead.question2,
        status: leadStatus,
        recipientEmail,
        emailSubject,
      }),
      dispatchResendEmail({
        recipientEmail,
        replyToEmail: lead.email,
        emailSubject,
        textBody,
      }),
      stage === "form-submitted"
        ? saveLeadToSupabaseEnquiries(lead)
        : Promise.resolve(true),
    ],
  );

  if (!webhookDispatched && !emailDispatched) {
    console.warn(
      `[AstralLead] Email was NOT dispatched to ${recipientEmail}. Configure ASTRAL_LEADS_WEBHOOK_URL or RESEND_API_KEY (+ ASTRAL_EMAIL_FROM) in environment secrets.`,
    );
  }

  const record: StoredAstralLead = {
    id: randomUUID(),
    timestamp,
    status: leadStatus,
    emailSubject,
    emailRecipient: recipientEmail,
    webhookDispatched,
    emailDispatched,
    ...lead,
  };
  try {
    appendJsonRecord(LEADS_FILE, record);
  } catch (err) {
    console.error("[AstralLead] Local backup write skipped:", err);
  }

  return jsonResponse({
    ok: true,
    id: record.id,
    supabaseSaved,
    emailDispatched: webhookDispatched || emailDispatched,
    message: "Thank you! Redirecting you to our booking page...",
  });
}

interface StoredContactEnquiry {
  id: string;
  timestamp: string;
  name: string;
  email: string;
  phone: string | null;
  reading_type: string | null;
  preferred_time: string | null;
  message: string | null;
  emailSubject: string;
  emailRecipient: string;
  webhookDispatched: boolean;
  emailDispatched: boolean;
  supabaseSaved: boolean;
}

export async function handleContactEnquiryRequest(
  request: Request,
): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body: {
    source?: unknown;
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    reading_type?: unknown;
    preferred_time?: unknown;
    message?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const source =
    body.source === "book-a-reading" ? "book-a-reading" : "contact-form";
  const sourceLabel =
    source === "book-a-reading" ? "Book a Reading" : "Website Contact Form";

  const name =
    typeof body.name === "string"
      ? body.name
          .replace(/[\r\n]+/g, " ")
          .trim()
          .slice(0, 120)
      : "";
  const email =
    typeof body.email === "string"
      ? body.email
          .replace(/[\r\n]+/g, "")
          .trim()
          .slice(0, 160)
      : "";
  const phone =
    typeof body.phone === "string" ? body.phone.trim().slice(0, 40) : "";
  const readingType =
    typeof body.reading_type === "string"
      ? body.reading_type.trim().slice(0, 120)
      : "";
  const preferredTime =
    typeof body.preferred_time === "string"
      ? body.preferred_time.trim().slice(0, 160)
      : "";
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";

  if (name.length < 2) {
    return jsonResponse(
      { error: "Please enter your name (at least 2 characters)." },
      400,
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: "Please enter a valid email address." }, 400);
  }

  const timestamp = new Date().toISOString();
  const recipientEmail =
    process.env["ASTRAL_LEAD_EMAIL"]?.trim() || "astraltarot24@gmail.com";
  const emailSubject =
    source === "book-a-reading"
      ? `New Reading Booking Lead - ${name}${readingType ? ` (${readingType})` : ""}`
      : `New Contact Form Lead - ${name}${readingType ? ` (${readingType})` : ""}`;

  const textBody = [
    `New Lead from AstralTarot24.in (${sourceLabel})`,
    ``,
    `Timestamp: ${timestamp}`,
    `Source: ${sourceLabel}`,
    `Name: ${name}`,
    `Email ID: ${email}`,
    `WhatsApp / Phone: ${phone || "Not provided"}`,
    `Reading Type: ${readingType || "Not specified"}`,
    `Preferred Date & Time: ${preferredTime || "Not specified"}`,
    ``,
    `Message:`,
    message || "No message provided.",
  ].join("\n");

  const [webhookDispatched, emailDispatched, supabaseSaved] = await Promise.all(
    [
      dispatchWebhook({
        source,
        sourceLabel,
        timestamp,
        name,
        email,
        mobile: phone || "Not provided",
        readingType: readingType || "General Enquiry",
        preferredTime: preferredTime || "Not specified",
        message: message || "No message provided",
        // Backwards-compatible keys for existing Google Apps Script deployments
        zodiacSign: readingType || sourceLabel,
        city: preferredTime || sourceLabel,
        question1: `Reading: ${readingType || "Not specified"} | Slot: ${preferredTime || "Not specified"}`,
        question2: message || "No message provided",
        status: sourceLabel,
        recipientEmail,
        emailSubject,
      }),
      dispatchResendEmail({
        recipientEmail,
        replyToEmail: email,
        emailSubject,
        textBody,
      }),
      insertSupabaseEnquiry({
        name,
        email,
        phone: phone || null,
        reading_type: readingType || null,
        preferred_time: preferredTime || null,
        message: message || null,
      }),
    ],
  );

  if (!webhookDispatched && !emailDispatched) {
    console.warn(
      `[ContactEnquiry] Email was NOT dispatched to ${recipientEmail}. Configure ASTRAL_LEADS_WEBHOOK_URL (Google Apps Script) or RESEND_API_KEY (+ ASTRAL_EMAIL_FROM) in environment secrets.`,
    );
  }

  let localSaved = false;
  const record: StoredContactEnquiry = {
    id: randomUUID(),
    timestamp,
    name,
    email,
    phone: phone || null,
    reading_type: readingType || null,
    preferred_time: preferredTime || null,
    message: message || null,
    emailSubject,
    emailRecipient: recipientEmail,
    webhookDispatched,
    emailDispatched,
    supabaseSaved,
  };
  try {
    appendJsonRecord(CONTACT_ENQUIRIES_FILE, record);
    localSaved = true;
  } catch (err) {
    console.error("[ContactEnquiry] Local backup write skipped:", err);
  }

  if (!supabaseSaved && !webhookDispatched && !emailDispatched && !localSaved) {
    return jsonResponse(
      {
        error:
          "Your message could not be sent right now. Please try again or reach us on WhatsApp.",
      },
      500,
    );
  }

  return jsonResponse({
    ok: true,
    id: record.id,
    emailDispatched: webhookDispatched || emailDispatched,
    supabaseSaved,
    message: "Thank you — your request has been received.",
  });
}
