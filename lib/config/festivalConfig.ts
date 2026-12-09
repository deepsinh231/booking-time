import type { PassType } from "@prisma/client";

export const FESTIVAL_NAME = "Shree Temple Garba 2026";

export interface FestivalDateInfo {
  date: string;
  label: string;
  dayNumber: number;
}

export const FESTIVAL_DATES: readonly FestivalDateInfo[] = [
  { date: "2026-10-15", label: "Day 1 - Thu, Oct 15", dayNumber: 1 },
  { date: "2026-10-16", label: "Day 2 - Fri, Oct 16", dayNumber: 2 },
  { date: "2026-10-17", label: "Day 3 - Sat, Oct 17", dayNumber: 3 },
  { date: "2026-10-18", label: "Day 4 - Sun, Oct 18", dayNumber: 4 },
  { date: "2026-10-19", label: "Day 5 - Mon, Oct 19", dayNumber: 5 },
  { date: "2026-10-20", label: "Day 6 - Tue, Oct 20", dayNumber: 6 },
  { date: "2026-10-21", label: "Day 7 - Wed, Oct 21", dayNumber: 7 },
  { date: "2026-10-22", label: "Day 8 - Thu, Oct 22", dayNumber: 8 },
  { date: "2026-10-23", label: "Day 9 - Fri, Oct 23", dayNumber: 9 },
] as const;

export const VALID_FESTIVAL_DATE_SET = new Set<string>(
  FESTIVAL_DATES.map((d) => d.date)
);

export const PASS_UNIT_PRICES: Record<PassType, number> = {
  DAY_ADULT: 15,
  DAY_CHILD: 8,
  ALL_DAYS_ADULT: 60,
  ALL_DAYS_CHILD: 30,
  FAMILY_PASS: 40,
  UNDER_5: 0,
};

export const DANDIYA_STICK_PRICE = 5;

export function getAllFestivalDateStrings(): string[] {
  return FESTIVAL_DATES.map((d) => d.date);
}

export function getDefaultFestivalDate(): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (VALID_FESTIVAL_DATE_SET.has(todayIso)) {
    return todayIso;
  }
  return FESTIVAL_DATES[0].date;
}
