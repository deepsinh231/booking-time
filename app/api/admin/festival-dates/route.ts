import { requireStaffAuth } from "@/lib/auth";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import {
  buildConsecutiveFestivalDays,
  formatFestivalDayLabel,
  getAllowAllDaysAfterStart,
  getFestivalSchedule,
  setAllowAllDaysAfterStart,
} from "@/lib/festivalService";
import { prisma } from "@/lib/prisma";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(str: string): boolean {
  if (!DATE_REGEX.test(str)) return false;
  const parsed = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === str;
}

export const GET = withApiHandler(async () => {
  await requireStaffAuth(["ADMIN"]);
  const [schedule, allowAllDaysAfterStart] = await Promise.all([
    getFestivalSchedule(),
    getAllowAllDaysAfterStart(),
  ]);
  return ApiResponse.success({ ...schedule, allowAllDaysAfterStart });
});

export const PUT = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);

  if (typeof body.allowAllDaysAfterStart === "boolean") {
    await setAllowAllDaysAfterStart(body.allowAllDaysAfterStart);
    if (typeof body.startDate !== "string" && !Array.isArray(body.dates)) {
      const [schedule, allowAllDaysAfterStart] = await Promise.all([
        getFestivalSchedule(),
        getAllowAllDaysAfterStart(),
      ]);
      return ApiResponse.success(
        { ...schedule, allowAllDaysAfterStart },
        { message: API_MESSAGES.FESTIVAL_DATES_UPDATED }
      );
    }
  }

  // Mode A: Admin selects a new startDate (generates 9 consecutive active days)
  if (typeof body.startDate === "string") {
    const startDate = body.startDate.trim();
    if (!isValidIsoDate(startDate)) {
      throw AppError.badRequest(
        "startDate must be a valid YYYY-MM-DD calendar date.",
        ERROR_CODES.BOOKING_INVALID_DATE
      );
    }

    const daysCount =
      typeof body.daysCount === "number" &&
      Number.isInteger(body.daysCount) &&
      body.daysCount >= 1 &&
      body.daysCount <= 30
        ? body.daysCount
        : 9;

    const generated = buildConsecutiveFestivalDays(startDate, daysCount);

    await prisma.$transaction(async (tx) => {
      await tx.festivalDay.deleteMany({});
      await tx.festivalDay.createMany({ data: generated });
    });

    const schedule = await getFestivalSchedule();
    return ApiResponse.success(schedule, {
      message: API_MESSAGES.FESTIVAL_DATES_UPDATED,
    });
  }

  // Mode B: Admin provides explicit array of dates (e.g. toggling isActive or custom dates)
  if (Array.isArray(body.dates) && body.dates.length > 0) {
    const normalized: {
      date: string;
      label: string;
      dayNumber: number;
      isActive: boolean;
    }[] = [];

    const sortedRaw = [...body.dates].filter(
      (d): d is Record<string, unknown> =>
        Boolean(d) && typeof d === "object" && !Array.isArray(d)
    );

    if (sortedRaw.length === 0) {
      throw AppError.badRequest(
        API_MESSAGES.FESTIVAL_DATES_REQUIRED,
        ERROR_CODES.FESTIVAL_DATES_REQUIRED
      );
    }

    sortedRaw.forEach((item, idx) => {
      const dateStr = typeof item.date === "string" ? item.date.trim() : "";
      if (!isValidIsoDate(dateStr)) {
        throw AppError.badRequest(
          `Invalid calendar date at index ${idx}: ${String(item.date)}`,
          ERROR_CODES.BOOKING_INVALID_DATE
        );
      }

      const dayNumber =
        typeof item.dayNumber === "number" && Number.isInteger(item.dayNumber)
          ? item.dayNumber
          : idx + 1;
      const label =
        typeof item.label === "string" && item.label.trim()
          ? item.label.trim()
          : formatFestivalDayLabel(dateStr, dayNumber);
      const isActive =
        typeof item.isActive === "boolean" ? item.isActive : true;

      normalized.push({ date: dateStr, label, dayNumber, isActive });
    });

    await prisma.$transaction(async (tx) => {
      await tx.festivalDay.deleteMany({});
      await tx.festivalDay.createMany({ data: normalized });
    });

    const schedule = await getFestivalSchedule();
    return ApiResponse.success(schedule, {
      message: API_MESSAGES.FESTIVAL_DATES_UPDATED,
    });
  }

  throw AppError.badRequest(
    API_MESSAGES.FESTIVAL_DATES_REQUIRED,
    ERROR_CODES.FESTIVAL_DATES_REQUIRED
  );
});
