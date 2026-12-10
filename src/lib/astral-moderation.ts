export interface ModerationResult {
  allowed: boolean;
  reason?: string;
}

const ENGLISH_PROFANITY = [
  "fuck",
  "fucker",
  "fucking",
  "motherfucker",
  "mf",
  "shit",
  "bullshit",
  "bitch",
  "bitches",
  "asshole",
  "bastard",
  "dick",
  "cock",
  "pussy",
  "cunt",
  "whore",
  "slut",
  "prostitute",
  "rape",
  "rapist",
  "nigger",
  "nigga",
  "faggot",
  "fag",
  "retard",
  "retarded",
  "dumbass",
  "jackass",
  "crap",
  "twat",
  "wanker",
  "prick",
  "douchebag",
  "scumbag",
  "suck my",
  "blowjob",
  "porn",
  "xxx",
  "kill yourself",
  "kys",
  "go die",
  "idiot",
  "moron",
  "stupid bot",
  "scammer",
  "fraud",
];

const HINDI_HINGLISH_PROFANITY = [
  "madarchod",
  "madar chod",
  "bhenchod",
  "behenchod",
  "bhosdike",
  "bhosdi",
  "bhosda",
  "chutiya",
  "chutiye",
  "chutiyapa",
  "chut",
  "gaand",
  "gand",
  "gandu",
  "gaandu",
  "harami",
  "haramkhor",
  "haraami",
  "kamina",
  "kamine",
  "kaminey",
  "kutta",
  "kutte",
  "kutiya",
  "kuttiya",
  "randi",
  "raand",
  "lauda",
  "laude",
  "loda",
  "lode",
  "lund",
  "lodu",
  "lavda",
  "lavde",
  "bsdk",
  "bkl",
  "mkc",
  "tmkc",
  "mc",
  "bc",
  "saala",
  "saale",
  "sala",
  "sale",
  "chodu",
  "chodna",
  "chod",
  "jhant",
  "jhatu",
  "tatti",
  "suar",
  "ullu",
  "hijda",
  "hijra",
  "chhakka",
  "gashti",
  "chinaal",
  "chinal",
  "bhadwa",
  "bhadwe",
  "napunsak",
  "bakwas",
  "pagal",
  "bewakoof",
  "bevakuf",
  "gadha",
  "gadhe",
  "nalayak",
  "nikamma",
  "ghatiya",
  "kameena",
  "kameene",
  "teri maa",
  "teri behen",
  "maa ki",
  "behen ki",
];

const ALL_BLOCKED_TERMS = [...ENGLISH_PROFANITY, ...HINDI_HINGLISH_PROFANITY];

function normalizeForModeration(input: string): string {
  return input
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/[3]/g, "e")
    .replace(/[1!|]/g, "i")
    .replace(/[0]/g, "o")
    .replace(/[$5]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[^a-z\s]/g, " ")
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const TERM_PATTERNS = ALL_BLOCKED_TERMS.map(
  (term) => new RegExp(`(?:^|\\s)${escapeRegex(term)}(?:$|\\s)`, "i"),
);

export const RESTRICTION_MESSAGE =
  "Restricted: AstralTarot24 maintains a respectful and positive environment. Foul or abusive language is strictly prohibited. Your chat access has been stopped immediately.";

export function moderateUserMessage(message: string): ModerationResult {
  const raw = message.trim();
  if (!raw) {
    return { allowed: false, reason: "Please enter a question." };
  }

  const normalized = normalizeForModeration(raw);
  const collapsed = normalized.replace(/\s+/g, "");

  for (let i = 0; i < ALL_BLOCKED_TERMS.length; i += 1) {
    const term = ALL_BLOCKED_TERMS[i]!;
    const pattern = TERM_PATTERNS[i]!;
    if (pattern.test(normalized)) {
      return { allowed: false, reason: RESTRICTION_MESSAGE };
    }
    if (term.length >= 5 && !term.includes(" ") && collapsed.includes(term)) {
      return { allowed: false, reason: RESTRICTION_MESSAGE };
    }
  }

  return { allowed: true };
}
