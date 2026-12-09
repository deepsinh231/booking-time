import type { PassType } from "@prisma/client";
import { DANDIYA_STICK_PRICE, PASS_UNIT_PRICES } from "@/lib/config/festivalConfig";
import type { FestivalPricingConfig } from "@/lib/services/apiService";

export type PassQuantities = Record<PassType, number>;

export const INITIAL_QUANTITIES: PassQuantities = {
  ALL_DAYS_ADULT: 0,
  ALL_DAYS_CHILD: 0,
  DAY_ADULT: 0,
  DAY_CHILD: 0,
  FAMILY_PASS: 0,
  UNDER_5: 0,
};

export interface BookingItemPayload {
  passType: PassType;
  quantity: number;
  selectedDates: string[];
}

export interface HeadcountSummary {
  adults: number;
  children: number;
  under5: number;
  total: number;
}

export function applyFamilyPassSavings(
  quantities: PassQuantities
): { updated: PassQuantities; appliedBundles: number } {
  const bundles = Math.min(
    Math.floor(quantities.DAY_ADULT / 2),
    Math.floor(quantities.DAY_CHILD / 2)
  );
  if (bundles <= 0) {
    return { updated: quantities, appliedBundles: 0 };
  }
  return {
    appliedBundles: bundles,
    updated: {
      ...quantities,
      DAY_ADULT: quantities.DAY_ADULT - bundles * 2,
      DAY_CHILD: quantities.DAY_CHILD - bundles * 2,
      FAMILY_PASS: quantities.FAMILY_PASS + bundles,
    },
  };
}

export function buildBookingItemsPayload(
  quantities: PassQuantities,
  selectedDates: string[]
): BookingItemPayload[] {
  return (Object.entries(quantities) as [PassType, number][])
    .filter(([, qty]) => qty > 0)
    .map(([passType, quantity]) => ({
      passType,
      quantity,
      selectedDates:
        passType === "ALL_DAYS_ADULT" ||
        passType === "ALL_DAYS_CHILD" ||
        passType === "UNDER_5"
          ? []
          : selectedDates,
    }));
}

export function computeQuantitiesTotals(
  quantities: PassQuantities,
  selectedDates: string[],
  dandiyaCount: number,
  pricing?: FestivalPricingConfig
) {
  const passes = pricing?.passes ?? PASS_UNIT_PRICES;
  const dandiyaPrice = pricing?.dandiyaStickPerPair ?? DANDIYA_STICK_PRICE;
  const daysCount = selectedDates.length;
  const lineItems: { label: string; amount: number }[] = [];

  if (quantities.ALL_DAYS_ADULT > 0) {
    lineItems.push({
      label: `${quantities.ALL_DAYS_ADULT} × All-Days Adult ($${passes.ALL_DAYS_ADULT})`,
      amount: quantities.ALL_DAYS_ADULT * passes.ALL_DAYS_ADULT,
    });
  }
  if (quantities.ALL_DAYS_CHILD > 0) {
    lineItems.push({
      label: `${quantities.ALL_DAYS_CHILD} × All-Days Child ($${passes.ALL_DAYS_CHILD})`,
      amount: quantities.ALL_DAYS_CHILD * passes.ALL_DAYS_CHILD,
    });
  }
  if (quantities.DAY_ADULT > 0 && daysCount > 0) {
    lineItems.push({
      label: `${quantities.DAY_ADULT} × Day Adult × ${daysCount}d ($${passes.DAY_ADULT})`,
      amount: quantities.DAY_ADULT * passes.DAY_ADULT * daysCount,
    });
  }
  if (quantities.DAY_CHILD > 0 && daysCount > 0) {
    lineItems.push({
      label: `${quantities.DAY_CHILD} × Day Child × ${daysCount}d ($${passes.DAY_CHILD})`,
      amount: quantities.DAY_CHILD * passes.DAY_CHILD * daysCount,
    });
  }
  if (quantities.FAMILY_PASS > 0 && daysCount > 0) {
    lineItems.push({
      label: `${quantities.FAMILY_PASS} × Family Pass × ${daysCount}d ($${passes.FAMILY_PASS})`,
      amount: quantities.FAMILY_PASS * passes.FAMILY_PASS * daysCount,
    });
  }
  if (quantities.UNDER_5 > 0) {
    lineItems.push({
      label: `${quantities.UNDER_5} × Kids Under 5 ($${passes.UNDER_5})`,
      amount: quantities.UNDER_5 * passes.UNDER_5,
    });
  }
  if (dandiyaCount > 0) {
    lineItems.push({
      label: `${dandiyaCount} × Dandiya Sticks ($${dandiyaPrice})`,
      amount: dandiyaCount * dandiyaPrice,
    });
  }

  const headcount: HeadcountSummary = {
    adults:
      quantities.ALL_DAYS_ADULT +
      quantities.DAY_ADULT +
      quantities.FAMILY_PASS * 2,
    children:
      quantities.ALL_DAYS_CHILD +
      quantities.DAY_CHILD +
      quantities.FAMILY_PASS * 2,
    under5: quantities.UNDER_5,
    total: 0,
  };
  headcount.total = headcount.adults + headcount.children + headcount.under5;

  const grandTotal = lineItems.reduce((sum, item) => sum + item.amount, 0);

  return { lineItems, headcount, grandTotal };
}

export function computeHeadcountFromItems(
  items: { passType: string; quantity: number }[]
): HeadcountSummary {
  let adults = 0;
  let children = 0;
  let under5 = 0;

  for (const item of items) {
    switch (item.passType) {
      case "DAY_ADULT":
      case "ALL_DAYS_ADULT":
        adults += item.quantity;
        break;
      case "DAY_CHILD":
      case "ALL_DAYS_CHILD":
        children += item.quantity;
        break;
      case "FAMILY_PASS":
        adults += item.quantity * 2;
        children += item.quantity * 2;
        break;
      case "UNDER_5":
        under5 += item.quantity;
        break;
    }
  }

  return {
    adults,
    children,
    under5,
    total: adults + children + under5,
  };
}

/**
 * Computes headcount only from booking items valid on the given festivalDate.
 */
export function computeHeadcountForDate(
  items: { passType: string; quantity: number; selectedDates: string[] }[],
  festivalDate: string
): HeadcountSummary {
  const validItems = items.filter((item) => {
    if (item.selectedDates.includes(festivalDate)) return true;
    if (
      item.selectedDates.length === 0 &&
      (item.passType === "ALL_DAYS_ADULT" ||
        item.passType === "ALL_DAYS_CHILD" ||
        item.passType === "UNDER_5")
    ) {
      return true;
    }
    return false;
  });

  return computeHeadcountFromItems(validItems);
}

/**
 * Masks a phone number so only the first 2 characters/digits are visible.
 */
export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length <= 2) return trimmed;
  return `${trimmed.slice(0, 2)}${"*".repeat(trimmed.length - 2)}`;
}

/**
 * Returns a shallow copy of a booking-like object with payerPhone masked.
 */
export function maskBookingPhone<T extends { payerPhone: string }>(
  booking: T
): T {
  return {
    ...booking,
    payerPhone: maskPhone(booking.payerPhone),
  };
}

export interface DateWiseHeadcountRow {
  date: string;
  adults: number;
  children: number;
  under5: number;
  total: number;
  items: { passType: string; quantity: number }[];
}

/**
 * Returns a sorted date-by-date headcount and pass summary across all dates
 * covered by the booking items.
 */
export function computeDateWiseBreakdown(
  items: { passType: string; quantity: number; selectedDates: string[] }[]
): DateWiseHeadcountRow[] {
  const uniqueDates = Array.from(
    new Set(items.flatMap((item) => item.selectedDates))
  ).sort();

  return uniqueDates.map((date) => {
    const validItems = items.filter((item) => {
      if (item.selectedDates.includes(date)) return true;
      if (
        item.selectedDates.length === 0 &&
        (item.passType === "ALL_DAYS_ADULT" ||
          item.passType === "ALL_DAYS_CHILD" ||
          item.passType === "UNDER_5")
      ) {
        return true;
      }
      return false;
    });

    const counts = computeHeadcountFromItems(validItems);
    return {
      date,
      ...counts,
      items: validItems.map((i) => ({
        passType: i.passType,
        quantity: i.quantity,
      })),
    };
  });
}
