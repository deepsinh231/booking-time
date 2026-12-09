import { Prisma } from "@prisma/client";
import {
  API_MESSAGES,
  ERROR_CODES,
  HTTP_STATUS,
} from "@/lib/config/apiConfig";
import { AppError } from "@/lib/core/appError";

/**
 * Normalizes any thrown error (AppError, Prisma errors, SyntaxError, unknown)
 * into a safe, predictable AppError without leaking internal stack traces.
 */
export function mapToAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof SyntaxError) {
    return AppError.badRequest(
      API_MESSAGES.INVALID_JSON,
      ERROR_CODES.INVALID_JSON
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": {
        const target = error.meta?.target;
        return AppError.conflict(
          API_MESSAGES.DB_UNIQUE_VIOLATION,
          ERROR_CODES.DB_UNIQUE_VIOLATION,
          target ? { fields: target } : undefined
        );
      }
      case "P2025":
        return AppError.notFound(
          "Requested database record was not found.",
          ERROR_CODES.NOT_FOUND
        );
      case "P2003":
        return AppError.badRequest(
          API_MESSAGES.DB_FOREIGN_KEY_VIOLATION,
          ERROR_CODES.DB_FOREIGN_KEY_VIOLATION
        );
      case "P2034":
        return AppError.conflict(
          API_MESSAGES.DB_CONFLICT,
          ERROR_CODES.DB_CONFLICT
        );
      default:
        return AppError.internal(
          API_MESSAGES.INTERNAL_ERROR,
          ERROR_CODES.INTERNAL_ERROR,
          false
        );
    }
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new AppError({
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      code: ERROR_CODES.DB_UNAVAILABLE,
      message: API_MESSAGES.DB_UNAVAILABLE,
      isOperational: true,
    });
  }

  return AppError.internal(
    API_MESSAGES.INTERNAL_ERROR,
    ERROR_CODES.INTERNAL_ERROR,
    false
  );
}
