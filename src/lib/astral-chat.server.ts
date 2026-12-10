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

function appendLocalLead(record: StoredAstralLead): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let existing: StoredAstralLead[] = [];
  if (fs.existsSync(LEADS_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(LEADS_FILE, "utf8"));
      if (Array.isArray(raw)) existing = raw as StoredAstralLead[];
    } catch {
      existing = [];
    }
  }
  existing.unshift(record);
  if (existing.length > 5000) existing = existing.slice(0, 5000);
  const tmp = `${LEADS_FILE}.${randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(existing, null, 2), "utf8");
  fs.renameSync(tmp, LEADS_FILE);
}

async function saveLeadToSupabaseEnquiries(
  lead: AstralLeadInput,
): Promise<void> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return;
  try {
    const sb = createClient<Database>(url, key, {
      global: { headers: { apikey: key } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const combinedMessage = [
      `Zodiac Sign: ${lead.zodiacSign}`,
      `City: ${lead.city}`,
      `Question 1: ${lead.question1 || "—"}`,
      `Question 2: ${lead.question2 || "—"}`,
    ].join("\n");

    await sb.from("enquiries").insert({
      name: lead.name,
      email: lead.email,
      phone: lead.mobile,
      reading_type: `Astral Chatbot (${lead.zodiacSign})`,
      preferred_time: lead.city,
      message: combinedMessage,
    });
  } catch (err) {
    console.error("[AstralLead] Supabase enquiry save skipped:", err);
  }
}

async function dispatchWebhook(payload: {
  timestamp: string;
  name: string;
  zodiacSign: string;
  mobile: string;
  city: string;
  email: string;
  question1: string;
  question2: string;
  status: string;
  recipientEmail: string;
  emailSubject: string;
}): Promise<boolean> {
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
      signal: AbortSignal.timeout(6000),
    });
    return res.ok;
  } catch (err) {
    console.error("[AstralLead] Webhook dispatch error:", err);
    return false;
  }
}

async function dispatchResendEmail(payload: {
  recipientEmail: string;
  emailSubject: string;
  timestamp: string;
  lead: AstralLeadInput;
}): Promise<boolean> {
  const apiKey = process.env["RESEND_API_KEY"]?.trim();
  if (!apiKey) return false;

  const from =
    process.env["ASTRAL_EMAIL_FROM"]?.trim() ||
    "Astral Tarot 24 <onboarding@resend.dev>";

  const textBody = [
    `New Tarot Reading Lead from Astral Chatbot`,
    ``,
    `Timestamp: ${payload.timestamp}`,
    `Name: ${payload.lead.name}`,
    `Zodiac Sign: ${payload.lead.zodiacSign}`,
    `Mobile Number: ${payload.lead.mobile}`,
    `City: ${payload.lead.city}`,
    `Email ID: ${payload.lead.email}`,
    `Question 1: ${payload.lead.question1 || "Not provided"}`,
    `Question 2: ${payload.lead.question2 || "Not provided"}`,
    `Status: New Lead`,
  ].join("\n");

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
        reply_to: payload.lead.email,
        subject: payload.emailSubject,
        text: textBody,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return res.ok;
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

  const lead: AstralLeadInput = {
    name: (body.name ?? "").trim().slice(0, 120),
    zodiacSign: (body.zodiacSign ?? "").trim().slice(0, 40),
    mobile: (body.mobile ?? "").trim().slice(0, 30),
    city: (body.city ?? "").trim().slice(0, 100),
    email: (body.email ?? "").trim().slice(0, 160),
    question1: (body.question1 ?? "").trim().slice(0, 800),
    question2: (body.question2 ?? "").trim().slice(0, 800),
  };

  const timestamp = new Date().toISOString();
  const recipientEmail =
    process.env["ASTRAL_LEAD_EMAIL"]?.trim() || "astraltarot24@gmail.com";
  const emailSubject = `New Tarot Reading Lead - ${lead.name} (${lead.zodiacSign}, ${lead.city})`;

  const [webhookDispatched, emailDispatched] = await Promise.all([
    dispatchWebhook({
      timestamp,
      name: lead.name,
      zodiacSign: lead.zodiacSign,
      mobile: lead.mobile,
      city: lead.city,
      email: lead.email,
      question1: lead.question1,
      question2: lead.question2,
      status: "New Lead",
      recipientEmail,
      emailSubject,
    }),
    dispatchResendEmail({
      recipientEmail,
      emailSubject,
      timestamp,
      lead,
    }),
    saveLeadToSupabaseEnquiries(lead),
  ]).then(([w, e]) => [w, e] as const);

  const record: StoredAstralLead = {
    id: randomUUID(),
    timestamp,
    status: "New Lead",
    emailSubject,
    emailRecipient: recipientEmail,
    webhookDispatched,
    emailDispatched,
    ...lead,
  };
  appendLocalLead(record);

  return jsonResponse({
    ok: true,
    id: record.id,
    message: "Thank you! Redirecting you to our booking page...",
  });
}
