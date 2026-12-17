import { ZODIAC_SIGNS } from "./horoscope-types";

export const ASTRAL_MAX_FREE_QUESTIONS = 2;

export const ASTRAL_GREETING_MESSAGE =
  "Welcome to AstralTarot24.in! I am Astral, your personal tarot guide.";

export const ASTRAL_STARTER_QUESTIONS = [
  "What energy surrounds my love life right now?",
  "Am I on the right career path, or is a change coming?",
  "What do I need to know about my finances and growth?",
  "What message does the universe have for me today?",
  "How can I overcome the current block in my life?",
] as const;

export const ASTRAL_RESTRICTED_STORAGE_KEY = "astral_chat_restricted";
export const ASTRAL_SESSION_STORAGE_KEY = "astral_chat_session_v3";

export interface AstralChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  drawnCard?: string;
  badge?: string;
}

export interface AstralUserProfile {
  name: string;
  zodiacSign: string;
  mobile: string;
  city: string;
  email: string;
}

export interface AstralLeadInput extends AstralUserProfile {
  question1: string;
  question2: string;
  stage?: "form-submitted" | "questions-completed";
}

export function isValidZodiacSign(value: string): boolean {
  return ZODIAC_SIGNS.some(
    (z) => z.name.toLowerCase() === value.trim().toLowerCase(),
  );
}

export function validateLeadInput(
  input: Partial<AstralLeadInput>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = (input.name ?? "").trim();
  const zodiacSign = (input.zodiacSign ?? "").trim();
  const mobileRaw = (input.mobile ?? "").trim();
  const city = (input.city ?? "").trim();
  const email = (input.email ?? "").trim();

  if (name.length < 2) {
    errors["name"] = "Please enter your name (at least 2 characters).";
  }

  if (!zodiacSign || !isValidZodiacSign(zodiacSign)) {
    errors["zodiacSign"] = "Please select your zodiac sign.";
  }

  const digits = mobileRaw.replace(/[\s\-().+]/g, "");
  const isValidIndian10 = /^[6-9]\d{9}$/.test(digits);
  const isValidIndianWithCode = /^91[6-9]\d{9}$/.test(digits);
  const isValidIntl = /^\d{10,15}$/.test(digits);
  if (!isValidIndian10 && !isValidIndianWithCode && !isValidIntl) {
    errors["mobile"] =
      "Enter a valid 10-digit Indian or international mobile number.";
  }

  if (city.length < 2) {
    errors["city"] = "Please enter your city.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors["email"] = "Please enter a valid email address.";
  }

  return errors;
}
