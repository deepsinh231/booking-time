import type { PassType } from "@prisma/client";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import {
  DANDIYA_STICK_PRICE,
  getAllFestivalDateStrings,
  PASS_UNIT_PRICES,
} from "@/lib/config/festivalConfig";
import { AppError } from "@/lib/core/appError";
import type { AnnotatedFestivalDay } from "@/lib/festivalService";

export interface BookingItemInput {
  passType: PassType;
  quantity: number;
  selectedDates: string[];
}

export interface ComputedBookingItem {
  passType: PassType;
  quantity: number;
  selectedDates: string[];
  unitPrice: number;
  subtotal: number;
}

export interface PricingSummary {
  items: ComputedBookingItem[];
  adultsCount: number;
  childrenCount: number;
  under5Count: number;
  totalHeadcount: number;
  dandiyaCount: number;
  dandiyaTotal: number;
  passesTotal: number;
  totalAmount: number;
  suggestedFamilyPassSavingsPerDay: number;
}

export interface PricingValidationContext {
  todayDate?: string;
  scheduleDays?: AnnotatedFestivalDay[];
  passPrices?: Record<PassType, number>;
  dandiyaPrice?: number;
  allowAllDaysAfterStart?: boolean;
}

export function calculateBookingPricing(
  rawItems: BookingItemInput[],
  dandiyaCount: number,
  context?: PricingValidationContext
): PricingSummary {
  if ((!Array.isArray(rawItems) || rawItems.length === 0) && dandiyaCount <= 0) {
    throw AppError.badRequest(
      API_MESSAGES.BOOKING_EMPTY_ITEMS,
      ERROR_CODES.BOOKING_EMPTY_ITEMS
    );
  }

  const scheduleDays: AnnotatedFestivalDay[] =
    context?.scheduleDays ??
    getAllFestivalDateStrings().map((date, idx) => ({
      date,
      label: `Day ${idx + 1}`,
      dayNumber: idx + 1,
      isActive: true,
      isPast: context?.todayDate ? date < context.todayDate : false,
      isBookable: context?.todayDate ? date >= context.todayDate : true,
    }));

  const dayMap = new Map<string, AnnotatedFestivalDay>();
  for (const day of scheduleDays) {
    dayMap.set(day.date, day);
  }

  const bookableDates = scheduleDays
    .filter((d) => d.isBookable)
    .map((d) => d.date)
    .sort();
  const hasPastDays = scheduleDays.some((d) => d.isPast);
  const allowAllDaysAfterStart = context?.allowAllDaysAfterStart ?? false;

  const computedItems: ComputedBookingItem[] = [];

  let adultsCount = 0;
  let childrenCount = 0;
  let under5Count = 0;
  let passesTotal = 0;
  let dayAdultQty = 0;
  let dayChildQty = 0;

  const validateRequestedDates = (dates: string[]): string[] => {
    const uniqueDates = Array.from(new Set(dates));
    for (const d of uniqueDates) {
      const dayRecord = dayMap.get(d);
      if (!dayRecord) {
        throw AppError.badRequest(
          `Invalid festival date: ${d}`,
          ERROR_CODES.BOOKING_INVALID_DATE
        );
      }
      if (dayRecord.isPast) {
        throw AppError.badRequest(
          `Cannot book passes for past festival date: ${d}`,
          ERROR_CODES.BOOKING_PAST_DATE,
          { pastDate: d }
        );
      }
      if (!dayRecord.isActive) {
        throw AppError.badRequest(
          `Festival date ${d} is currently disabled by admin.`,
          ERROR_CODES.BOOKING_INVALID_DATE,
          { disabledDate: d }
        );
      }
    }
    return uniqueDates.sort();
  };

  const activePassPrices = context?.passPrices ?? PASS_UNIT_PRICES;
  const activeDandiyaPrice = context?.dandiyaPrice ?? DANDIYA_STICK_PRICE;

  for (const item of rawItems) {
    const unitPrice = activePassPrices[item.passType];
    if (unitPrice === undefined) {
      throw AppError.badRequest(
        `Unsupported pass type: ${String(item.passType)}`,
        ERROR_CODES.BOOKING_INVALID_PASS_TYPE
      );
    }

    const isAllDays =
      item.passType === "ALL_DAYS_ADULT" || item.passType === "ALL_DAYS_CHILD";

    let normalizedDates: string[];
    if (isAllDays) {
      if (hasPastDays && !allowAllDaysAfterStart) {
        throw AppError.badRequest(
          "All-Days Pass is disabled because one or more festival dates have already passed.",
          ERROR_CODES.BOOKING_PAST_DATE
        );
      }
      if (bookableDates.length === 0) {
        throw AppError.badRequest(
          API_MESSAGES.BOOKING_PAST_DATE,
          ERROR_CODES.BOOKING_PAST_DATE
        );
      }
      normalizedDates = [...bookableDates];
    } else if (item.passType === "UNDER_5") {
      if (item.selectedDates.length > 0) {
        normalizedDates = validateRequestedDates(item.selectedDates);
      } else {
        if (bookableDates.length === 0) {
          throw AppError.badRequest(
            API_MESSAGES.BOOKING_PAST_DATE,
            ERROR_CODES.BOOKING_PAST_DATE
          );
        }
        normalizedDates = [...bookableDates];
      }
    } else {
      if (!item.selectedDates || item.selectedDates.length === 0) {
        throw AppError.badRequest(
          `At least one valid upcoming festival date is required for ${item.passType}.`,
          ERROR_CODES.BOOKING_INVALID_DATE
        );
      }
      normalizedDates = validateRequestedDates(item.selectedDates);
    }

    const multiplier =
      isAllDays || item.passType === "UNDER_5" ? 1 : normalizedDates.length;
    const subtotal = item.quantity * unitPrice * multiplier;

    computedItems.push({
      passType: item.passType,
      quantity: item.quantity,
      selectedDates: normalizedDates,
      unitPrice,
      subtotal,
    });

    passesTotal += subtotal;

    switch (item.passType) {
      case "DAY_ADULT":
        adultsCount += item.quantity;
        dayAdultQty += item.quantity;
        break;
      case "ALL_DAYS_ADULT":
        adultsCount += item.quantity;
        break;
      case "DAY_CHILD":
        childrenCount += item.quantity;
        dayChildQty += item.quantity;
        break;
      case "ALL_DAYS_CHILD":
        childrenCount += item.quantity;
        break;
      case "FAMILY_PASS":
        adultsCount += item.quantity * 2;
        childrenCount += item.quantity * 2;
        break;
      case "UNDER_5":
        under5Count += item.quantity;
        break;
    }
  }

  const totalHeadcount = adultsCount + childrenCount + under5Count;
  if (totalHeadcount <= 0 && dandiyaCount <= 0) {
    throw AppError.badRequest(
      API_MESSAGES.BOOKING_ZERO_PASSES,
      ERROR_CODES.BOOKING_ZERO_PASSES
    );
  }
  if (under5Count > 0 && adultsCount + childrenCount === 0) {
    throw AppError.badRequest(
      "At least one Adult, Child, or Family Pass is required to include Kids Under 5.",
      ERROR_CODES.BOOKING_ZERO_PASSES
    );
  }

  const dandiyaTotal = dandiyaCount * activeDandiyaPrice;
  const totalAmount = passesTotal + dandiyaTotal;

  const eligibleFamilyBundles = Math.min(
    Math.floor(dayAdultQty / 2),
    Math.floor(dayChildQty / 2)
  );
  const suggestedFamilyPassSavingsPerDay = eligibleFamilyBundles * 6;

  return {
    items: computedItems,
    adultsCount,
    childrenCount,
    under5Count,
    totalHeadcount,
    dandiyaCount,
    dandiyaTotal,
    passesTotal,
    totalAmount,
    suggestedFamilyPassSavingsPerDay,
  };
}
