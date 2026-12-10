import { createServerFn } from "@tanstack/react-start";
import type { DailyHoroscopeResult } from "./horoscope-types";

export const getDailyHoroscope = createServerFn({ method: "POST" })
  .inputValidator((input: { sign: string; focus?: string }) => {
    if (!input || typeof input.sign !== "string" || !input.sign.trim()) {
      throw new Error("Please select a zodiac sign.");
    }
    return {
      sign: input.sign.trim(),
      focus: typeof input.focus === "string" ? input.focus.trim() : "General",
    };
  })
  .handler(async ({ data }): Promise<DailyHoroscopeResult> => {
    const { generateDailyHoroscope } = await import("./horoscope.server");
    return generateDailyHoroscope(data);
  });
