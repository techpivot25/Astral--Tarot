import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ASTRAL_MAX_FREE_QUESTIONS,
  ASTRAL_RESTRICTED_STORAGE_KEY,
  ASTRAL_SESSION_STORAGE_KEY,
  ASTRAL_STARTER_QUESTIONS,
  validateLeadInput,
  type AstralChatMessage,
  type AstralUserProfile,
} from "@/lib/astral-chat-types";
import {
  moderateUserMessage,
  RESTRICTION_MESSAGE,
} from "@/lib/astral-moderation";
import { ZODIAC_SIGNS } from "@/lib/horoscope-types";

interface StoredSessionState {
  messages: AstralChatMessage[];
  questionCount: number;
  questionsAsked: string[];
  userProfile: AstralUserProfile | null;
  leadSynced: boolean;
}

const INITIAL_GREETING: AstralChatMessage = {
  id: "astral-greeting",
  role: "assistant",
  text: "Welcome to AstralTarot24.in! I am Astral, your personal tarot guide.",
};

function renderFormattedText(text: string) {
  if (text.includes("AstralTarot24.in! I am Astral")) {
    return (
      <>
        Welcome to AstralTarot24.in! I am <strong>Astral</strong>, your personal
        tarot guide.
      </>
    );
  }
  return text;
}

function isRestrictedPersisted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.sessionStorage.getItem(ASTRAL_RESTRICTED_STORAGE_KEY) === "true" ||
      window.localStorage.getItem(ASTRAL_RESTRICTED_STORAGE_KEY) === "true"
    );
  } catch {
    return false;
  }
}

function persistRestriction() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ASTRAL_RESTRICTED_STORAGE_KEY, "true");
    window.localStorage.setItem(ASTRAL_RESTRICTED_STORAGE_KEY, "true");
  } catch {
    // Ignore storage quota errors
  }
}

export function AstralChatbot() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AstralChatMessage[]>([
    INITIAL_GREETING,
  ]);
  const [userProfile, setUserProfile] = useState<AstralUserProfile | null>(
    null,
  );
  const [questionCount, setQuestionCount] = useState(0);
  const [questionsAsked, setQuestionsAsked] = useState<string[]>([]);
  const [restricted, setRestricted] = useState(false);
  const [leadSynced, setLeadSynced] = useState(false);
  const [leadSyncBusy, setLeadSyncBusy] = useState(false);
  const [leadSyncError, setLeadSyncError] = useState<string | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState<AstralUserProfile>({
    name: "",
    zodiacSign: "",
    mobile: "",
    city: "",
    email: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current || typeof window === "undefined") return;
    hydratedRef.current = true;

    if (isRestrictedPersisted()) {
      setRestricted(true);
    }

    try {
      const raw = window.sessionStorage.getItem(ASTRAL_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSessionState>;
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(
            parsed.messages.map((m) =>
              m.id === "astral-greeting" ? INITIAL_GREETING : m,
            ),
          );
        }
        if (
          parsed.userProfile &&
          typeof parsed.userProfile.name === "string" &&
          typeof parsed.userProfile.zodiacSign === "string"
        ) {
          setUserProfile(parsed.userProfile);
        }
        if (typeof parsed.questionCount === "number") {
          setQuestionCount(parsed.questionCount);
        }
        if (Array.isArray(parsed.questionsAsked)) {
          setQuestionsAsked(parsed.questionsAsked);
        }
        if (typeof parsed.leadSynced === "boolean") {
          setLeadSynced(parsed.leadSynced);
        }
      }
    } catch {
      // Ignore malformed session data
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current || typeof window === "undefined") return;
    try {
      const state: StoredSessionState = {
        messages,
        questionCount,
        questionsAsked,
        userProfile,
        leadSynced,
      };
      window.sessionStorage.setItem(
        ASTRAL_SESSION_STORAGE_KEY,
        JSON.stringify(state),
      );
    } catch {
      // Ignore storage errors
    }
  }, [messages, questionCount, questionsAsked, userProfile, leadSynced]);

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [
    open,
    messages,
    chatBusy,
    userProfile,
    leadSynced,
    leadSyncBusy,
    restricted,
  ]);

  function triggerRestriction() {
    persistRestriction();
    setRestricted(true);
    setChatError(null);
    setMessages((prev) => {
      if (prev.some((m) => m.id === "astral-restricted-alert")) return prev;
      return [
        ...prev,
        {
          id: "astral-restricted-alert",
          role: "system",
          text: RESTRICTION_MESSAGE,
        },
      ];
    });
  }

  async function syncProfileLead(profile: AstralUserProfile) {
    try {
      await fetch("/api/astral-lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          zodiacSign: profile.zodiacSign,
          mobile: profile.mobile,
          city: profile.city,
          email: profile.email,
          question1: "",
          question2: "",
          stage: "form-submitted",
        }),
      });
    } catch {
      // Non-blocking: completed Q&A flow will retry /api/astral-lead
    }
  }

  function submitProfileForm(e: React.FormEvent) {
    e.preventDefault();
    if (restricted || userProfile) return;

    const cleaned: AstralUserProfile = {
      name: profileForm.name.trim(),
      zodiacSign: profileForm.zodiacSign.trim(),
      mobile: profileForm.mobile.trim(),
      city: profileForm.city.trim(),
      email: profileForm.email.trim(),
    };

    const errs = validateLeadInput({
      ...cleaned,
      question1: "",
      question2: "",
    });
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setFormErrors({});
    setUserProfile(cleaned);
    setMessages((prev) => [
      ...prev,
      {
        id: `astral-ready-${Date.now()}`,
        role: "assistant",
        text: `Thank you, ${cleaned.name}! With your ${cleaned.zodiacSign} energy in mind, tap a popular question below or type your own question.`,
      },
    ]);
    void syncProfileLead(cleaned);
  }

  async function syncCompletedLead(
    profile: AstralUserProfile,
    asked: string[],
  ) {
    if (leadSyncBusy || leadSynced) return;
    setLeadSyncBusy(true);
    setLeadSyncError(null);
    try {
      const res = await fetch("/api/astral-lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          zodiacSign: profile.zodiacSign,
          mobile: profile.mobile,
          city: profile.city,
          email: profile.email,
          question1: asked[0] ?? "",
          question2: asked[1] ?? "",
          stage: "questions-completed",
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setLeadSyncError(
          errData.error ||
            "Your questions are complete. Continue to the booking page below.",
        );
      } else {
        setLeadSynced(true);
      }
    } catch {
      setLeadSyncError(
        "Your questions are complete. Continue to the booking page below.",
      );
    } finally {
      setLeadSyncBusy(false);
    }
  }

  async function sendQuestion(rawText: string) {
    const trimmed = rawText.trim();
    if (
      !trimmed ||
      !userProfile ||
      chatBusy ||
      restricted ||
      questionCount >= ASTRAL_MAX_FREE_QUESTIONS
    ) {
      return;
    }

    const clientMod = moderateUserMessage(trimmed);
    if (!clientMod.allowed) {
      setInputValue("");
      triggerRestriction();
      return;
    }

    setChatError(null);
    setInputValue("");
    setChatBusy(true);

    const userMsg: AstralChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg]
      .filter(
        (m) =>
          m.id !== "astral-greeting" &&
          !m.id.startsWith("astral-ready-") &&
          m.role !== "system",
      )
      .slice(-6)
      .map((m) => ({
        role: m.role as "user" | "assistant",
        text: m.text,
      }));

    const priorHistory = nextHistory.slice(0, -1);
    const nextQuestionNum = questionCount + 1;

    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/astral-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory,
          questionNumber: nextQuestionNum,
          userName: userProfile.name,
          zodiacSign: userProfile.zodiacSign,
        }),
      });

      const data = (await res.json()) as {
        blocked?: boolean;
        reason?: string;
        drawnCard?: string;
        reply?: string;
        error?: string;
      };

      if (data.blocked) {
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        triggerRestriction();
        return;
      }

      if (!res.ok || !data.reply) {
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        setChatError(
          data.error ||
            "Astral could not complete your reading right now. Please try again.",
        );
        return;
      }

      const botMsg: AstralChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        ...(data.drawnCard ? { drawnCard: data.drawnCard } : {}),
        badge: `${nextQuestionNum} of ${ASTRAL_MAX_FREE_QUESTIONS} free questions used`,
      };

      const updatedQuestions = [...questionsAsked, trimmed];
      setMessages((prev) => [...prev, botMsg]);
      setQuestionsAsked(updatedQuestions);
      setQuestionCount(nextQuestionNum);

      if (nextQuestionNum >= ASTRAL_MAX_FREE_QUESTIONS) {
        void syncCompletedLead(userProfile, updatedQuestions);
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setChatError("Network error connecting to Astral. Please try again.");
    } finally {
      setChatBusy(false);
    }
  }

  function goToBookingPage() {
    setOpen(false);
    void navigate({ to: "/contact" });
  }

  const remaining = Math.max(0, ASTRAL_MAX_FREE_QUESTIONS - questionCount);
  const availableChips = ASTRAL_STARTER_QUESTIONS.filter(
    (q) => !questionsAsked.includes(q),
  );
  const showChips =
    Boolean(userProfile) &&
    !restricted &&
    questionCount < ASTRAL_MAX_FREE_QUESTIONS;

  const inputDisabled =
    !userProfile ||
    restricted ||
    questionCount >= ASTRAL_MAX_FREE_QUESTIONS ||
    chatBusy;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Ask Astral tarot chat"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-50 inline-flex items-center gap-2.5 rounded-full border border-primary/50 bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_var(--gold-glow)] transition hover:scale-[1.03] hover:bg-primary/95"
      >
        <Sparkles className="size-4 shrink-0" />
        <span>Ask Astral</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Astral Tarot Chat Assistant"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-50 flex h-[min(86dvh,640px)] max-h-[calc(100dvh-1.5rem)] w-[min(calc(100vw-1.5rem),420px)] flex-col overflow-hidden rounded-2xl border border-[color-mix(in_oklab,var(--color-primary)_30%,var(--color-border))] bg-[color-mix(in_oklab,var(--color-card)_90%,white_10%)] text-card-foreground shadow-[0_20px_50px_rgb(10_6_26/34%)] sm:bottom-4 sm:right-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-deep px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full border border-primary/40 bg-primary/15 text-primary">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight text-foreground">
              Astral
            </p>
            <p className="text-[0.72rem] text-muted-foreground">
              {restricted
                ? "Chat Restricted"
                : !userProfile
                  ? "Enter your details to begin"
                  : questionCount >= ASTRAL_MAX_FREE_QUESTIONS
                    ? "2 of 2 free used"
                    : `${remaining} free ${remaining === 1 ? "question" : "questions"} left`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!restricted &&
            Boolean(userProfile) &&
            questionCount >= ASTRAL_MAX_FREE_QUESTIONS && (
              <Button
                type="button"
                variant="celestialOutline"
                size="sm"
                className="h-7 px-2.5 text-[0.72rem]"
                onClick={goToBookingPage}
              >
                <CalendarCheck className="size-3.5" />
                Book Full Reading
              </Button>
            )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Minimize chat"
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Chat Thread */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((msg) => {
          if (msg.role === "system") {
            return (
              <div
                key={msg.id}
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/50 bg-destructive/15 p-3.5 text-xs leading-5 text-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p className="font-medium">{msg.text}</p>
              </div>
            );
          }

          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                  isUser
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm border border-border bg-background/80 text-foreground"
                }`}
              >
                {msg.drawnCard && (
                  <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-wide text-primary">
                    ✦ Card Drawn: {msg.drawnCard}
                  </p>
                )}
                <p>{renderFormattedText(msg.text)}</p>
              </div>
              {msg.badge && (
                <span className="mt-1 rounded-full border border-border bg-deep/60 px-2.5 py-0.5 text-[0.68rem] text-muted-foreground">
                  {msg.badge}
                </span>
              )}
            </div>
          );
        })}

        {/* Pre-Chat User Details Form (required before questions appear) */}
        {!userProfile && !restricted && (
          <div className="rounded-xl border border-primary/40 bg-background/95 p-4 shadow-sm">
            <form onSubmit={submitProfileForm} className="space-y-3" noValidate>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Your Details
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Share your name and zodiac sign to personalize your tarot
                  reading and unlock your questions.
                </p>
              </div>

              <div>
                <Input
                  type="text"
                  placeholder="Full Name *"
                  aria-label="Name"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
                {formErrors["name"] && (
                  <p className="mt-1 text-[0.7rem] text-destructive">
                    {formErrors["name"]}
                  </p>
                )}
              </div>

              <div>
                <select
                  aria-label="Zodiac Sign"
                  value={profileForm.zodiacSign}
                  onChange={(e) =>
                    setProfileForm((f) => ({
                      ...f,
                      zodiacSign: e.target.value,
                    }))
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Select Zodiac Sign *</option>
                  {ZODIAC_SIGNS.map((sign) => (
                    <option key={sign.name} value={sign.name}>
                      {sign.symbol} {sign.name} ({sign.dates})
                    </option>
                  ))}
                </select>
                {formErrors["zodiacSign"] && (
                  <p className="mt-1 text-[0.7rem] text-destructive">
                    {formErrors["zodiacSign"]}
                  </p>
                )}
              </div>

              <div>
                <Input
                  type="tel"
                  placeholder="Mobile Number (e.g. 9876543210) *"
                  aria-label="Mobile Number"
                  value={profileForm.mobile}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, mobile: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
                {formErrors["mobile"] && (
                  <p className="mt-1 text-[0.7rem] text-destructive">
                    {formErrors["mobile"]}
                  </p>
                )}
              </div>

              <div>
                <Input
                  type="text"
                  placeholder="City *"
                  aria-label="City"
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, city: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
                {formErrors["city"] && (
                  <p className="mt-1 text-[0.7rem] text-destructive">
                    {formErrors["city"]}
                  </p>
                )}
              </div>

              <div>
                <Input
                  type="email"
                  placeholder="Email ID *"
                  aria-label="Email ID"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, email: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
                {formErrors["email"] && (
                  <p className="mt-1 text-[0.7rem] text-destructive">
                    {formErrors["email"]}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="celestial"
                size="sm"
                className="w-full"
              >
                Continue to Questions
              </Button>
            </form>
          </div>
        )}

        {/* Clickable Starter / Remaining Suggestion Chips (only after form is filled) */}
        {showChips && availableChips.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[0.72rem] font-medium uppercase tracking-wide text-muted-foreground">
              {questionCount === 0
                ? "Popular questions"
                : "Try one more question"}
            </p>
            <div className="flex flex-wrap gap-2">
              {availableChips.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatBusy}
                  onClick={() => void sendQuestion(q)}
                  className="rounded-xl border border-primary/35 bg-background/70 px-3 py-1.5 text-left text-xs leading-4 text-foreground transition hover:border-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Typing Indicator */}
        {chatBusy && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin text-primary" />
            <span>Astral is drawing a card…</span>
          </div>
        )}

        {/* Error notice */}
        {chatError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground"
          >
            {chatError}
          </div>
        )}

        {/* Post-2-Question Completion & Booking Card */}
        {Boolean(userProfile) &&
          questionCount >= ASTRAL_MAX_FREE_QUESTIONS &&
          !restricted && (
            <div className="rounded-xl border border-primary/40 bg-background/95 p-4 text-center shadow-sm">
              <div className="space-y-2.5">
                {leadSyncBusy ? (
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                ) : (
                  <CheckCircle2 className="mx-auto size-6 text-primary" />
                )}
                <p className="text-sm font-semibold text-foreground">
                  Thank you, {userProfile?.name}!
                </p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {leadSyncError
                    ? leadSyncError
                    : "You've completed your 2 free questions. Your details and questions have been shared with Astral Tarot 24."}
                </p>
                <Button
                  type="button"
                  variant="celestial"
                  size="sm"
                  onClick={goToBookingPage}
                  className="w-full"
                >
                  Book Full Reading →
                </Button>
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="inline-block text-[0.72rem] font-medium text-primary underline"
                >
                  Open Booking Page
                </Link>
              </div>
            </div>
          )}

        <div ref={scrollEndRef} />
      </div>

      {/* Input Footer (only enabled once details form is submitted) */}
      {userProfile && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(inputValue);
          }}
          className="flex items-center gap-2 border-t border-border bg-deep/70 p-3"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={inputDisabled}
            placeholder={
              restricted
                ? "Chat access has been restricted."
                : questionCount >= ASTRAL_MAX_FREE_QUESTIONS
                  ? "2 free questions used — book a full reading above."
                  : "Ask Astral your tarot question..."
            }
            aria-label="Ask Astral a question"
            className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:text-xs"
          />
          {!restricted && (
            <Button
              type="submit"
              variant="celestial"
              size="icon-sm"
              disabled={inputDisabled || !inputValue.trim()}
              aria-label="Send question"
              className="shrink-0"
            >
              <Send className="size-3.5" />
            </Button>
          )}
        </form>
      )}
    </section>
  );
}
