import { getDefaultFestivalDate } from "@/lib/config/festivalConfig";
import type { ValidationFieldError } from "@/lib/core/appError";
import { extractScannedIdentifier } from "@/lib/idGenerator";
import {
  collectErrors,
  optionalString,
  requireEnum,
  requireNonEmptyString,
} from "@/lib/validators/common";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export type CheckInAction = "CHECK_IN" | "HANDOVER_DANDIYA";
const CHECKIN_ACTIONS: readonly CheckInAction[] = [
  "CHECK_IN",
  "HANDOVER_DANDIYA",
];

export interface CheckInInput {
  scannedCode: string;
  festivalDate: string;
  gateId?: string;
  action: CheckInAction;
  adultsCount?: number;
  childrenCount?: number;
  under5Count?: number;
}

function parseOptionalNonNegInt(
  raw: unknown,
  field: string,
  errors: ValidationFieldError[]
): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw > 1000) {
    errors.push({
      field,
      message: `${field} must be a non-negative integer.`,
    });
    return undefined;
  }
  return raw;
}

export function validateCheckInInput(
  body: Record<string, unknown>
): CheckInInput {
  const errors: ValidationFieldError[] = [];

  const rawScanned = requireNonEmptyString(
    body.scannedCode,
    "scannedCode",
    errors,
    3,
    500
  );
  const scannedCode = extractScannedIdentifier(rawScanned);

  const rawDate = optionalString(body.festivalDate, "festivalDate", errors, 20);
  const festivalDate = rawDate ?? getDefaultFestivalDate();
  if (!ISO_DATE_REGEX.test(festivalDate)) {
    errors.push({
      field: "festivalDate",
      message: `Invalid festival date format: ${festivalDate}. Expected YYYY-MM-DD.`,
    });
  }

  const gateId = optionalString(body.gateId, "gateId", errors, 80);

  const action =
    body.action === undefined
      ? "CHECK_IN"
      : requireEnum(body.action, CHECKIN_ACTIONS, "action", errors, "CHECK_IN");

  const adultsCount = parseOptionalNonNegInt(
    body.adultsCount,
    "adultsCount",
    errors
  );
  const childrenCount = parseOptionalNonNegInt(
    body.childrenCount,
    "childrenCount",
    errors
  );
  const under5Count = parseOptionalNonNegInt(
    body.under5Count,
    "under5Count",
    errors
  );

  collectErrors(errors);

  return {
    scannedCode,
    festivalDate,
    gateId,
    action,
    adultsCount,
    childrenCount,
    under5Count,
  };
}
