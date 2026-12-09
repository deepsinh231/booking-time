import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import type { NextResponse } from "next/server";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { mapToAppError } from "@/lib/core/errorHandler";

export type RouteHandler<TContext = unknown> = (
  req: NextRequest,
  context: TContext
) => Promise<NextResponse>;

/**
 * Higher-order wrapper for Next.js Route Handlers.
 * Guarantees centralized exception catching, safe logging, and uniform ApiResponse errors.
 */
export function withApiHandler<TContext = unknown>(
  handler: RouteHandler<TContext>
): RouteHandler<TContext> {
  return async (req: NextRequest, context: TContext) => {
    try {
      return await handler(req, context);
    } catch (error) {
      unstable_rethrow(error);
      const appError = mapToAppError(error);
      if (!appError.isOperational) {
        console.error(`[API_ERROR] ${req.method} ${req.nextUrl.pathname}:`, error);
      }
      return ApiResponse.error(appError);
    }
  };
}

/**
 * Safely parses a JSON request body and guarantees an object payload.
 */
export async function parseJsonBody<T extends Record<string, unknown>>(
  req: NextRequest
): Promise<T> {
  let parsed: unknown;
  try {
    parsed = await req.json();
  } catch {
    throw AppError.badRequest(
      API_MESSAGES.INVALID_JSON,
      ERROR_CODES.INVALID_JSON
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw AppError.badRequest(
      API_MESSAGES.INVALID_JSON,
      ERROR_CODES.INVALID_JSON
    );
  }

  return parsed as T;
}
