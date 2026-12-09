import { AppError, type ValidationFieldError } from "@/lib/core/appError";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;

export function collectErrors(errors: ValidationFieldError[]): void {
  if (errors.length > 0) {
    throw AppError.validation(errors);
  }
}

export function requireNonEmptyString(
  value: unknown,
  field: string,
  errors: ValidationFieldError[],
  minLen = 1,
  maxLen = 200
): string {
  if (typeof value !== "string" || value.trim().length < minLen) {
    errors.push({
      field,
      message: `${field} is required and must be at least ${minLen} character(s).`,
    });
    return "";
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    errors.push({
      field,
      message: `${field} must not exceed ${maxLen} characters.`,
    });
    return "";
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  errors: ValidationFieldError[],
  maxLen = 200
): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (typeof value !== "string") {
    errors.push({ field, message: `${field} must be a string.` });
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > maxLen) {
    errors.push({
      field,
      message: `${field} must not exceed ${maxLen} characters.`,
    });
    return undefined;
  }
  return trimmed;
}

export function requireEmail(
  value: unknown,
  field: string,
  errors: ValidationFieldError[]
): string {
  const str = requireNonEmptyString(value, field, errors, 5, 160);
  if (str && !EMAIL_REGEX.test(str)) {
    errors.push({ field, message: `${field} must be a valid email address.` });
    return "";
  }
  return str.toLowerCase();
}

export function optionalEmail(
  value: unknown,
  field: string,
  errors: ValidationFieldError[]
): string | undefined {
  const str = optionalString(value, field, errors, 160);
  if (!str) return undefined;
  if (!EMAIL_REGEX.test(str)) {
    errors.push({ field, message: `${field} must be a valid email address.` });
    return undefined;
  }
  return str.toLowerCase();
}

export function requirePhone(
  value: unknown,
  field: string,
  errors: ValidationFieldError[]
): string {
  const str = requireNonEmptyString(value, field, errors, 10, 10);
  if (str && !PHONE_REGEX.test(str)) {
    errors.push({
      field,
      message: `${field} must be a valid 10-digit mobile number.`,
    });
    return "";
  }
  return str;
}

export function requireNonNegativeInt(
  value: unknown,
  field: string,
  errors: ValidationFieldError[],
  min = 0,
  max = 500
): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    errors.push({ field, message: `${field} must be an integer.` });
    return min;
  }
  if (value < min || value > max) {
    errors.push({
      field,
      message: `${field} must be between ${min} and ${max}.`,
    });
    return min;
  }
  return value;
}

export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
  errors: ValidationFieldError[],
  fallback: T
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    errors.push({
      field,
      message: `${field} must be one of: ${allowed.join(", ")}.`,
    });
    return fallback;
  }
  return value as T;
}
