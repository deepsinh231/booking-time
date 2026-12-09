import type { PassType } from "@prisma/client";
import { INITIAL_QUANTITIES, type PassQuantities } from "@/lib/bookingUtils";
import type { FestivalDayItem } from "@/lib/services/apiService";

export const BOOKING_DRAFT_STORAGE_KEY = "garba_booking_draft_v1";
const MAX_QTY_PER_ITEM = 100;

export interface BookingDraftState {
  selectedDates: string[];
  quantities: PassQuantities;
  dandiyaCount: number;
}

function sanitizeQuantity(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) || !Number.isInteger(raw)) {
    return 0;
  }
  if (raw < 0) return 0;
  if (raw > MAX_QTY_PER_ITEM) return MAX_QTY_PER_ITEM;
  return raw;
}

/**
 * Validates and sanitizes an untrusted draft object (e.g. from localStorage)
 * against current festival rules so tampered values like -6, NaN, or past dates are safely rejected.
 */
export function sanitizeBookingDraft(
  raw: unknown,
  festivalDays: FestivalDayItem[],
  allowAllDaysAfterStart: boolean
): BookingDraftState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const bookableSet = new Set(
    festivalDays.filter((d) => d.isBookable).map((d) => d.date)
  );
  const hasPastDays = festivalDays.some((d) => d.isPast);

  const selectedDates = Array.isArray(obj.selectedDates)
    ? Array.from(
        new Set(
          obj.selectedDates.filter(
            (d): d is string => typeof d === "string" && bookableSet.has(d)
          )
        )
      ).sort()
    : [];

  const rawQty =
    obj.quantities &&
    typeof obj.quantities === "object" &&
    !Array.isArray(obj.quantities)
      ? (obj.quantities as Record<string, unknown>)
      : {};

  const quantities: PassQuantities = { ...INITIAL_QUANTITIES };
  (Object.keys(INITIAL_QUANTITIES) as PassType[]).forEach((key) => {
    quantities[key] = sanitizeQuantity(rawQty[key]);
  });

  if (selectedDates.length === 0) {
    quantities.DAY_ADULT = 0;
    quantities.DAY_CHILD = 0;
    quantities.FAMILY_PASS = 0;
  }

  if (hasPastDays && !allowAllDaysAfterStart) {
    quantities.ALL_DAYS_ADULT = 0;
    quantities.ALL_DAYS_CHILD = 0;
  }

  const guardianCount =
    quantities.ALL_DAYS_ADULT +
    quantities.ALL_DAYS_CHILD +
    quantities.DAY_ADULT +
    quantities.DAY_CHILD +
    quantities.FAMILY_PASS;

  const dandiyaCount = sanitizeQuantity(obj.dandiyaCount);
  if (guardianCount === 0) {
    quantities.UNDER_5 = 0;
  }

  return {
    selectedDates,
    quantities,
    dandiyaCount,
  };
}

export function loadValidatedBookingDraft(
  festivalDays: FestivalDayItem[],
  allowAllDaysAfterStart: boolean
): BookingDraftState | null {
  if (typeof window === "undefined") return null;

  try {
    const rawStr = window.localStorage.getItem(BOOKING_DRAFT_STORAGE_KEY);
    if (!rawStr) return null;

    const parsed = JSON.parse(rawStr) as unknown;
    const sanitized = sanitizeBookingDraft(
      parsed,
      festivalDays,
      allowAllDaysAfterStart
    );

    if (!sanitized) {
      window.localStorage.removeItem(BOOKING_DRAFT_STORAGE_KEY);
      return null;
    }

    // Persist sanitized state back if tampering was stripped
    window.localStorage.setItem(
      BOOKING_DRAFT_STORAGE_KEY,
      JSON.stringify(sanitized)
    );
    return sanitized;
  } catch {
    window.localStorage.removeItem(BOOKING_DRAFT_STORAGE_KEY);
    return null;
  }
}

export function saveBookingDraft(draft: BookingDraftState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      BOOKING_DRAFT_STORAGE_KEY,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearBookingDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(BOOKING_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
