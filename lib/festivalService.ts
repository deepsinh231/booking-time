import type { PassType } from "@prisma/client";
import {
  DANDIYA_STICK_PRICE,
  FESTIVAL_DATES,
  PASS_UNIT_PRICES,
  type FestivalDateInfo,
} from "@/lib/config/festivalConfig";
import { prisma } from "@/lib/prisma";

export interface AnnotatedFestivalDay extends FestivalDateInfo {
  isActive: boolean;
  isPast: boolean;
  isBookable: boolean;
}

export function getTodayDateInFestivalTimezone(now: Date = new Date()): string {
  const timeZone = process.env.FESTIVAL_TIMEZONE || "Asia/Kolkata";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formatFestivalDayLabel(dateStr: string, dayNumber: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(utcDate);
  return `Day ${dayNumber} - ${formatted}`;
}

export function buildConsecutiveFestivalDays(
  startDate: string,
  daysCount = 9
): { date: string; label: string; dayNumber: number; isActive: boolean }[] {
  const [year, month, day] = startDate.split("-").map(Number);
  const result: { date: string; label: string; dayNumber: number; isActive: boolean }[] = [];

  for (let i = 0; i < daysCount; i++) {
    const dt = new Date(Date.UTC(year, month - 1, day + i));
    const dateStr = dt.toISOString().slice(0, 10);
    const dayNumber = i + 1;
    result.push({
      date: dateStr,
      label: formatFestivalDayLabel(dateStr, dayNumber),
      dayNumber,
      isActive: true,
    });
  }

  return result;
}

export function annotateFestivalDays(
  days: { date: string; label: string; dayNumber: number; isActive: boolean }[],
  todayDate: string = getTodayDateInFestivalTimezone()
): AnnotatedFestivalDay[] {
  return days.map((d) => {
    const isPast = d.date < todayDate;
    return {
      date: d.date,
      label: d.label,
      dayNumber: d.dayNumber,
      isActive: d.isActive,
      isPast,
      isBookable: d.isActive && !isPast,
    };
  });
}

export async function getFestivalSchedule(
  todayDate: string = getTodayDateInFestivalTimezone()
): Promise<{
  todayDate: string;
  days: AnnotatedFestivalDay[];
}> {
  const dbDays = await prisma.festivalDay.findMany({
    orderBy: { date: "asc" },
    select: {
      date: true,
      label: true,
      dayNumber: true,
      isActive: true,
    },
  });

  const sourceDays =
    dbDays.length > 0
      ? dbDays
      : FESTIVAL_DATES.map((d) => ({ ...d, isActive: true }));

  return {
    todayDate,
    days: annotateFestivalDays(sourceDays, todayDate),
  };
}

export async function getFestivalPricing(): Promise<{
  passes: Record<PassType, number>;
  dandiyaStickPerPair: number;
}> {
  const passes: Record<PassType, number> = { ...PASS_UNIT_PRICES };
  let dandiyaStickPerPair = DANDIYA_STICK_PRICE;

  try {
    const rows = await prisma.passPricing.findMany();
    for (const row of rows) {
      if (row.key === "DANDIYA_STICK") {
        dandiyaStickPerPair = row.price;
      } else if (row.key in passes) {
        passes[row.key as PassType] = row.price;
      }
    }
  } catch {
    // Fallback to static config defaults if table is empty or not migrated yet
  }

  return { passes, dandiyaStickPerPair };
}

const ALLOW_ALL_DAYS_KEY = "allowAllDaysAfterStart";

export async function getAllowAllDaysAfterStart(): Promise<boolean> {
  try {
    const row = await prisma.appSetting.findUnique({
      where: { key: ALLOW_ALL_DAYS_KEY },
    });
    return row?.value === "true";
  } catch {
    return false;
  }
}

export async function setAllowAllDaysAfterStart(
  allowed: boolean
): Promise<boolean> {
  await prisma.appSetting.upsert({
    where: { key: ALLOW_ALL_DAYS_KEY },
    update: { value: allowed ? "true" : "false" },
    create: { key: ALLOW_ALL_DAYS_KEY, value: allowed ? "true" : "false" },
  });
  return allowed;
}
