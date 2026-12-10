export interface ZodiacSignInfo {
  name: string;
  symbol: string;
  dates: string;
  element: "Fire" | "Earth" | "Air" | "Water";
}

export const ZODIAC_SIGNS: ZodiacSignInfo[] = [
  { name: "Aries", symbol: "♈", dates: "Mar 21 – Apr 19", element: "Fire" },
  { name: "Taurus", symbol: "♉", dates: "Apr 20 – May 20", element: "Earth" },
  { name: "Gemini", symbol: "♊", dates: "May 21 – Jun 20", element: "Air" },
  { name: "Cancer", symbol: "♋", dates: "Jun 21 – Jul 22", element: "Water" },
  { name: "Leo", symbol: "♌", dates: "Jul 23 – Aug 22", element: "Fire" },
  { name: "Virgo", symbol: "♍", dates: "Aug 23 – Sep 22", element: "Earth" },
  { name: "Libra", symbol: "♎", dates: "Sep 23 – Oct 22", element: "Air" },
  { name: "Scorpio", symbol: "♏", dates: "Oct 23 – Nov 21", element: "Water" },
  {
    name: "Sagittarius",
    symbol: "♐",
    dates: "Nov 22 – Dec 21",
    element: "Fire",
  },
  {
    name: "Capricorn",
    symbol: "♑",
    dates: "Dec 22 – Jan 19",
    element: "Earth",
  },
  { name: "Aquarius", symbol: "♒", dates: "Jan 20 – Feb 18", element: "Air" },
  { name: "Pisces", symbol: "♓", dates: "Feb 19 – Mar 20", element: "Water" },
];

export const HOROSCOPE_FOCUSES = [
  "General",
  "Love & Relationships",
  "Career & Purpose",
  "Wellness & Mindset",
] as const;

export type HoroscopeFocus = (typeof HOROSCOPE_FOCUSES)[number];

export interface DailyHoroscopeResult {
  sign: string;
  focus: HoroscopeFocus;
  dateLabel: string;
  headline: string;
  overview: string;
  love: string;
  career: string;
  luckyNumber: string;
  luckyColor: string;
  cosmicTip: string;
}
