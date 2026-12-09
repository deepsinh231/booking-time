import type {
  BookingSource,
  PassDeliveryType,
  PassType,
  PaymentMethod,
} from "@prisma/client";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { AppError, type ValidationFieldError } from "@/lib/core/appError";
import { normalizeCode } from "@/lib/idGenerator";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
import type { BookingItemInput } from "@/lib/pricingEngine";
import {
  collectErrors,
  optionalEmail,
  optionalString,
  requireEmail,
  requireEnum,
  requireNonEmptyString,
  requireNonNegativeInt,
  requirePhone,
} from "@/lib/validators/common";

const PASS_TYPES: readonly PassType[] = [
  "DAY_ADULT",
  "DAY_CHILD",
  "ALL_DAYS_ADULT",
  "ALL_DAYS_CHILD",
  "FAMILY_PASS",
  "UNDER_5",
];

const BOOKING_SOURCES: readonly BookingSource[] = ["ONLINE", "TEMPLE_COUNTER"];
const DELIVERY_TYPES: readonly PassDeliveryType[] = [
  "DIGITAL_ONLY",
  "PHYSICAL_PICKUP",
];
const PAYMENT_METHODS: readonly PaymentMethod[] = [
  "ONLINE_MOCK",
  "COUNTER_CASH",
  "COUNTER_UPI",
];

export interface CreateBookingInput {
  items: BookingItemInput[];
  dandiyaCount: number;
  payerName: string;
  payerPhone: string;
  payerEmail?: string;
  isAdultConfirmed: boolean;
  source: BookingSource;
  passDeliveryType: PassDeliveryType;
  paymentMethod: PaymentMethod;
  physicalPassCode?: string;
}

export function validateCreateBookingInput(
  body: Record<string, unknown>
): CreateBookingInput {
  if (body.isAdultConfirmed !== true) {
    throw AppError.badRequest(
      API_MESSAGES.BOOKING_AGE_REQUIRED,
      ERROR_CODES.BOOKING_AGE_REQUIRED
    );
  }

  const errors: ValidationFieldError[] = [];

  const payerName = requireNonEmptyString(body.payerName, "payerName", errors, 2, 120);
  const payerPhone = requirePhone(body.payerPhone, "payerPhone", errors);
  const payerEmail = optionalEmail(body.payerEmail, "payerEmail", errors);

  const dandiyaCount =
    body.dandiyaCount === undefined
      ? 0
      : requireNonNegativeInt(body.dandiyaCount, "dandiyaCount", errors, 0, 100);

  const source =
    body.source === undefined
      ? "ONLINE"
      : requireEnum(body.source, BOOKING_SOURCES, "source", errors, "ONLINE");

  const passDeliveryType =
    body.passDeliveryType === undefined
      ? "DIGITAL_ONLY"
      : requireEnum(
          body.passDeliveryType,
          DELIVERY_TYPES,
          "passDeliveryType",
          errors,
          "DIGITAL_ONLY"
        );

  const defaultPayment: PaymentMethod =
    source === "TEMPLE_COUNTER" ? "COUNTER_CASH" : "ONLINE_MOCK";
  const paymentMethod =
    body.paymentMethod === undefined
      ? defaultPayment
      : requireEnum(
          body.paymentMethod,
          PAYMENT_METHODS,
          "paymentMethod",
          errors,
          defaultPayment
        );

  const rawPhysicalPassCode = optionalString(
    body.physicalPassCode,
    "physicalPassCode",
    errors,
    40
  );
  const physicalPassCode = rawPhysicalPassCode
    ? normalizeCode(rawPhysicalPassCode)
    : undefined;

  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (rawItems.length === 0 && dandiyaCount <= 0) {
    errors.push({
      field: "items",
      message: "Select at least one pass or Dandiya sticks.",
    });
    collectErrors(errors);
  }

  const validatedItems: BookingItemInput[] = [];

  rawItems.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      errors.push({
        field: `items[${idx}]`,
        message: "Each booking item must be an object.",
      });
      return;
    }

    const itemObj = rawItem as Record<string, unknown>;
    const passType = requireEnum(
      itemObj.passType,
      PASS_TYPES,
      `items[${idx}].passType`,
      errors,
      "DAY_ADULT"
    );
    const quantity = requireNonNegativeInt(
      itemObj.quantity,
      `items[${idx}].quantity`,
      errors,
      1,
      100
    );

    const rawDates = itemObj.selectedDates;
    const selectedDates: string[] = [];
    if (rawDates !== undefined) {
      if (!Array.isArray(rawDates)) {
        errors.push({
          field: `items[${idx}].selectedDates`,
          message: "selectedDates must be an array of YYYY-MM-DD strings.",
        });
      } else {
        for (const d of rawDates) {
          if (typeof d !== "string" || !ISO_DATE_REGEX.test(d)) {
            errors.push({
              field: `items[${idx}].selectedDates`,
              message: `selectedDates entries must be YYYY-MM-DD strings (got: ${String(d)}).`,
            });
          } else {
            selectedDates.push(d);
          }
        }
      }
    }

    validatedItems.push({ passType, quantity, selectedDates });
  });

  collectErrors(errors);

  return {
    items: validatedItems,
    dandiyaCount,
    payerName,
    payerPhone,
    payerEmail,
    isAdultConfirmed: true,
    source,
    passDeliveryType,
    paymentMethod,
    physicalPassCode,
  };
}

export interface BindPhysicalPassInput {
  bookingCode: string;
  physicalPassCode: string;
}

export function validatePhysicalPassInput(
  body: Record<string, unknown>
): BindPhysicalPassInput {
  const errors: ValidationFieldError[] = [];
  const bookingCode = normalizeCode(
    requireNonEmptyString(body.bookingCode, "bookingCode", errors, 4, 40)
  );
  const physicalPassCode = normalizeCode(
    requireNonEmptyString(
      body.physicalPassCode,
      "physicalPassCode",
      errors,
      4,
      40
    )
  );
  collectErrors(errors);

  return { bookingCode, physicalPassCode };
}

export interface SendPassPdfEmailInput {
  code: string;
  email: string;
}

export function validateSendPassPdfInput(
  body: Record<string, unknown>
): SendPassPdfEmailInput {
  const errors: ValidationFieldError[] = [];
  const code = requireNonEmptyString(body.code, "code", errors, 4, 64);
  const email = requireEmail(body.email, "email", errors);
  collectErrors(errors);

  return { code: code.trim(), email };
}
