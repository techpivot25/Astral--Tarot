import "@tanstack/react-start/server-only";
import { GoogleGenAI, Type } from "@google/genai";
import {
  HOROSCOPE_FOCUSES,
  ZODIAC_SIGNS,
  type DailyHoroscopeResult,
  type HoroscopeFocus,
} from "./horoscope-types";

function getGeminiClient() {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    throw new Error(
      "Gemini service is unavailable: GEMINI_API_KEY is not configured in Settings > Secrets.",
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

function normalizeError(err: unknown): Error {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.includes("PERMISSION_DENIED") ||
    message.includes("API_KEY_INVALID") ||
    message.includes("403")
  ) {
    return new Error(
      "Unable to authenticate with Gemini. Please verify your GEMINI_API_KEY in Settings > Secrets.",
    );
  }
  if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
    return new Error(
      "Daily horoscope service is temporarily busy. Please try again in a moment.",
    );
  }
  return new Error(message || "Unable to generate your daily horoscope.");
}

export async function generateDailyHoroscope(input: {
  sign: string;
  focus?: string;
}): Promise<DailyHoroscopeResult> {
  const signInfo = ZODIAC_SIGNS.find(
    (s) => s.name.toLowerCase() === input.sign.trim().toLowerCase(),
  );
  if (!signInfo) {
    throw new Error("Please select a valid zodiac sign.");
  }

  const focus: HoroscopeFocus = HOROSCOPE_FOCUSES.includes(
    input.focus as HoroscopeFocus,
  )
    ? (input.focus as HoroscopeFocus)
    : "General";

  const dateLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const ai = getGeminiClient();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Generate a personalized daily horoscope for ${signInfo.name} (${signInfo.dates}, Element: ${signInfo.element}) for ${dateLabel}. Primary focus area: ${focus}.`,
        config: {
          systemInstruction:
            "You are the lead mystic guide at Astral Tarot 24. Craft warm, empowering, grounded, and insightful daily horoscope guidance. Keep the headline to 4-7 words, overview to 2-3 concise sentences, love and career insights to 1-2 sentences each, and the cosmicTip to one uplifting actionable affirmation or ritual. Avoid fatalistic claims or medical/financial promises.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: "Short 4-7 word theme for the day.",
              },
              overview: {
                type: Type.STRING,
                description: "2-3 sentences of personalized daily insight.",
              },
              love: {
                type: Type.STRING,
                description: "1-2 sentences on love and relationships today.",
              },
              career: {
                type: Type.STRING,
                description: "1-2 sentences on work, decisions, and purpose.",
              },
              luckyNumber: {
                type: Type.STRING,
                description: "A single lucky number for the day.",
              },
              luckyColor: {
                type: Type.STRING,
                description: "A resonant lucky color name.",
              },
              cosmicTip: {
                type: Type.STRING,
                description: "A short mindful affirmation or ritual for today.",
              },
            },
            required: [
              "headline",
              "overview",
              "love",
              "career",
              "luckyNumber",
              "luckyColor",
              "cosmicTip",
            ],
          },
        },
      });

      const raw = (response.text ?? "").trim();
      if (!raw) {
        throw new Error("Empty response from Gemini.");
      }

      const parsed = JSON.parse(raw) as Omit<
        DailyHoroscopeResult,
        "sign" | "focus" | "dateLabel"
      >;

      return {
        sign: signInfo.name,
        focus,
        dateLabel,
        headline: parsed.headline,
        overview: parsed.overview,
        love: parsed.love,
        career: parsed.career,
        luckyNumber: parsed.luckyNumber,
        luckyColor: parsed.luckyColor,
        cosmicTip: parsed.cosmicTip,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }

  throw normalizeError(lastError);
}
